import React, { useEffect, useState } from 'react';

export const SpotlightEffect: React.FC = () => {
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div 
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden transition-opacity duration-500"
      style={{
        background: `radial-gradient(
          800px circle at ${position.x}px ${position.y}px, 
          rgba(52, 211, 153, 0.15), 
          transparent 50%
        )` 
        // A soft, living emerald glow (emerald-400 with low opacity) fading to transparent
      }}
    />
  );
};