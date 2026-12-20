import { useState } from 'react'
import { sound } from '../lib/sound'
import { OMAMORI_POINTS } from '../lib/rules'
import './RareScreen.css'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const BASE = import.meta.env.BASE_URL

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function generateTiles(teams, activeTeamIndex) {
  const allZero = teams.every(t => t.score === 0)
  const tiles = [
    allZero ? { type: 'points', value: 15 } : { type: 'swap' },
    { type: 'omamori' },
    { type: 'omamori' },
    { type: 'points', value: 15 },
  ]
  return shuffle(tiles)
}

function RareScreen({ game, updateGame, goTo }) {
  const [tiles] = useState(() => generateTiles(game.teams, game.activeTeamIndex))
  const [letters] = useState(() => shuffle([...ALPHABET]).slice(0, 4))
  const [tileStates, setTileStates] = useState(Array(4).fill('hidden'))
  const [flippedIndex, setFlippedIndex] = useState(null)
  const [panel, setPanel] = useState('waiting')
  const [swapTarget, setSwapTarget] = useState(null)

  const team = game.teams[game.activeTeamIndex]
  const currentIdx = game.activeTeamIndex

  const handleFlip = (index) => {
    if (tileStates[index] !== 'hidden' || flippedIndex !== null) return

    sound.play('cardFlip')
    setTileStates(prev => {
      const next = [...prev]
      next[index] = 'flipping'
      return next
    })

    setTimeout(() => {
      setTileStates(prev => {
        const next = [...prev]
        next[index] = tiles[index].type
        return next
      })
      setFlippedIndex(index)
      setPanel(tiles[index].type)
      sound.play(tiles[index].type === 'swap' ? 'correct' : 'celebration')
    }, 150)
  }

  // Every confirm below saves the result to the game state right away.
  // pendingScoreChange / pendingSwap only drive the scoreboard animation.
  const awardPoints = (points, resultText, extra = () => ({})) => {
    updateGame(prev => {
      const teamIndex = prev.activeTeamIndex
      const oldScore = prev.teams[teamIndex].score
      const newScore = oldScore + points
      return {
        teams: prev.teams.map((t, i) =>
          i === teamIndex ? { ...t, score: newScore, ...extra(t) } : t
        ),
        activeTeamIndex: (teamIndex + 1) % prev.teamCount,
        turnHistory: [...prev.turnHistory, { name: prev.teams[teamIndex].name, result: resultText }],
        pendingScoreChange: { teamIndex, oldScore, newScore },
      }
    })
    goTo('scoreboard')
  }

  const handleConfirmPoints = (value) => {
    awardPoints(value, `Rare (+${value} points)`)
  }

  const handleConfirmOmamori = () => {
    awardPoints(OMAMORI_POINTS, `Rare (omamori, +${OMAMORI_POINTS} points)`, () => ({ omamori: 1 }))
  }

  const handleConfirmSwap = () => {
    if (swapTarget === null) return
    updateGame(prev => {
      const from = prev.activeTeamIndex
      const to = swapTarget
      const fromScore = prev.teams[from].score
      const toScore = prev.teams[to].score
      const teams = prev.teams.map((t, i) => {
        if (i === from) return { ...t, score: toScore }
        if (i === to) return { ...t, score: fromScore }
        return t
      })
      return {
        teams,
        activeTeamIndex: (from + 1) % prev.teamCount,
        turnHistory: [...prev.turnHistory, { name: prev.teams[from].name, result: 'Rare (swap)' }],
        pendingSwap: { from, to, fromScore, toScore },
      }
    })
    goTo('scoreboard')
  }

  const tile = flippedIndex !== null ? tiles[flippedIndex] : null

  return (
    <div className="rare-screen">
      <div className="rare-topbar">
        <span className="rare-team-label">{team.name} – Choose 1 rare card!</span>
      </div>

      <div className="rare-body">
        <div className="rare-grid">
          {tiles.map((t, i) => {
            const state = tileStates[i]
            let cls = 'rare-tile'
            if (state === 'flipping') cls += ' flipping'
            if (state !== 'hidden' && state !== 'flipping') cls += ' flipped selected-rare'

            return (
              <div key={i} className={cls} onClick={() => handleFlip(i)}>
                {(state === 'hidden' || state === 'flipping') && (
                  <span className="rare-tile-letter">{letters[i]}</span>
                )}
                {state === 'points' && (
                  <div className="tile-content">
                    <span className="tile-points-text">+{t.value} points</span>
                    <img className="tile-img" src={`${BASE}assets/card-points-rare.png`} alt="rare points" onError={e => e.target.style.display = 'none'} />
                  </div>
                )}
                {state === 'omamori' && (
                  <div className="tile-content">
                    <span className="tile-points-text">+{OMAMORI_POINTS} points</span>
                    <img className="tile-img" src={`${BASE}assets/card-omamori.png`} alt="omamori" onError={e => e.target.style.display = 'none'} />
                  </div>
                )}
                {state === 'swap' && (
                  <div className="tile-content">
                    <span className="tile-points-text" style={{ fontWeight: 900 }}>Swap!</span>
                    <img className="tile-img" src={`${BASE}assets/card-swap.png`} alt="swap" onError={e => e.target.style.display = 'none'} />
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="rare-panel">
          {panel === 'waiting' && (
            <div className="rare-panel-title" style={{ color: 'var(--text-muted)' }}>
              Flip a card to reveal your reward
            </div>
          )}

          {panel === 'points' && tile && (
            <>
              <div className="rare-panel-title">You got {tile.value} points!</div>
              <div className="rare-panel-body">
                <div className="rare-panel-value">+{tile.value}</div>
              </div>
              <button className="launch-btn launch-btn-confirm" onClick={() => handleConfirmPoints(tile.value)}>
                End Turn
              </button>
            </>
          )}

          {panel === 'omamori' && (
            <>
              <div className="rare-panel-title">
                You got an omamori + {OMAMORI_POINTS} points!
              </div>
              <div className="rare-panel-body">
                <img className="rare-panel-img" src={`${BASE}assets/card-omamori.png`} alt="omamori" onError={e => e.target.style.display = 'none'} />
                <div className="rare-panel-omamori-count">
                  +{OMAMORI_POINTS} points and you now have an omamori!
                </div>
              </div>
              <button className="launch-btn launch-btn-confirm" onClick={handleConfirmOmamori}>
                Confirm
              </button>
            </>
          )}

          {panel === 'swap' && (
            <>
              <div className="rare-panel-title">Choose a team to swap with...</div>
              <div className="rare-panel-body">
                <div className="swap-team-list">
                  {game.teams.map((t, i) => (
                    <div
                      key={i}
                      className={`swap-team-row ${i === currentIdx ? 'current-team' : ''} ${swapTarget === i ? 'selected-swap' : ''}`}
                      onClick={() => { if (i !== currentIdx) setSwapTarget(i) }}
                    >
                      <span className="swap-team-name">{t.name}</span>
                      <span className="swap-team-score">{t.score}</span>
                    </div>
                  ))}
                </div>
              </div>
              <button
                className="launch-btn launch-btn-confirm"
                disabled={swapTarget === null}
                onClick={handleConfirmSwap}
              >
                Confirm
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default RareScreen