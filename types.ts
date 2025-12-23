
export interface User {
  id: string;
  email: string;
  avatar_url?: string;
  full_name?: string;
  // Database fields
  user_level: 'normal' | 'vip';
  points: number;
  total_recharged: number;
}

export interface UploadedImage {
  id: string;
  file: File;
  previewUrl: string;
  type: 'person' | 'apparel';
}

export interface GenerationResult {
  imageUrl: string;
  timestamp: number;
}

export interface GenerationSlot {
  id: number;
  status: 'idle' | 'loading' | 'success' | 'error';
  url?: string;
}

export interface AppState {
  user: User | null;
  isLoading: boolean;
  activeView: 'login' | 'dashboard';
}
