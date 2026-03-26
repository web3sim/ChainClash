import { useEffect, useMemo, useState } from 'react'
import { useSignTransaction, useSuiClient } from '@mysten/dapp-kit'
import { Transaction } from '@mysten/sui/transactions'
import { PACKAGE_ID, objectUrl, txUrl } from '../config/network'
import './BattleArena.css'

interface BattleArenaProps {
  account: { address: string }
}

type GameFields = {
  player1?: { addr?: string; hp?: string | number; power?: string | number; defending?: boolean }
  player2?: { addr?: string; hp?: string | number; power?: string | number; defending?: boolean }
  turn?: string | number
  finished?: boolean
  winner?: { vec?: string[] }
}

const ACTIONS = [
  { id: 0, label: 'Attack', className: 'btn-attack' },
  { id: 1, label: 'Defend', className: 'btn-defend' },
  { id: 2, label: 'Power Up', className: 'btn-power' },
] as const

const shortAddr = (a?: string) => (a ? `${a.slice(0, 8)}...${a.slice(-6)}` : '-')
const toNum = (v: string | number | undefined) => Number(v ?? 0)
const isLikelyAddress = (v: string) => /^0x[0-9a-fA-F]{64}$/.test(v.trim())
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
const normalizeAddress = (a?: string) => {
  if (!a) return ''
  const raw = a.trim().toLowerCase().replace(/^0x/, '')
  if (!/^[0-9a-f]*$/.test(raw)) return ''
  return `0x${raw.padStart(64, '0')}`
}

