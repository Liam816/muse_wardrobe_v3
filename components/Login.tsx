import React, { useState } from 'react';
import { SpotlightEffect } from './SpotlightEffect';
import { Button } from './Button';
import { isSupabaseConfigured, signInWithGoogle, signInWithEmail, signUpWithEmail } from '../services/supabaseService';

interface LoginProps {
  onDemoLogin: () => void;
}

export const Login: React.FC<LoginProps> = ({ onDemoLogin }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    if (!isSupabaseConfigured()) {
      onDemoLogin();
    } else {
      await signInWithGoogle();
    }
  };

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setError(null);
    setMessage(null);
    setConfirmPassword('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setIsLoading(true);

    try {
      if (!isSupabaseConfigured()) {
        // Fallback for visual demo if no keys
        setTimeout(() => {
            onDemoLogin();
        }, 1000);
        return;
      }

      if (isSignUp) {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        const { data, error } = await signUpWithEmail(email, password);
        if (error) throw error;
        if (data.user) {
           setMessage("Account created! Please check your email to verify.");
        }
      } else {
        const { data, error } = await signInWithEmail(email, password);
        if (error) throw error;
        if (data.user) {
          // Page reload or parent state update will handle the session check
          window.location.reload(); 
        }
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setIsLoading(false);
    }
  };

  const EyeIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );

  const EyeSlashIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
    </svg>
  );

  return (
    <div className="relative min-h-screen w-full flex items-center justify-center overflow-hidden bg-[#fafaf9]">
      {/* Dynamic Background */}
      <SpotlightEffect />
      
      {/* Decorative Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-30">
        <div className="absolute top-[10%] left-[10%] w-64 h-64 rounded-full bg-emerald-100 blur-3xl mix-blend-multiply animate-pulse"></div>
        <div className="absolute bottom-[10%] right-[10%] w-96 h-96 rounded-full bg-stone-200 blur-3xl mix-blend-multiply"></div>
      </div>

      {/* Main Card */}
      <div className="relative z-10 w-full max-w-md p-8 bg-white/70 backdrop-blur-xl border border-white/60 shadow-2xl rounded-3xl mx-4 transition-all duration-300">
        <div className="text-center mb-8">
          <div className="w-10 h-10 bg-stone-800 rounded-full flex items-center justify-center text-white font-serif italic text-lg mx-auto mb-3 shadow-lg shadow-emerald-900/10">M</div>
          <h1 className="text-3xl font-serif italic text-stone-800 mb-1">Muse</h1>
          <p className="text-stone-500 font-light tracking-wide uppercase text-[10px]">AI Wardrobe Stylist</p>
        </div>

        <div className="space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-lg font-medium text-stone-800">{isSignUp ? 'Create an Account' : 'Welcome Back'}</h2>
            <p className="text-xs text-stone-500 leading-relaxed">
              {isSignUp ? 'Start your style journey today.' : 'Please enter your details.'}
            </p>
          </div>

          {/* Email Form */}
          <form onSubmit={handleEmailAuth} className="space-y-4">
            <div className="space-y-3">
              <div>
                <input
                  type="email"
                  placeholder="Email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-white border border-stone-200 text-stone-800 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                  required
                />
              </div>
              
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-12 py-3 rounded-xl bg-white border border-stone-200 text-stone-800 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none p-1"
                >
                  {showPassword ? <EyeSlashIcon /> : <EyeIcon />}
                </button>
              </div>

              {isSignUp && (
                <div className="relative animate-fadeIn">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm Password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-4 pr-12 py-3 rounded-xl bg-white border border-stone-200 text-stone-800 placeholder-stone-400 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-600 focus:outline-none p-1"
                  >
                    {showConfirmPassword ? <EyeSlashIcon /> : <EyeIcon />}
                  </button>
                </div>
              )}
            </div>

            {error && <div className="text-red-500 text-xs text-center bg-red-50 p-2 rounded-lg border border-red-100">{error}</div>}
            {message && <div className="text-emerald-600 text-xs text-center bg-emerald-50 p-2 rounded-lg border border-emerald-100">{message}</div>}

            <Button 
              type="submit" 
              className="w-full py-3 shadow-lg shadow-stone-200"
              isLoading={isLoading}
            >
              {isSignUp ? 'Sign Up' : 'Sign In'}
            </Button>
          </form>

          <div className="text-center">
            <button 
              onClick={toggleMode}
              className="text-xs text-stone-500 hover:text-emerald-600 transition-colors underline-offset-2 hover:underline"
            >
              {isSignUp ? "Already have an account? Sign in" : "Don't have an account? Sign up"}
            </button>
          </div>
          
          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t border-stone-200"></span>
            </div>
            <div className="relative flex justify-center text-[10px] uppercase tracking-wider">
              <span className="bg-white/60 px-2 text-stone-400 backdrop-blur-sm rounded">or continue with</span>
            </div>
          </div>

          <div className="space-y-3">
            <Button 
              onClick={handleGoogleLogin} 
              className="w-full flex items-center justify-center gap-3 bg-white text-stone-700 hover:bg-stone-50 border border-stone-200 shadow-sm transition-all"
              variant="outline"
              type="button"
            >
               <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    fill="#4285F4"
                  />
                  <path
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    fill="#34A853"
                  />
                  <path
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    fill="#FBBC05"
                  />
                  <path
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    fill="#EA4335"
                  />
                </svg>
              Google
            </Button>

            <Button 
              onClick={onDemoLogin} 
              variant="ghost" 
              className="w-full text-xs text-stone-400 hover:text-stone-600"
              type="button"
            >
              Enter as Guest
            </Button>
          </div>

        </div>
      </div>
      
      <div className="absolute bottom-6 text-stone-400 text-xs font-light">
        © 2024 Muse Inc. All rights reserved.
      </div>
    </div>
  );
};