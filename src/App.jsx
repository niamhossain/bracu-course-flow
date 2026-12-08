import { useState } from 'react'
import './App.css'
import Cse from './components/Cse'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import FallingDots from './components/FallingDots'
import GradeSheetModal from './components/GradeSheetModal'

const FX_STORAGE_KEY = 'brac_courseflow_bg_fx'
const PROGRAM_STORAGE_KEY = 'brac_courseflow_program'

const ALL_PROGRESS_KEYS = [
  'brac_courseflow_cse_v1',
  'brac_courseflow_cse_gened_v1',
  'brac_courseflow_cse_elective_v1',
  'brac_courseflow_cse_current_v1',
  'brac_courseflow_cs_v1',
  'brac_courseflow_cs_gened_v1',
  'brac_courseflow_cs_elective_v1',
  'brac_courseflow_cs_current_v1',
]

// Remedial courses that students skip when placed out of them. If the grade sheet
// shows the course that depends on them as passed, the remedial course is
// auto-filled so the HP chain stays unlocked (otherwise Cse.jsx prunes the dependents).
const AUTOFILL_PREREQS = [
  { course: 'MAT110', prereq: 'MAT092' },
  { course: 'ENG101', prereq: 'ENG091' },
]

function withAutofilledPrereqs(completed = {}) {
  const next = { ...completed }
  AUTOFILL_PREREQS.forEach(({ course, prereq }) => {
    const grade = next[course]
    if (grade && grade !== 'F' && !next[prereq]) {
      next[prereq] = 'A' // 0-credit course: no CGPA impact
    }
  })
  return next
}

function App() {
  const [program, setProgram] = useState(() => {
    try {
      const saved = localStorage.getItem(PROGRAM_STORAGE_KEY)
      return saved === 'CS' ? 'CS' : 'CSE'
    } catch {
      return 'CSE'
    }
  })

  const [resetKey, setResetKey] = useState(0)
  const [importModalOpen, setImportModalOpen] = useState(false)

  const [effectsOn, setEffectsOn] = useState(() => {
    try {
      const saved = localStorage.getItem(FX_STORAGE_KEY)
      if (saved) return saved === 'on'
    } catch {
      // Ignore storage errors
    }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const handleProgramChange = (nextProgram) => {
    setProgram(nextProgram)
    try {
      localStorage.setItem(PROGRAM_STORAGE_KEY, nextProgram)
    } catch {
      // Ignore storage errors
    }
  }

  const handleResetAll = () => {
    try {
      ALL_PROGRESS_KEYS.forEach((k) => localStorage.removeItem(k))
    } catch {
      // Ignore storage errors
    }
    setResetKey((prev) => prev + 1)
  }

  const handleImportGradeSheet = (parsed) => {
    const isCS = parsed.program === 'CS'
    const storageKey = isCS ? 'brac_courseflow_cs_v1' : 'brac_courseflow_cse_v1'
    const genEdKey = isCS ? 'brac_courseflow_cs_gened_v1' : 'brac_courseflow_cse_gened_v1'
    const electiveKey = isCS ? 'brac_courseflow_cs_elective_v1' : 'brac_courseflow_cse_elective_v1'

    try {
      localStorage.setItem(storageKey, JSON.stringify(withAutofilledPrereqs(parsed.completed)))
      localStorage.setItem(genEdKey, JSON.stringify(parsed.genEdSelections))
      localStorage.setItem(electiveKey, JSON.stringify(parsed.electiveSelections))
      localStorage.setItem(PROGRAM_STORAGE_KEY, parsed.program)
    } catch {
      // Ignore storage errors
    }

    setProgram(parsed.program)
    setResetKey((prev) => prev + 1)
  }

  const toggleEffects = () => {
    setEffectsOn((prev) => {
      const next = !prev
      try {
        localStorage.setItem(FX_STORAGE_KEY, next ? 'on' : 'off')
      } catch {
        // Ignore storage errors
      }
      return next
    })
  }

  return (
    <>
      {effectsOn && <FallingDots />}
      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar
          program={program}
          onProgramChange={handleProgramChange}
          onOpenImport={() => setImportModalOpen(true)}
          onResetAll={handleResetAll}
          effectsOn={effectsOn}
          onToggleEffects={toggleEffects}
        />
        <main className="flex-1">
          <Cse key={`${program}-${resetKey}`} program={program} />
        </main>
        <Footer />
      </div>

      <GradeSheetModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onApply={handleImportGradeSheet}
      />
    </>
  )
}

export default App