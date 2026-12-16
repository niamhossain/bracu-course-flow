import { useState } from 'react';
import './App.css';
import Cse from './components/Cse';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import FallingDots from './components/FallingDots';
import GradeSheetModal from './components/GradeSheetModal';
import { applyImpliedCompletedCourses } from './utils/impliedCourses';

const FX_STORAGE_KEY = 'brac_courseflow_bg_fx';
const PROGRAM_STORAGE_KEY = 'brac_courseflow_program';

const ALL_PROGRESS_KEYS = [
  'brac_courseflow_cse_v1',
  'brac_courseflow_cse_gened_v1',
  'brac_courseflow_cse_elective_v1',
  'brac_courseflow_cse_current_v1',
  'brac_courseflow_cs_v1',
  'brac_courseflow_cs_gened_v1',
  'brac_courseflow_cs_elective_v1',
  'brac_courseflow_cs_current_v1',
];

function App() {
  const [program, setProgram] = useState(() => {
    try {
      const saved = localStorage.getItem(PROGRAM_STORAGE_KEY);
      return saved === 'CS' ? 'CS' : 'CSE';
    } catch {
      return 'CSE';
    }
  });

  const [resetKey, setResetKey] = useState(0);
  const [importModalOpen, setImportModalOpen] = useState(false);

  const [effectsOn, setEffectsOn] = useState(() => {
    try {
      const saved = localStorage.getItem(FX_STORAGE_KEY);
      if (saved) return saved === 'on';
    } catch {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const handleProgramChange = (nextProgram) => {
    setProgram(nextProgram);
    try {
      localStorage.setItem(PROGRAM_STORAGE_KEY, nextProgram);
    } catch {
      return;
    }
  };

  const handleResetAll = () => {
    try {
      ALL_PROGRESS_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch {
      setResetKey((prev) => prev + 1);
      return;
    }
    setResetKey((prev) => prev + 1);
  };

  const handleImportGradeSheet = (parsed) => {
    const resolvedProgram = parsed?.program === 'CS' ? 'CS' : 'CSE';
    const isCS = resolvedProgram === 'CS';
    const storageKey = isCS ? 'brac_courseflow_cs_v1' : 'brac_courseflow_cse_v1';
    const genEdKey = isCS ? 'brac_courseflow_cs_gened_v1' : 'brac_courseflow_cse_gened_v1';
    const electiveKey = isCS ? 'brac_courseflow_cs_elective_v1' : 'brac_courseflow_cse_elective_v1';

    const resolvedCompleted = applyImpliedCompletedCourses(parsed?.completed || {});

    try {
      localStorage.setItem(storageKey, JSON.stringify(resolvedCompleted));
      localStorage.setItem(genEdKey, JSON.stringify(parsed?.genEdSelections || {}));
      localStorage.setItem(electiveKey, JSON.stringify(parsed?.electiveSelections || {}));
      localStorage.setItem(PROGRAM_STORAGE_KEY, resolvedProgram);
    } catch {
      setProgram(resolvedProgram);
      setResetKey((prev) => prev + 1);
      return;
    }

    setProgram(resolvedProgram);
    setResetKey((prev) => prev + 1);
  };

  const toggleEffects = () => {
    setEffectsOn((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(FX_STORAGE_KEY, next ? 'on' : 'off');
      } catch {
        return next;
      }
      return next;
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div
      className="min-h-screen relative"
      style={{ backgroundColor: 'var(--bg)', color: 'var(--text)' }}
    >
      {effectsOn && <FallingDots />}
      <div className="relative z-10 min-h-screen flex flex-col">
        <Navbar
          program={program}
          onProgramChange={handleProgramChange}
          onOpenImport={() => setImportModalOpen(true)}
          onPrint={handlePrint}
          onResetAll={handleResetAll}
          effectsOn={effectsOn}
          onToggleEffects={toggleEffects}
        />
        <main className="flex-1 w-full max-w-[960px] mx-auto px-4 sm:px-6 py-8">
          <Cse key={`${program}-${resetKey}`} program={program} />
        </main>
        <Footer />
      </div>

      <GradeSheetModal
        open={importModalOpen}
        onClose={() => setImportModalOpen(false)}
        onApply={handleImportGradeSheet}
      />
    </div>
  );
}

export default App;