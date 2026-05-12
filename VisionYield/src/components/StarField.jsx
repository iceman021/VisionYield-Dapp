import React, { useMemo } from 'react';

export default function StarField({ count = 120 }) {
  const stars = useMemo(() => {
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 0.5,
      opacity: Math.random() * 0.7 + 0.1,
      delay: Math.random() * 4,
      duration: Math.random() * 3 + 2,
    }));
  }, [count]);

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
      {stars.map(star => (
        <div
          key={star.id}
          className="absolute rounded-full"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            background: star.size > 1.5
              ? `radial-gradient(circle, rgba(20,184,166,${star.opacity}) 0%, rgba(255,255,255,${star.opacity * 0.5}) 100%)`
              : `rgba(255,255,255,${star.opacity})`,
            animation: `twinkle ${star.duration}s ease-in-out ${star.delay}s infinite`,
          }}
        />
      ))}
      {/* Nebula glow */}
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(ellipse at 20% 30%, rgba(20,184,166,0.04) 0%, transparent 50%), radial-gradient(ellipse at 80% 70%, rgba(15,118,110,0.06) 0%, transparent 50%)',
        }}
      />
    </div>
  );
}
