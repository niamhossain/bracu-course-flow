import { useState } from 'react'
import './App.css'
import Cse from './components/Cse'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import FallingDots from './components/FallingDots'

const FX_STORAGE_KEY = 'brac_courseflow_bg_fx'

function App() {
  const [effectsOn, setEffectsOn] = useState(() => {
    try {
      const saved = localStorage.getItem(FX_STORAGE_KEY)
      if (saved) return saved === 'on'
    } catch {
      // Ignore storage errors
    }
    // No saved choice: stay off for people who asked their system for less motion
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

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
        <Navbar effectsOn={effectsOn} onToggleEffects={toggleEffects}></Navbar>
        <main className="flex-1">
          <Cse></Cse>
        </main>
        <Footer></Footer>
      </div>
    </>
  )
}

export default App