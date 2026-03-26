

import React, { useState } from 'react';
import { useCurrentAccount } from '@mysten/dapp-kit';
import Navbar from './components/Navbar';
import Landing from './pages/Landing';
import About from './pages/About';
import BattleArena from './components/BattleArena';

export default function App() {
  const [page, setPage] = useState<'landing' | 'arena' | 'about'>('landing');
  const account = useCurrentAccount();

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)' }}>
      <Navbar onNav={setPage} />
      {page === 'landing' && <Landing onStart={() => setPage('arena')} />}
      {page === 'arena' && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
          <h1 style={{ fontSize: 40, fontWeight: 900, letterSpacing: 2, color: '#38bdf8', marginBottom: 8 }}>ChainClash ⚔️</h1>
          <p style={{ color: '#fbbf24', fontWeight: 600, marginBottom: 32 }}>Turn-Based On-Chain Battle Game</p>
          {account ? <BattleArena account={account} /> : <p style={{ color: '#fff', fontWeight: 600, fontSize: 20 }}>Connect your wallet to play.</p>}
        </div>
      )}
      {page === 'about' && <About />}
    </div>
  );
}
