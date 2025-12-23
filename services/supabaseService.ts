
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { User } from '../types';

// NOTE: In a real environment, these would be process.env.SUPABASE_URL
const SUPABASE_URL = 'https://hmfiwhxcvdmrqakbbdre.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhtZml3aHhjdmRtcnFha2JiZHJlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ5NDg2NzMsImV4cCI6MjA4MDUyNDY3M30.t5E_OfxGAFef1u_1XN41IDeSUv0HwwgJbU_Qr_EQu-c';

let supabase: SupabaseClient | null = null;

if (SUPABASE_URL && SUPABASE_ANON_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

// --- Helper: Get User Profile from Custom Table ---
const fetchUserProfile = async (authId: string, email: string): Promise<User> => {
  if (!supabase) throw new Error("Supabase not initialized");

  // Try to get existing profile
  const { data: profile, error } = await supabase
    .from('user_info')
    .select('*')
    .eq('user_id', authId)
    .single();

  if (error || !profile) {
    // Fallback if record missing (shouldn't happen if signup works, but good for safety)
    return {
      id: authId,
      email: email,
      user_level: 'normal',
      points: 10,
      total_recharged: 0
    };
  }

  return {
    id: profile.user_id,
    email: profile.email,
    user_level: profile.user_level || 'normal',
    points: profile.points ?? 10,
    total_recharged: profile.total_recharged ?? 0,
    full_name: profile.email.split('@')[0] // Simple name derivation
  };
};

export const signInWithGoogle = async () => {
  if (!supabase) {
    console.warn("Supabase credentials missing. simulating login.");
    return { data: { url: null }, error: null }; 
  }
  
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });
  return { data, error };
};

export const signUpWithEmail = async (email: string, password: string) => {
  console.log('[signUpWithEmail] Function called with:', { email });
  
  if (!supabase) {
    console.log('[signUpWithEmail] Supabase not initialized, returning mock data');
    return { data: { user: { id: 'mock-id', email } }, error: null };
  }
  
  // Create Auth User - Database trigger will automatically create user_info record
  console.log('[signUpWithEmail] Creating auth user (trigger will handle user_info creation)...');
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        // Store password in user metadata so trigger can access it
        raw_password: password
      }
    }
  });

  console.log('[signUpWithEmail] Auth signup result:', {
    hasUser: !!authData.user,
    userId: authData.user?.id,
    userEmail: authData.user?.email,
    hasError: !!authError,
    errorMessage: authError?.message
  });

  if (authError) {
    console.error('[signUpWithEmail] Auth signup failed:', authError);
    return { data: authData, error: authError };
  }

  console.log('[signUpWithEmail] Signup completed - user_info record created by trigger');
  return { data: authData, error: null };
};

export const signInWithEmail = async (email: string, password: string) => {
  if (!supabase) {
    return { data: { user: { id: 'mock-id', email } }, error: null };
  }
  return await supabase.auth.signInWithPassword({
    email,
    password,
  });
};

export const signOut = async () => {
  if (!supabase) return;
  await supabase.auth.signOut();
};

export const getCurrentUser = async (): Promise<User | null> => {
  console.log('[getCurrentUser] Function called');
  
  if (!supabase) {
    console.log('[getCurrentUser] Supabase not initialized, returning null');
    return null;
  }
  
  console.log('[getCurrentUser] Fetching session from Supabase...');
  const { data: { session } } = await supabase.auth.getSession();
  
  console.log('[getCurrentUser] Session data:', {
    hasSession: !!session,
    hasUser: !!session?.user,
    userId: session?.user?.id,
    userEmail: session?.user?.email
  });
  
  if (session?.user) {
    console.log('[getCurrentUser] User found in session, fetching profile from user_info table...');
    // Fetch the detailed profile from user_info
    const profile = await fetchUserProfile(session.user.id, session.user.email || '');
    console.log('[getCurrentUser] Profile fetched successfully:', {
      id: profile.id,
      email: profile.email,
      userLevel: profile.user_level,
      points: profile.points
    });
    return profile;
  }
  
  console.log('[getCurrentUser] No user session found, returning null');
  return null;
};

// --- Points System Logic ---

export const checkAndConsumePoint = async (userId: string): Promise<{ allowed: boolean; newPoints?: number; error?: string }> => {
  if (!supabase) return { allowed: true, newPoints: 999 }; // Mock mode

  // 1. Fetch current state
  const { data: profile, error } = await supabase
    .from('user_info')
    .select('points, user_level, last_reset_date')
    .eq('user_id', userId)
    .single();

  if (error || !profile) return { allowed: false, error: "User profile not found." };

  const isVip = profile.user_level === 'vip';
  
  // VIPs have infinite points (conceptually), we don't deduct or check limit
  if (isVip) {
    return { allowed: true, newPoints: 999 };
  }

  // 2. Check Daily Reset
  const today = new Date().toISOString().split('T')[0];
  const lastReset = profile.last_reset_date;
  
  let currentPoints = profile.points;

  if (lastReset !== today) {
    // It's a new day! Reset points for normal user
    currentPoints = 10;
    // Update DB with reset
    await supabase.from('user_info').update({ 
      points: 10, 
      last_reset_date: today 
    }).eq('user_id', userId);
  }

  // 3. Check Balance
  if (currentPoints <= 0) {
    return { allowed: false, error: "Insufficient points. Please wait for tomorrow's reset or upgrade to VIP." };
  }

  // 4. Deduct Point
  const newPoints = currentPoints - 1;
  const { error: updateError } = await supabase
    .from('user_info')
    .update({ points: newPoints, last_reset_date: today }) // Ensure date is set to today if we consumed
    .eq('user_id', userId);

  if (updateError) return { allowed: false, error: "Transaction failed." };

  return { allowed: true, newPoints };
};

export const isSupabaseConfigured = () => !!supabase;
