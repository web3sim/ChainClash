# ChainClash

ChainClash is a real turn-based on-chain battle game on OneChain testnet. Every move is a signed blockchain transaction, and game state is stored directly in a shared on-chain object.

## What ChainClash Includes

- Move smart contract for game creation and turn-based actions
- React + Vite frontend with wallet connect
- On-chain create game flow with game object auto-detection
- On-chain move submission (Attack, Defend, Power Up)
- Explorer links for transaction and object tracking
- Internal game-state auto-refresh every 10 seconds after a game is connected

## Deployed Contract (Current)

- Package ID: `0xd8e4ef5c70ccd3fb083d363334ebc4916c5151760d0aab733fd9a9c84eba23bb`
- Publish Tx Digest: `HdPkLHzcVLkvdMaYDxQDuoSCZcjDp51fagL4Ee9ZFk2U`
- Network: OneChain testnet
- Sender: `0x46817d24c4f588f52e87babaa1d947a8a7b0c3929951731be9decd6d6246ca25`

## Project Structure

```text
ChainClash/
	contracts/
		Move.toml
		sources/chainclash.move
	frontend/
		.env
		.env.example
		src/
			App.tsx
			components/BattleArena.tsx
			components/BattleArena.css
			config/network.ts
			pages/Landing.tsx
```

## Contract API

Module: `::game`

- `create_game(opponent: address, ctx: &mut TxContext)`
	- Creates a shared `Game` object with two players.
	- `player1` is transaction sender.
	- `player2` is the passed opponent address.

- `play_move(game: &mut Game, action: u8, ctx: &mut TxContext)`
	- `action = 0`: Attack
	- `action = 1`: Defend
	- `action = 2`: Power Up
	- Enforces turn ownership and updates HP/power/defense.

## Frontend Environment

Set this value in `frontend/.env`:

```env
VITE_PACKAGE_ID=0xd8e4ef5c70ccd3fb083d363334ebc4916c5151760d0aab733fd9a9c84eba23bb
```

Same value is also in `frontend/.env.example`.

## Local Run

```bash
cd frontend
npm install
npm run dev
```

Open the Vite URL shown in terminal, usually:

- `http://localhost:5173`
- or `http://localhost:5174`

## Gameplay Guide

1. Connect wallet on landing page.
2. Go to Arena.
3. Create game:
	 - Enter full opponent address (`0x` + 64 hex chars).
	 - Click **Create On-Chain Game**.
4. After success:
	 - App attempts to auto-detect Game object ID.
	 - If not auto-detected, copy it from transaction object changes and load manually.
5. Play moves:
	 - Only active turn player can submit action.
6. State sync:
	 - Manual sync: **Sync Game** button.
	 - Auto sync: every 10 seconds while a game is connected.

## Explorer Links

- Transaction: `https://onescan.cc/testnet/transactionBlocksDetail?digest=<TX_DIGEST>`
- Object: `https://onescan.cc/testnet/objectDetails?address=<OBJECT_ID>`

## Troubleshooting

### Wallet is not part of this game

This means the connected wallet address is neither `player1` nor `player2` in the loaded game object.

Checks:

1. Ensure both browser windows use different intended wallets.
2. Ensure the loaded game object ID is the one created in your recent create tx.
3. Verify `player1.fields.addr` and `player2.fields.addr` on object explorer.

### Failed to fetch / endpoint failure

Possible causes:

1. Temporary RPC/network issue.
2. Browser extension/network restrictions.
3. Wallet connected to wrong network.

Checks:

1. Refresh and retry.
2. Confirm wallet is on testnet.
3. Confirm RPC URL in frontend is `https://rpc-testnet.onelabs.cc:443`.

### No gas

If action cannot execute, fund wallet:

```bash
one client faucet --address <WALLET_ADDRESS>
```

### Package mismatch

If calls fail with function/argument mismatch, confirm frontend package id matches latest deployed package in this README.

## Notes

- ChainClash uses shared on-chain state for multiplayer turns.
- UI prevents action buttons when it is not your turn.
- Auto-refresh updates connected game state in the background every 10 seconds.
