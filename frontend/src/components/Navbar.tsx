import React from 'react';

export default function Navbar({ onNav }: { onNav: (page: string) => void }) {
  return (
    <nav style={{ width: '100%', background: '#0ea5e9', padding: '16px 0', boxShadow: '0 2px 16px #0ea5e9', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 32 }}>
      <span onClick={() => onNav('landing')} style={{ fontWeight: 900, fontSize: 28, color: '#fff', letterSpacing: 2, cursor: 'pointer', textShadow: '0 2px 16px #1e293b' }}>
        ChainClash
      </span>
      <span onClick={() => onNav('arena')} style={{ fontWeight: 700, fontSize: 18, color: '#fbbf24', cursor: 'pointer' }}>
        Arena
      </span>
      <span onClick={() => onNav('about')} style={{ fontWeight: 700, fontSize: 18, color: '#fff', cursor: 'pointer' }}>
        About
      </span>
    </nav>
  );
}
