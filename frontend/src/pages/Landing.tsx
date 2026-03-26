import React from 'react';
import { ConnectButton } from '@mysten/dapp-kit';

export default function Landing({ onStart }: { onStart: () => void }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #0ea5e9 0%, #1e293b 100%)' }}>
      <h1 style={{ fontSize: 56, fontWeight: 900, color: '#fff', letterSpacing: 2, marginBottom: 12, textShadow: '0 4px 32px #0ea5e9' }}>
        ChainClash
      </h1>
      <p style={{ color: '#fbbf24', fontWeight: 600, fontSize: 22, marginBottom: 32, maxWidth: 480, textAlign: 'center' }}>
        The ultimate turn-based on-chain battle game. Connect your wallet, challenge opponents, and prove your skill on OneChain!
      </p>
      <ConnectButton style={{ marginBottom: 32, fontSize: 20, padding: '12px 32px', borderRadius: 10, background: '#38bdf8', color: '#0f172a', fontWeight: 700, border: 'none', boxShadow: '0 2px 16px #0ea5e9' }} />
      <button onClick={onStart} style={{ fontSize: 22, padding: '14px 40px', borderRadius: 12, background: '#fbbf24', color: '#0f172a', fontWeight: 900, border: 'none', boxShadow: '0 2px 16px #fbbf24', marginTop: 12 }}>
        Enter Arena
      </button>
      <div style={{ marginTop: 48, color: '#e0e7ef', fontSize: 16, opacity: 0.7 }}>
        <span>Powered by OneChain · Built with Move & React</span>
      </div>
    </div>
  );
}
