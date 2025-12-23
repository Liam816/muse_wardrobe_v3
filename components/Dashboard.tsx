
import React, { useState, useEffect } from 'react';
import { User, UploadedImage, GenerationSlot } from '../types';
import { signOut, checkAndConsumePoint } from '../services/supabaseService';
import { generateTryOn } from '../services/geminiService';
import { ImageUpload } from './ImageUpload';
import { Button } from './Button';

interface DashboardProps {
  user: User | null;
  onLogout: () => void;
}

const SparkleIcon = () => (
  <svg className="w-4 h-4 text-sky-500" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
  </svg>
);

const CrownIcon = () => (
  <svg className="w-4 h-4 text-amber-500" viewBox="0 0 24 24" fill="currentColor">
    <path d="M5 16L3 5L8.5 10L12 4L15.5 10L21 5L19 16H5M19 19C19 19.55 18.55 20 18 20H6C5.45 20 5 19.55 5 19V18H19V19Z" />
  </svg>
);

const UserIcon = () => (
  <svg className="w-4 h-4 text-stone-400" viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08s5.97 1.09 6 3.08c-1.29 1.94-3.5 3.22-6 3.22z" />
  </svg>
);

export const Dashboard: React.FC<DashboardProps> = ({ user: initialUser, onLogout }) => {
  const [user, setUser] = useState<User | null>(initialUser);
  const [modelImage, setModelImage] = useState<UploadedImage | null>(null);
  const [apparelImages, setApparelImages] = useState<UploadedImage[]>([]);
  
  // State for the 4 grid slots
  const [results, setResults] = useState<GenerationSlot[]>([]);
  
  const [isGenerating, setIsGenerating] = useState(false);
  const [instruction, setInstruction] = useState('');
  
  const [error, setError] = useState<string | null>(null);

  // Guest Limit State
  const [guestPoints, setGuestPoints] = useState<number>(3);

  useEffect(() => {
    setUser(initialUser);
  }, [initialUser]);

  useEffect(() => {
    // Initialize Guest Points from LocalStorage
    if (!user) {
      const today = new Date().toISOString().split('T')[0];
      const storageKey = 'muse_guest_usage';
      const stored = localStorage.getItem(storageKey);
      
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.date === today) {
          setGuestPoints(parsed.points);
        } else {
          // New day for guest
          localStorage.setItem(storageKey, JSON.stringify({ date: today, points: 3 }));
          setGuestPoints(3);
        }
      } else {
        // First time guest
        localStorage.setItem(storageKey, JSON.stringify({ date: today, points: 3 }));
        setGuestPoints(3);
      }
    }
  }, [user]);

  const handleLogout = async () => {
    await signOut();
    onLogout();
  };

  const handleModelUpload = (files: File[]) => {
    if (files.length > 0) {
      const file = files[0];
      setModelImage({
        id: Math.random().toString(36).substr(2, 9),
        file,
        previewUrl: URL.createObjectURL(file),
        type: 'person'
      });
    }
  };

  const handleApparelUpload = (files: File[]) => {
    const newImages = files.map(file => ({
      id: Math.random().toString(36).substr(2, 9),
      file,
      previewUrl: URL.createObjectURL(file),
      type: 'apparel' as const
    }));
    setApparelImages(prev => [...prev, ...newImages]);
  };

  const removeApparel = (id: string) => {
    setApparelImages(prev => prev.filter(img => img.id !== id));
  };

  const consumeGuestPoint = (): boolean => {
    if (guestPoints <= 0) return false;
    
    const newPoints = guestPoints - 1;
    setGuestPoints(newPoints);
    
    const today = new Date().toISOString().split('T')[0];
    localStorage.setItem('muse_guest_usage', JSON.stringify({ date: today, points: newPoints }));
    return true;
  };

  const handleTryOn = async () => {
    if (!modelImage || apparelImages.length === 0) {
      setError("Please upload both a model photo and at least one apparel item.");
      return;
    }

    setIsGenerating(true);
    setError(null);

    // --- 1. CHECK POINTS ---
    if (user) {
      // Logged in user: Check DB
      try {
        const { allowed, newPoints, error: pointError } = await checkAndConsumePoint(user.id);
        if (!allowed) {
          setError(pointError || "Insufficient points.");
          setIsGenerating(false);
          return;
        }
        // Update local UI
        if (newPoints !== undefined) {
          setUser(prev => prev ? { ...prev, points: newPoints } : null);
        }
      } catch (err) {
        console.error(err);
        setError("Network error checking points.");
        setIsGenerating(false);
        return;
      }
    } else {
      // Guest: Check LocalStorage
      if (!consumeGuestPoint()) {
        setError("Daily guest limit reached. Please sign in or register to unlock more generations!");
        setIsGenerating(false);
        return;
      }
    }

    // --- 2. GENERATE ---

    // Initialize 4 slots with loading state
    const initialSlots: GenerationSlot[] = Array(4).fill(null).map((_, index) => ({
      id: index,
      status: 'loading'
    }));
    setResults(initialSlots);

    const apparelFiles = apparelImages.map(img => img.file);

    // Create 4 parallel promises
    const promises = initialSlots.map(async (slot) => {
      try {
        // Pass the slot ID as a seed/variation parameter
        const resultUrl = await generateTryOn(
          modelImage.file, 
          apparelFiles, 
          instruction,
          undefined, // Style removed
          undefined, // Color removed
          slot.id // Variation seed
        );
        
        // Update state progressively as each image finishes
        setResults(prev => prev.map(s => s.id === slot.id ? { ...s, status: 'success', url: resultUrl } : s));
      } catch (err) {
        console.error(`Error generating image ${slot.id}:`, err);
        setResults(prev => prev.map(s => s.id === slot.id ? { ...s, status: 'error' } : s));
      }
    });

    // Wait for all to finish
    await Promise.allSettled(promises);
    setIsGenerating(false);
  };

  return (
    <div className="h-screen flex flex-col bg-[#fafaf9] text-stone-800 overflow-hidden">
      {/* Header */}
      <header className="flex-none w-full z-50 bg-white/80 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
             <div className="w-7 h-7 bg-emerald-900 rounded-full flex items-center justify-center text-white font-serif italic text-xs">M</div>
             <span className="font-serif italic text-lg font-semibold text-stone-800">Muse</span>
          </div>
          
          <div className="flex items-center gap-4">
            
            {/* Points Indicator - Updated per request */}
            <div className="flex items-center gap-2.5 px-4 py-1.5 bg-white rounded-full border border-stone-200 shadow-sm transition-all hover:border-sky-200 group">
               {user ? (
                 user.user_level === 'vip' ? (
                   <>
                     <div className="p-1 bg-amber-50 rounded-full group-hover:bg-amber-100 transition-colors">
                        <CrownIcon />
                     </div>
                     <div className="flex items-center gap-1.5 whitespace-nowrap">
                       <span className="text-xs font-bold text-stone-800 tracking-tight">VIP</span>
                       <span className="text-[10px] text-stone-400 font-medium uppercase tracking-wider">Unlimited</span>
                     </div>
                   </>
                 ) : (
                   <>
                     <div className="p-1 bg-sky-50 rounded-full group-hover:bg-sky-100 transition-colors">
                        <SparkleIcon />
                     </div>
                     <div className="flex items-center gap-1.5 whitespace-nowrap">
                       <span className="text-xs font-bold text-stone-800 tracking-tight">{user.points}</span>
                       <span className="text-[10px] text-stone-400 font-medium uppercase tracking-wider">Credits</span>
                     </div>
                   </>
                 )
               ) : (
                 <>
                   <div className="p-1 bg-stone-50 rounded-full group-hover:bg-stone-100 transition-colors">
                      <UserIcon />
                   </div>
                   <div className="flex items-center gap-1.5 whitespace-nowrap">
                     <span className="text-xs font-bold text-stone-800 tracking-tight">{guestPoints}/3</span>
                     <span className="text-[10px] text-stone-400 font-medium uppercase tracking-wider">Guest</span>
                   </div>
                 </>
               )}
            </div>

            <div className="hidden sm:flex items-center gap-2 bg-stone-100 rounded-full pl-1 pr-3 py-1">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt="Profile" className="w-6 h-6 rounded-full border border-white" />
              ) : (
                <div className="w-6 h-6 bg-emerald-200 rounded-full flex items-center justify-center text-emerald-800 text-[10px] font-bold">
                  {user?.full_name?.charAt(0) || user?.email?.charAt(0) || 'G'}
                </div>
              )}
              <span className="text-xs font-medium text-stone-600 max-w-[100px] truncate">{user?.full_name || 'Guest User'}</span>
            </div>
            
            <button 
              onClick={handleLogout}
              className="text-xs font-medium text-stone-500 hover:text-stone-900 transition-colors"
            >
              {user ? 'Log out' : 'Exit Guest'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content - Full Height with Independent Scrolling */}
      <main className="flex-1 flex overflow-hidden max-w-screen-2xl mx-auto w-full">
        
        {/* Left Column: Inputs (Scrollable) */}
        <div className="w-full lg:w-[420px] xl:w-[480px] flex-none overflow-y-auto overflow-x-hidden p-4 sm:p-6 space-y-4 custom-scrollbar border-r border-stone-100 bg-white/50">
          
          {/* Step 1: The Model */}
          <section className="bg-white p-4 rounded-3xl shadow-sm border border-stone-100">
            <div className="flex justify-between items-center mb-3">
              <h2 className="text-sm font-medium uppercase tracking-wide text-stone-500">1. Your Photo</h2>
              {modelImage && (
                <button onClick={() => setModelImage(null)} className="text-xs text-stone-400 hover:text-red-500 transition-colors">
                  Change
                </button>
              )}
            </div>
            
            {modelImage ? (
              <div className="relative w-full rounded-xl overflow-hidden group bg-stone-50 flex justify-center items-center bg-stone-100/30 min-h-[100px]">
                <img 
                  src={modelImage.previewUrl} 
                  alt="Model" 
                  className="max-w-full h-auto max-h-[500px] object-contain shadow-sm" 
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none" />
              </div>
            ) : (
              <ImageUpload 
                label="Upload Model" 
                subLabel="Full body photo" 
                onUpload={handleModelUpload} 
                className="h-48 w-full" 
              />
            )}
          </section>

          {/* Step 2: The Clothes (Horizontal Scroll) */}
          <section className="bg-white p-4 rounded-3xl shadow-sm border border-stone-100">
             <div className="flex justify-between items-end mb-3">
               <h2 className="text-sm font-medium uppercase tracking-wide text-stone-500">2. Apparel</h2>
               <span className="text-xs text-stone-400">{apparelImages.length} items</span>
             </div>
             
             <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1 custom-scrollbar">
               <div className="flex-none w-24 h-24">
                 <ImageUpload 
                    label="Add" 
                    onUpload={handleApparelUpload} 
                    multiple={true} 
                    className="w-full h-full"
                 />
               </div>

               {apparelImages.map((img) => (
                 <div key={img.id} className="relative flex-none w-24 h-24 rounded-xl overflow-hidden group border border-stone-200 bg-white shadow-sm flex items-center justify-center">
                   <img src={img.previewUrl} alt="Apparel" className="w-full h-full object-contain p-1" />
                   <button 
                    onClick={() => removeApparel(img.id)}
                    className="absolute top-1 right-1 bg-white/90 p-1 rounded-full text-stone-500 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all shadow-sm border border-stone-100"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                   </button>
                 </div>
               ))}
             </div>
          </section>
          
          {/* Step 3: Preferences */}
           <section className="bg-white p-4 rounded-3xl shadow-sm border border-stone-100 space-y-5">
             <div className="flex justify-between items-center">
                <h2 className="text-sm font-medium uppercase tracking-wide text-stone-500">3. Preferences</h2>
                <span className="text-[10px] text-stone-400">
                  Cost: <span className="font-bold text-emerald-600">{user?.user_level === 'vip' ? '0' : '1'} Credit</span>
                </span>
             </div>

             <div>
                <label className="block text-[10px] font-bold text-stone-400 uppercase mb-2">Note</label>
                <textarea 
                  className="w-full rounded-xl border-stone-200 bg-stone-50 text-sm focus:ring-emerald-500 focus:border-emerald-500 p-3 transition-shadow resize-none"
                  rows={2}
                  placeholder="E.g., Summer wedding vibe..."
                  value={instruction}
                  onChange={(e) => setInstruction(e.target.value)}
                />
             </div>

             {error && (
               <div className="p-3 bg-red-50 text-red-600 text-xs rounded-lg border border-red-100">
                 {error}
               </div>
             )}

             <Button 
              onClick={handleTryOn} 
              className="w-full py-3 text-sm shadow-lg shadow-emerald-100/50 mt-2" 
              isLoading={isGenerating} 
              disabled={!modelImage || apparelImages.length === 0}
             >
               ✨ Generate Look
             </Button>
          </section>

          <div className="text-center text-[10px] text-stone-300 pb-4">
            Muse AI Wardrobe v1.1
          </div>
        </div>

        {/* Right Column: Result Grid */}
        <div className="flex-1 bg-stone-50 relative overflow-hidden flex flex-col p-4 lg:p-6">
           <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: 'radial-gradient(#444 1px, transparent 1px)', backgroundSize: '24px 24px' }}></div>
           
           <div className="relative z-0 w-full h-full">
              
              {results.length > 0 ? (
                <div className="grid grid-cols-2 grid-rows-2 gap-4 w-full h-full">
                  {results.map((slot) => (
                    <div 
                      key={slot.id} 
                      className="relative w-full h-full rounded-2xl overflow-hidden bg-white shadow-sm border border-stone-100 flex items-center justify-center group transition-all duration-300 hover:scale-[1.02] hover:shadow-xl hover:border-emerald-200 hover:z-10"
                    >
                      {slot.status === 'loading' && (
                        <div className="flex flex-col items-center gap-3">
                           <div className="w-8 h-8 border-2 border-emerald-100 border-t-emerald-500 rounded-full animate-spin"></div>
                           <span className="text-xs text-stone-400 animate-pulse">Designing...</span>
                        </div>
                      )}
                      
                      {slot.status === 'success' && slot.url && (
                        <>
                          <img 
                            src={slot.url} 
                            alt={`Result ${slot.id}`} 
                            className="w-full h-full object-contain p-2" 
                          />
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none flex items-end justify-end p-3">
                             <a 
                               href={slot.url} 
                               download={`muse-look-${slot.id + 1}.png`}
                               className="opacity-0 group-hover:opacity-100 translate-y-2 group-hover:translate-y-0 transition-all pointer-events-auto bg-white text-stone-700 p-2 rounded-full shadow-md hover:bg-emerald-50 hover:text-emerald-600"
                               title="Download Image"
                             >
                               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                             </a>
                          </div>
                        </>
                      )}

                      {slot.status === 'error' && (
                         <div className="text-center p-4">
                           <div className="w-10 h-10 bg-red-50 text-red-400 rounded-full flex items-center justify-center mx-auto mb-2">
                             <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                           </div>
                           <p className="text-xs text-stone-500">Generation failed</p>
                         </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full w-full flex items-center justify-center">
                  <div className="text-center max-w-md mx-auto p-8 rounded-3xl border-2 border-dashed border-stone-200/50 bg-white/40 backdrop-blur-sm">
                    <div className="w-16 h-16 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-4 text-stone-300">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="text-stone-600 font-serif text-2xl italic mb-2">The Canvas</h3>
                    <p className="text-stone-400 text-sm font-light leading-relaxed">
                      Your generated masterpiece will appear here. <br/>
                      Start by uploading a photo and selecting your wardrobe.
                    </p>
                  </div>
                </div>
              )}
           </div>
        </div>
      </main>
    </div>
  );
};
