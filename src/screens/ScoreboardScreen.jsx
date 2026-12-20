import { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { fetchQuestions } from '../lib/api'
import { CaretLeft, Clock, ArrowsOut, ArrowsIn, Star } from '@phosphor-icons/react'
import SoundToggle from '../components/SoundToggle'
import { sound } from '../lib/sound'
import './ScoreboardScreen.css'

const BASE = import.meta.env.BASE_URL

function ScoreboardScreen({ game, updateGame, goTo }) {
  const scoreRefs = useRef([])
  const [showHistory, setShowHistory] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(!!document.fullscreenElement)

  useEffect(() => {
    const handler = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handler)
    return () => document.removeEventListener('fullscreenchange', handler)
  }, [])

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.()
    } else {
      document.exitFullscreen?.()
    }
  }

  const fitScore = (el) => {
    const zone = el?.parentElement
    if (!el || !zone) return
    const digits = String(Math.abs(parseInt(el.textContent) || 0)).length
    const maxWidth = (zone.clientWidth - 16) / (digits * 0.7)
    const maxHeight = zone.clientHeight * 0.8
    const size = Math.min(maxWidth, maxHeight)
    el.style.fontSize = Math.floor(size) + 'px'
  }

  useEffect(() => {
    setTimeout(() => {
      scoreRefs.current.forEach(el => el && fitScore(el))
    }, 50)
  }, [game.teams, game.activeTeamIndex])

  // Scores are already saved in game.teams by the time this screen shows. The two
  // effects below only animate the numbers, so leaving this screen early can never
  // lose points. Timers are tracked so they can be cleared when the screen closes.
  const animRef = useRef(null)
  const timersRef = useRef([])
  const later = (fn, ms) => {
    const id = setTimeout(fn, ms)
    timersRef.current.push(id)
    return id
  }

  useEffect(() => () => {
    clearInterval(animRef.current)
    timersRef.current.forEach(clearTimeout)
    timersRef.current = []
  }, [])

  useLayoutEffect(() => {
    if (!game.pendingScoreChange) return
    const { teamIndex, oldScore, newScore } = game.pendingScoreChange
    const el = scoreRefs.current[teamIndex]
    if (!el) return

    // Nothing is left to save, so mark the animation as taken right away.
    updateGame({ pendingScoreChange: null })

    const delta = newScore - oldScore
    const isPositive = delta >= 0
    const duration = 600
    const steps = 20
    const stepMs = duration / steps
    const stepVal = delta / steps

    // Show the old number before the first paint, then count up/down to the new one.
    el.textContent = oldScore
    fitScore(el)
    el.style.transition = 'color 0.2s ease'
    el.style.color = isPositive ? 'var(--success)' : 'var(--oni)'

    let current = oldScore
    let step = 0

    clearInterval(animRef.current)
    animRef.current = setInterval(() => {
      step++
      current += stepVal
      sound.tick({ freq: isPositive ? 800 + step * 40 : 1600 - step * 40, volume: 0.6 })
      el.textContent = Math.round(current)
      if (step >= steps) {
        clearInterval(animRef.current)
        sound.play(isPositive ? 'correct' : 'wrong')
        el.textContent = newScore
        fitScore(el)
        later(() => {
          el.style.transition = 'color 0.5s ease'
          el.style.color = ''
          later(() => { el.style.transition = '' }, 550)
        }, 200)
      }
    }, stepMs)
  }, [game.pendingScoreChange])

  useLayoutEffect(() => {
    if (!game.pendingSwap) return
    const { from, to, fromScore, toScore } = game.pendingSwap
    const fromEl = scoreRefs.current[from]
    const toEl = scoreRefs.current[to]
    if (!fromEl || !toEl) return

    // The swap is already saved in game.teams; this is only the show.
    updateGame({ pendingSwap: null })

    const els = [fromEl, toEl]
    const PULSE_COUNT = 3
    const PULSE_MS = 300

    if (!document.getElementById('swap-keyframes')) {
      const style = document.createElement('style')
      style.id = 'swap-keyframes'
      style.textContent = `
        @keyframes swapPulse {
          0%,100% { transform: scale(1); }
          50%      { transform: scale(1.18); }
        }
      `
      document.head.appendChild(style)
    }

    // Show the scores as they were before the swap
    fromEl.textContent = fromScore
    toEl.textContent = toScore
    els.forEach(el => {
      el.style.transition = `color ${PULSE_MS}ms ease`
      fitScore(el)
    })

    let pulse = 0

    const doPulse = () => {
      if (pulse >= PULSE_COUNT) {
        sound.play('cardFlip')
        els.forEach(el => {
          el.style.animation = 'swapPulse 0.35s cubic-bezier(0.34,1.56,0.64,1)'
        })

        fromEl.textContent = toScore
        toEl.textContent = fromScore
        els.forEach(el => fitScore(el))

        later(() => {
          els.forEach(el => {
            el.style.transition = 'color 0.6s ease'
            el.style.color = ''
            el.style.animation = ''
          })
          later(() => {
            els.forEach(el => { el.style.transition = '' })
          }, 650)
        }, 400)
        return
      }

      const toRed = pulse % 2 === 0
      sound.tick({ freq: toRed ? 700 : 1000 })
      els.forEach(el => {
        el.style.color = toRed ? 'var(--oni)' : 'var(--score)'
      })
      pulse++
      later(doPulse, PULSE_MS)
    }

    doPulse()
  }, [game.pendingSwap])

  const handleOpenQuestion = async (teamIndex) => {
    const sharedQueue = [...game.sharedQueue]
    if (sharedQueue.length > 0) {
      const q = sharedQueue.shift()
      updateGame({ sharedQueue, activeTeamIndex: teamIndex, currentQuestion: q })
      goTo('question')
      return
    }

    const teamQueues = game.teamQueues.map(tq => [...tq])
    if (!teamQueues[teamIndex] || teamQueues[teamIndex].length === 0) {
      const allQuestions = []
      for (const unitId of game.selectedUnits) {
        const questions = await fetchQuestions(unitId)
        allQuestions.push(...questions)
      }
      teamQueues[teamIndex] = allQuestions.sort(() => Math.random() - 0.5)
    }

    const q = teamQueues[teamIndex].shift()
    updateGame({ teamQueues, activeTeamIndex: teamIndex, currentQuestion: q })
    if (q) goTo('question')
  }

  const handleOverrideTurn = (teamIndex) => {
    updateGame({ activeTeamIndex: teamIndex })
  }

  const rounds = []
  let round = []
  game.turnHistory.forEach((entry, i) => {
    round.push(entry)
    if (round.length === game.teamCount || i === game.turnHistory.length - 1) {
      rounds.push([...round])
      round = []
    }
  })

  return (
    <div className={`scoreboard-screen ${game.bonus ? 'bonus-on' : ''}`}>
      <div className="scoreboard-topbar">
        <button className="nav-btn" data-sound="close" onClick={() => goTo('setup')}>
          <CaretLeft size={24} weight="fill" />
        </button>
        <div className="topbar-actions">
          <button
            className={`bonus-btn ${game.bonus ? 'on' : ''}`}
            data-sound="modalOpen"
            aria-pressed={!!game.bonus}
            onClick={() => updateGame(prev => ({ bonus: !prev.bonus }))}
          >
            <Star size={22} weight="fill" />
            Bonus
          </button>
          <button className="nav-btn" data-sound="modalOpen" onClick={() => setShowHistory(true)}>
            <Clock size={24} weight="fill" />
          </button>
          <SoundToggle />
          <button className="nav-btn" onClick={toggleFullscreen}>
            {isFullscreen ? <ArrowsIn size={24} weight="fill" /> : <ArrowsOut size={24} weight="fill" />}
          </button>
        </div>
      </div>

      <div className="scoreboard-columns" data-teams={game.teamCount}>
        {game.teams.map((team, i) => (
          <div
            key={i}
            className={`team-column ${i === game.activeTeamIndex ? 'active' : ''}`}
          >
            <div
              className="team-column-name"
              onClick={() => handleOverrideTurn(i)}
            >
              {team.name}
            </div>

            <div className="team-score-zone">
              <div
                className="team-column-score"
                ref={el => scoreRefs.current[i] = el}
              >
                {team.score}
              </div>
            </div>

            <div className="omamori-display">
              <div className="omamori-slots">
                <div className={`omamori-slot ${team.omamori >= 1 ? '' : 'empty'}`}>
                  <img src={`${BASE}assets/card-omamori.png`} alt="omamori" />
                </div>
              </div>
            </div>

            <button
              className={`launch-btn launch-btn-confirm question-trigger-btn ${i === game.activeTeamIndex ? '' : 'inactive'}`}
              onClick={() => handleOpenQuestion(i)}
            >
              Question
            </button>
          </div>
        ))}
      </div>

      {showHistory && (
        <div className="history-overlay" onClick={() => setShowHistory(false)}>
          <div className="history-modal" onClick={e => e.stopPropagation()}>
            <div className="history-title">Turn History</div>
            <div className="history-content">
              {rounds.length === 0 ? (
                <div>No turns completed yet.</div>
              ) : (
                rounds.map((r, i) => (
                  <div key={i}>
                    <strong>Round {i + 1}:</strong>{' '}
                    {r.map((e, j) => (
                      <span key={j}>
                        {j > 0 ? ', ' : ''}
                        {e.name} – <strong>{e.result}</strong>
                      </span>
                    ))}
                  </div>
                ))
              )}
            </div>
            <button className="end-btn end-btn-secondary" onClick={() => setShowHistory(false)}>
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default ScoreboardScreen