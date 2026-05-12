import React from 'react';
import { motion } from 'framer-motion';
import { Activity, Brain, History } from 'lucide-react';

const TABS = [
  { id: 'radar',   label: 'Live Radar',      icon: Activity },
  { id: 'ai',      label: 'VisionYield AI',  icon: Brain },
  { id: 'history', label: 'Session History', icon: History },
];

export default function NavTabs({ active, onChange, isDark = true }) {
  const activeBg   = isDark ? 'rgba(20,184,166,0.12)' : 'rgba(20,184,166,0.14)';
  const inactiveBg = isDark ? 'transparent'            : 'transparent';
  const wrapperBg  = isDark
    ? 'rgba(255,255,255,0.04)'
    : 'rgba(255,255,255,0.88)';
  const wrapperBorder = isDark
    ? '1px solid rgba(255,255,255,0.08)'
    : '1px solid rgba(0,0,0,0.08)';

  return (
    <div
      className="flex items-center gap-1 p-1 rounded-2xl mb-7"
      style={{
        background: wrapperBg,
        border: wrapperBorder,
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        boxShadow: isDark
          ? '0 4px 24px rgba(0,0,0,0.3)'
          : '0 2px 12px rgba(0,0,0,0.08)',
      }}
    >
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive = active === id;
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className="relative flex-1 flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl transition-all duration-200 text-sm font-semibold"
            style={{
              background: isActive ? activeBg : inactiveBg,
              color: isActive
                ? '#2dd4bf'
                : isDark ? 'rgba(148,163,184,0.8)' : 'rgba(100,116,139,0.9)',
              border: isActive
                ? '1px solid rgba(20,184,166,0.3)'
                : '1px solid transparent',
            }}
          >
            {isActive && (
              <motion.span
                layoutId="nav-pill"
                className="absolute inset-0 rounded-xl"
                style={{ background: activeBg, border: '1px solid rgba(20,184,166,0.25)' }}
                transition={{ type: 'spring', stiffness: 400, damping: 36 }}
              />
            )}
            <span className="relative z-10 flex items-center gap-2">
              <Icon size={14} />
              <span className="hidden sm:inline">{label}</span>
              <span className="sm:hidden">{label.split(' ')[0]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
