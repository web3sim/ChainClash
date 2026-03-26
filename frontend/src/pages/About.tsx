import React from 'react';

export default function About() {
  return (
    <section style={{ maxWidth: 700, margin: '0 auto', padding: 32, color: '#f1f5f9' }}>
      <h2 style={{ fontSize: 32, fontWeight: 800, color: '#38bdf8', marginBottom: 16 }}>About ChainClash</h2>
      <p style={{ fontSize: 18, marginBottom: 18 }}>
        <b>ChainClash</b> is a turn-based on-chain battle game built on OneChain. Players connect their wallets, create or join battles, and use strategy to defeat opponents in real-time. All game actions are secured and verified on-chain using Move smart contracts.
      </p>
      <ul style={{ fontSize: 17, marginBottom: 18, lineHeight: 1.7 }}>
        <li>⚡ <b>On-Chain Gameplay:</b> Every move is a blockchain transaction.</li>
        <li>🪙 <b>Wallet Integration:</b> Connect, sign, and play with your OneChain wallet.</li>
        <li>🏆 <b>Leaderboards:</b> Track top players and recent battles.</li>
        <li>🎨 <b>Modern UI:</b> Bold, responsive, and mobile-friendly design.</li>
      </ul>
      <p style={{ fontSize: 17, color: '#fbbf24' }}>
        Powered by OneChain · Built with Move & React
      </p>
    </section>
  );
}
