import React, { useRef } from 'react';

interface ImageUploadProps {
  label: string;
  subLabel?: string;
  onUpload: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  className?: string;
}

export const ImageUpload: React.FC<ImageUploadProps> = ({ 
  label, 
  subLabel, 
  onUpload, 
  accept = "image/*", 
  multiple = false,
  className = "h-48 w-full" 
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onUpload(Array.from(e.target.files));
      // Reset value to allow re-uploading same file if needed
      e.target.value = '';
    }
  };

  return (
    <div 
      onClick={handleClick}
      className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-white/50 hover:bg-white hover:border-emerald-400 transition-all duration-300 cursor-pointer overflow-hidden ${className}`}
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept={accept} 
        multiple={multiple} 
        className="hidden" 
      />
      
      <div className="z-10 flex flex-col items-center text-center p-4 transition-transform duration-300 group-hover:scale-105">
        <div className="p-2 mb-2 rounded-full bg-stone-100 group-hover:bg-emerald-50 text-stone-400 group-hover:text-emerald-500 transition-colors">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
        </div>
        <span className="text-sm font-semibold text-stone-700 leading-tight">{label}</span>
        {subLabel && <span className="text-[10px] text-stone-400 mt-1">{subLabel}</span>}
      </div>
      
      {/* Decorative hover effect */}
      <div className="absolute inset-0 bg-gradient-to-tr from-emerald-50/0 to-emerald-50/50 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </div>
  );
};