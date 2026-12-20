import { useState, useEffect } from 'react'
import { sound } from '../lib/sound'
import './QuestionScreen.css'

function formatText(text) {
  if (!text) return null
  return text.split('\n').map((line, i, arr) => (
    <span key={i}>{line}{i < arr.length - 1 && <br />}</span>
  ))
}

// Skit lines: the new open-ended `lines` list, or the old fixed ABAB columns
function getSkitLines(q) {
  if (Array.isArray(q.lines) && q.lines.length > 0) {
    return q.lines.filter(l => l && String(l.text ?? '').trim() !== '')
  }
  return [
    { speaker: 'A', text: q.question },
    { speaker: 'B', text: q.scaffold },
    { speaker: 'A', text: q.question2 },
    { speaker: 'B', text: q.scaffold2 },
  ].filter(l => l.text && l.text.trim() !== '')
}

// Lines that still have a blank for the students to fill in look a little lighter
const hasBlank = (text) => /\.\.\.|…|_{2,}/.test(text || '')

function QuestionScreen({ game, updateGame, goTo }) {
  const [scaffoldRevealed, setScaffoldRevealed] = useState(false)
  const q = game.currentQuestion

  useEffect(() => {
    setScaffoldRevealed(false)
  }, [q?.id])

  if (!q) {
    goTo('scoreboard')
    return null
  }

  const team = game.teams[game.activeTeamIndex]
  const mode = q.pair === 'SS' ? 'Ask 1 friend' : 'Please answer'

  const handleNewQuestion = () => {
    const queue = [...game.sharedQueue]
    let newQ = null
    if (queue.length > 0) {
      newQ = queue.shift()
      updateGame({ sharedQueue: queue, currentQuestion: newQ })
    } else {
      const teamQueues = game.teamQueues.map(tq => [...tq])
      const i = game.activeTeamIndex
      if (!teamQueues[i] || teamQueues[i].length === 0) return
      newQ = teamQueues[i].shift()
      updateGame({ teamQueues, currentQuestion: newQ })
    }
    setScaffoldRevealed(false)
  }

  const handlePlayCardGame = () => {
  if (team.omamori >= 1) {
    goTo('cardgame')
    return
  }
  if (Math.random() < 0.30) {
    goTo('rare')
  } else {
    goTo('cardgame')
  }
}

  // Parse helper images
  const helperImages = (() => {
    if (!q.helper_images) return []
    try {
      return JSON.parse(q.helper_images).filter(img => img !== null)
    } catch { return [] }
  })()

  const hasAnswer = !!q.answer
  const isSkit = q.type === 'S'
  const skitLines = isSkit ? getSkitLines(q) : []

  // Grid layout for helper images
  const getGridCols = (count) => {
    if (count <= 3) return 1
    return 2
  }

  return (
    <div className="question-screen">
      <div className="question-topbar">
        <span className="question-team-label">
          {team.name} – {mode}
        </span>
      </div>

      <div className="question-body">
        {/* Left column */}
        <div className="question-left">
          {!isSkit && (
            <div className="question-card">
              <div className="question-qa">
                <div className="question-q">
                  <span className="qa-letter q-letter">Q</span>
                  <span className="qa-text">{formatText(q.question)}</span>
                </div>
                <div className="question-a">
                  <span className="qa-letter a-letter">A</span>
                  <span
                    className={`qa-text qa-scaffold ${hasAnswer && !scaffoldRevealed ? 'tappable' : ''}`}
                    style={scaffoldRevealed ? { color: 'var(--success)', cursor: 'default' } : {}}
                    onClick={() => {
                      if (hasAnswer && !scaffoldRevealed) {
                        sound.play('tilePop')
                        setScaffoldRevealed(true)
                      }
                    }}
                  >
                    {scaffoldRevealed ? formatText(q.answer) : formatText(q.scaffold)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {isSkit && (
            <div className="question-skit-wrap">
              <div className="question-skit">
                {(() => {
                  const order = []
                  return skitLines.map((line, i) => {
                    const speaker = String(line.speaker ?? '').trim().toUpperCase() || '?'
                    if (!order.includes(speaker)) order.push(speaker)
                    const color = order.indexOf(speaker) % 4
                    return (
                      <div key={i} className={`skit-line ${hasBlank(line.text) ? 'skit-has-blanks' : ''}`}>
                        <span className={`skit-speaker skit-speaker-${color}`}>{speaker}</span>
                        <span className="skit-text">{formatText(line.text)}</span>
                      </div>
                    )
                  })
                })()}
              </div>
            </div>
          )}

          <div className="question-actions">
            <button className="launch-btn launch-btn-alt" data-sound="nextCard" onClick={handleNewQuestion}>
              New Question
            </button>
            <button className="launch-btn launch-btn-confirm" onClick={handlePlayCardGame}>
              Play Card Game
            </button>
          </div>
        </div>

        {/* Right column */}
<div className="question-right">
  <div className={`question-image-wrap ${helperImages.length > 1 ? 'has-grid' : ''}`}>
    {helperImages.length === 1 ? (
      <img src={helperImages[0].image_url} alt={helperImages[0].label || ''} />
    ) : helperImages.length > 1 ? (
      <div
        className="question-bubbles"
        style={{
          gridTemplateColumns: `repeat(${getGridCols(helperImages.length)}, 1fr)`
        }}
      >
        {helperImages.map((img, i) => (
          <div key={i} className="bubble-item">
            <img src={img.image_url} alt={img.label || ''} />
          </div>
        ))}
      </div>
    ) : null}
  </div>
</div>
      </div>
    </div>
  )
}

export default QuestionScreen