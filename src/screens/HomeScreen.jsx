import SoundToggle from '../components/SoundToggle'
import FullscreenToggle from '../components/FullscreenToggle'
import './HomeScreen.css'

const BASE = import.meta.env.BASE_URL

const GRADES = [
  { id: 'grade3', label: 'Grade 3', num: 3, className: 'grade-3' },
  { id: 'grade4', label: 'Grade 4', num: 4, className: 'grade-4' },
  { id: 'grade5', label: 'Grade 5', num: 5, className: 'grade-5' },
  { id: 'grade6', label: 'Grade 6', num: 6, className: 'grade-6' },
]

function HomeScreen({ game, updateGame, goTo }) {
  const handleGradeSelect = (grade) => {
    updateGame({ grade: grade.id, selectedUnits: [] })
    goTo('setup')
  }

  return (
    <div className="home-screen">
      <div className="home-topbar">
        <div className="brand">
          {/* add <img className="brand-logo" src={...} alt="" /> here once the new Momotaro art is in */}
          <span className="brand-name">momotaro</span>
        </div>
        <div className="topbar-actions">
          <SoundToggle />
          <FullscreenToggle />
        </div>
      </div>

      <div className="home-body">
        <h1 className="home-title">
          <img
            className="home-title-img"
            src={`${BASE}assets/title-image.png`}
            alt="Momotaro and the Oni"
          />
        </h1>

        <div className="home-grade-grid">
          {GRADES.map(grade => (
            <button
              key={grade.id}
              className={`grade-btn ${grade.className}`}
              aria-label={grade.label}
              onClick={() => handleGradeSelect(grade)}
            >
              <span className="grade-btn-label">Grade</span>
              <span className="grade-btn-num">{grade.num}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export default HomeScreen