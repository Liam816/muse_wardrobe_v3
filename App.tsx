
import React, { useEffect, useState } from 'react';
import { Login } from './components/Login';
import { Dashboard } from './components/Dashboard';
import { AppState } from './types';
import { getCurrentUser } from './services/supabaseService';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>({
    user: null,
    isLoading: true,
    activeView: 'login',
  });

  useEffect(() => {
    console.log('[App] useEffect 开始 - 时间:', new Date().toISOString());
    
    // Check for existing session on mount
    const checkSession = async () => {
      console.log('[App] checkSession 函数开始执行');
      const user = await getCurrentUser();
      console.log('[App] getCurrentUser 返回结果:', user ? '有用户' : '无用户');
      
      if (user) {
        console.log('[App] 切换到 Dashboard');
        setState({
          user,
          isLoading: false,
          activeView: 'dashboard'
        });
      } else {
        console.log('[App] 停留在 Login 页面');
        setState(prev => ({ ...prev, isLoading: false }));
      }
      console.log('[App] checkSession 完成 - 时间:', new Date().toISOString());
    };

    checkSession();
    console.log('[App] checkSession 已调用（但可能还没完成）');
  }, []);

  const handleDemoLogin = () => {
    // Simulates a login for demonstration purposes without Supabase keys
    setState({
      user: {
        id: 'guest-123',
        email: 'guest@muse.ai',
        full_name: 'Guest User',
        avatar_url: 'https://picsum.photos/200',
        user_level: 'normal',
        points: 10,
        total_recharged: 0
      },
      isLoading: false,
      activeView: 'dashboard'
    });
  };

  const handleLogout = () => {
    setState({
      user: null,
      isLoading: false,
      activeView: 'login'
    });
  };

  if (state.isLoading) {
    console.log('[App] 渲染 Loading 界面');
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#fafaf9]">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  console.log('[App] 渲染主界面, activeView:', state.activeView);

  return (
    <>
      {state.activeView === 'login' ? (
        <Login onDemoLogin={handleDemoLogin} />
      ) : (
        <Dashboard user={state.user} onLogout={handleLogout} />
      )}
    </>
  );
};

export default App;