export default function BattleArena({ account }: BattleArenaProps) {
  const client = useSuiClient()
  const { mutateAsync: signTransaction } = useSignTransaction()

  const [opponent, setOpponent] = useState('')
  const [gameIdInput, setGameIdInput] = useState('')
  const [gameId, setGameId] = useState('')
  const [game, setGame] = useState<GameFields | null>(null)
  const [txDigest, setTxDigest] = useState('')
  const [error, setError] = useState('')
  const [log, setLog] = useState<string[]>([])
  const [pending, setPending] = useState(false)

  const ensureGas = async () => {
    const bal = await client.getBalance({ owner: account.address })
    const total = BigInt(bal.totalBalance)
    if (total === 0n) {
      throw new Error('No testnet gas found for this wallet. Fund it with one client faucet and retry.')
    }
  }

  const executeSignedWithRetry = async (bytes: string, signature: string) => {
    let lastError: unknown
    for (let i = 0; i < 3; i += 1) {
      try {
        const result = await client.executeTransactionBlock({
          transactionBlock: bytes,
          signature,
          options: { showEffects: true, showObjectChanges: true },
          requestType: 'WaitForEffectsCert',
        })
        return result
      } catch (e: unknown) {
        lastError = e
        const message = e instanceof Error ? e.message : String(e)
        if (!message.includes('Could not find the referenced transaction')) {
          throw e
        }
        await sleep(900 * (i + 1))
      }
    }
    throw lastError instanceof Error ? lastError : new Error('Failed to execute transaction')
  }

  const waitForDigestVisible = async (digest: string) => {
    for (let i = 0; i < 8; i += 1) {
      try {
        await client.getTransactionBlock({ digest })
        return
      } catch {
        await sleep(700)
      }
    }
  }

  const player1Addr = useMemo(() => normalizeAddress(game?.player1?.addr), [game?.player1?.addr])
  const player2Addr = useMemo(() => normalizeAddress(game?.player2?.addr), [game?.player2?.addr])
  const currentAddr = useMemo(() => normalizeAddress(account.address), [account.address])

  const role = useMemo<'player1' | 'player2' | 'spectator'>(() => {
    if (!currentAddr) return 'spectator'
    if (currentAddr === player1Addr) return 'player1'
    if (currentAddr === player2Addr) return 'player2'
    return 'spectator'
  }, [currentAddr, player1Addr, player2Addr])

  const meIsP1 = role === 'player1'
  const myTurn = useMemo(() => {
    if (!game) return false
    if (role === 'spectator') return false
    return (toNum(game.turn) === 1 && role === 'player1') || (toNum(game.turn) === 2 && role === 'player2')
  }, [game, role])

  const hp1 = toNum(game?.player1?.hp)
  const hp2 = toNum(game?.player2?.hp)
  const myHp = meIsP1 ? hp1 : hp2
  const oppHp = meIsP1 ? hp2 : hp1

  const refreshGame = async (id?: string, silent = false) => {
    const targetId = (id ?? gameId).trim()
    if (!targetId) return
    if (!silent) {
      setError('')
    }
    try {
      const res = await client.getObject({ id: targetId, options: { showContent: true } })
      const content = res.data?.content as { dataType: string; fields: unknown } | undefined
      if (!content || content.dataType !== 'moveObject') {
        throw new Error('Object is not a valid game object')
      }
      const raw = content.fields as {
        player1?: { fields?: GameFields['player1'] } | GameFields['player1']
        player2?: { fields?: GameFields['player2'] } | GameFields['player2']
        turn?: string | number
        finished?: boolean
        winner?: { vec?: string[] } | null
      }
      const unwrapPlayer = (p: unknown): GameFields['player1'] | undefined => {
        if (!p || typeof p !== 'object') return undefined
        if ('fields' in p && (p as { fields?: unknown }).fields && typeof (p as { fields?: unknown }).fields === 'object') {
          return (p as { fields: GameFields['player1'] }).fields
        }
        return p as GameFields['player1']
      }
      const fields: GameFields = {
        player1: unwrapPlayer(raw.player1),
        player2: unwrapPlayer(raw.player2),
        turn: raw.turn,
        finished: raw.finished,
        winner: raw.winner ?? { vec: [] },
      }
      setGame(fields)
      setGameId(targetId)
      setGameIdInput(targetId)
      if (!silent) {
        setLog((prev) => [`Synced game ${shortAddr(targetId)}`, ...prev].slice(0, 20))
      }
    } catch (e: unknown) {
      if (!silent) {
        setError(e instanceof Error ? e.message : 'Failed to load game')
      }
    }
  }

  useEffect(() => {
    if (!gameId) return
    const timer = setInterval(() => {
      if (!pending) {
        void refreshGame(gameId, true)
      }
    }, 10_000)
    return () => clearInterval(timer)
  }, [gameId, pending])

  const resolveCreatedGameId = async (digest: string) => {
    const tx = await client.getTransactionBlock({ digest, options: { showObjectChanges: true } })
    const created = tx.objectChanges?.find(
      (c: { type: string; objectType?: unknown; objectId?: unknown }) =>
        c.type === 'created' &&
        'objectType' in c &&
        typeof c.objectType === 'string' &&
        c.objectType.includes('::game::Game'),
    )
    if (created && 'objectId' in created && typeof created.objectId === 'string') {
      return created.objectId
    }
    return ''
  }

  const resolveCreatedGameIdFromResult = (result: { objectChanges?: Array<{ type?: string; objectType?: string; objectId?: string }> | null }) => {
    const created = result.objectChanges?.find(
      (c) => c.type === 'created' && typeof c.objectType === 'string' && c.objectType.includes('::game::Game'),
    )
    return created?.objectId ?? ''
  }

  const createGame = () => {
    if (!PACKAGE_ID) {
      setError('Missing VITE_PACKAGE_ID. Add it in .env and restart dev server.')
      return
    }
    if (!isLikelyAddress(opponent)) {
      setError('Enter a valid 32-byte opponent address (0x + 64 hex chars).')
      return
    }

    setError('')
    void (async () => {
      setPending(true)
      try {
        await ensureGas()
        const tx = new Transaction()
        tx.setSender(account.address)
        tx.setGasBudget(20_000_000)
        tx.moveCall({
          target: `${PACKAGE_ID}::game::create_game`,
          arguments: [tx.pure.address(opponent.trim())],
        })

        const signed = await signTransaction({ transaction: tx })
        const res = await executeSignedWithRetry(signed.bytes, signed.signature)

        setTxDigest(res.digest)
        setLog((prev) => [`Create game tx: ${res.digest}`, ...prev].slice(0, 20))

        let createdId = resolveCreatedGameIdFromResult(res)
        if (!createdId) {
          await waitForDigestVisible(res.digest)
          createdId = await resolveCreatedGameId(res.digest)
        }

        if (createdId) {
          setGameId(createdId)
          setGameIdInput(createdId)
          try {
            await refreshGame(createdId)
          } catch {
            // Transaction already succeeded; only game-state sync failed.
          }
        } else {
          setError('Transaction succeeded, but game ID was not auto-detected yet. Open tx link and copy created Game object ID, then use Load Existing Game.')
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? `Wallet rejected or tx failed: ${e.message}` : 'Unable to prepare transaction')
      } finally {
        setPending(false)
      }
    })()
  }

  const playMove = (action: number) => {
    if (!PACKAGE_ID) {
      setError('Missing VITE_PACKAGE_ID. Add it in .env and restart dev server.')
      return
    }
    if (!gameId) {
      setError('Load a game object first')
      return
    }
    setError('')
    void (async () => {
      setPending(true)
      try {
        await ensureGas()
        const tx = new Transaction()
        tx.setSender(account.address)
        tx.setGasBudget(20_000_000)
        tx.moveCall({
          target: `${PACKAGE_ID}::game::play_move`,
          arguments: [tx.object(gameId), tx.pure.u8(action)],
        })

        const signed = await signTransaction({ transaction: tx })
        const res = await executeSignedWithRetry(signed.bytes, signed.signature)

        setTxDigest(res.digest)
        setLog((prev) => [`Move ${action} tx: ${res.digest}`, ...prev].slice(0, 20))
        await waitForDigestVisible(res.digest)
        await refreshGame(gameId)
      } catch (e: unknown) {
        setError(e instanceof Error ? `Wallet rejected or tx failed: ${e.message}` : 'Unable to prepare transaction')
      } finally {
        setPending(false)
      }
    })()
  }

  return (
    <div className="arena-shell">
      <div className="arena-grid">
        <div>
          <div className="stat-card" style={{ marginBottom: 14 }}>
            <div className="label">Create New Match</div>
            <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
              <input
                className="input"
                placeholder="Opponent address (0x...)"
                value={opponent}
                onChange={(e) => setOpponent(e.target.value)}
              />
              <button className="btn btn-primary" onClick={createGame} disabled={pending}>
                {pending ? 'Creating...' : 'Create On-Chain Game'}
              </button>
            </div>
          </div>

          <div className="stat-card" style={{ marginBottom: 14 }}>
            <div className="label">Load Existing Game</div>
            <div style={{ display: 'grid', gap: 10, marginTop: 10 }}>
              <input
                className="input"
                placeholder="Game object ID (0x...)"
                value={gameIdInput}
                onChange={(e) => setGameIdInput(e.target.value)}
              />
              <div className="actions">
                <button className="btn btn-ghost" onClick={() => refreshGame(gameIdInput)} disabled={pending}>
                  Sync Game
                </button>
                {gameId && (
                  <a className="link" href={objectUrl(gameId)} target="_blank" rel="noreferrer">
                    View object on explorer
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="stat-card">
            <div className="label">Battle Actions</div>
            <div className="actions" style={{ marginTop: 10 }}>
              {ACTIONS.map((a) => (
                <button
                  key={a.id}
                  className={`btn ${a.className}`}
                  onClick={() => playMove(a.id)}
                  disabled={pending || !game || !myTurn || Boolean(game.finished) || role === 'spectator'}
                >
                  {a.label}
                </button>
              ))}
            </div>
            <div className="status" style={{ marginTop: 12 }}>
              {!game && 'No game loaded yet.'}
              {game && role === 'spectator' && 'Connected wallet is not part of this game.'}
              {game && role !== 'spectator' && !game.finished && (myTurn ? 'Your turn' : 'Opponent turn')}
              {game && game.finished && `Game finished. Winner: ${shortAddr(game.winner?.vec?.[0])}`}
            </div>
          </div>
        </div>

        <div>
          <div className="stat-card" style={{ marginBottom: 14 }}>
            <div className="label">You</div>
            <div className="hp-text" style={{ color: '#38bdf8' }}>{myHp}</div>
            <div className="label" style={{ marginTop: 12 }}>Address</div>
            <div className="value">{shortAddr(account.address)}</div>
          </div>

          <div className="stat-card" style={{ marginBottom: 14 }}>
            <div className="label">Opponent</div>
            <div className="hp-text" style={{ color: '#fbbf24' }}>{oppHp}</div>
            <div className="label" style={{ marginTop: 12 }}>Address</div>
            <div className="value">{shortAddr(meIsP1 ? game?.player2?.addr : game?.player1?.addr)}</div>
          </div>

          <div className="stat-card">
            <div className="label">Latest Transaction</div>
            {txDigest ? (
              <a className="link" href={txUrl(txDigest)} target="_blank" rel="noreferrer">{txDigest}</a>
            ) : (
              <div className="value">No transaction yet.</div>
            )}
            {error && <div className="status" style={{ marginTop: 10, borderColor: '#7f1d1d', color: '#fca5a5' }}>{error}</div>}
          </div>

          <div className="log">
            {log.length === 0 && <div className="log-item">Action history will appear here.</div>}
            {log.map((line, idx) => (
              <div className="log-item" key={`${line}-${idx}`}>{line}</div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
