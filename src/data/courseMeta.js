// Calibrated to actual BRACU CSE/CS grade-drop & low-score risk (1 = High-Scoring / Grade Booster, 5 = High Grade-Drop / Low-Score Risk)
// and Weekly Lab Flags (hasLab: true for courses with mandatory weekly lab sessions)

export const COURSE_META = {
    // --- Year 1 / Foundation ---
    CSE110: { difficulty: 2, hasLab: true },          // Intro programming; generous lab/assignment weight
    CSE111: { difficulty: 3, hasLab: true },          // OOP jump catches some students off guard
    CSE230: { difficulty: 3, hasLab: false },         // Proof-style discrete math; moderate grade spread
    MAT092: { difficulty: 1, hasLab: false },
    ENG091: { difficulty: 1, hasLab: false },
    ENG101: { difficulty: 2, hasLab: false },
    ENG102: { difficulty: 2, hasLab: false },
    PHY111: { difficulty: 3, hasLab: true },          // Exam-heavy mechanics
    PHY112: { difficulty: 4, hasLab: true },          // Electromagnetism; notoriously strict grading & low averages
    BNG103: { difficulty: 1, hasLab: false },         // Reliable GPA booster
    'DEV/EMB101': { difficulty: 2, hasLab: false },   // Usually A/A- with steady effort
    HUM103: { difficulty: 1, hasLab: false },         // Reliable GPA booster
    STA201: { difficulty: 3, hasLab: false },         // Exam-only grading; careless calculation drops grades easily

    // --- Math & School Core (No lab buffer -> high grade-drop risk) ---
    MAT110: { difficulty: 3, hasLab: false },         // Calculus I; strict exam marking
    MAT120: { difficulty: 5, hasLab: false },         // Integration & ODEs; one of the highest C/D/retake rates at BRACU
    MAT216: { difficulty: 4, hasLab: false },         // Linear Algebra & Fourier; heavy exam weighting
    MAT215: { difficulty: 5, hasLab: false },         // Complex Variables & Laplace; major GPA dropper

    // --- Core CS / CSE ---
    CSE220: { difficulty: 4, hasLab: true },          // Data Structures; strict lab quizzes + tracing exams
    CSE221: { difficulty: 5, hasLab: true },          // Algorithms; tough mid/final + strict lab evaluations
    CSE250: { difficulty: 4, hasLab: true },          // Circuits; frequent grade drops for non-EEE-minded students
    CSE251: { difficulty: 4, hasLab: true },          // Electronic Devices; tough analog/diode/BJT exams
    CSE260: { difficulty: 3, hasLab: true },          // Digital Logic; structured Karnaugh/circuit problems, fairer scoring
    CSE320: { difficulty: 2, hasLab: false },         // Data Comm; mostly conceptual/formula-based, decent grades
    CSE321: { difficulty: 4, hasLab: true },          // OS; heavy xv6/C labs + tricky concurrency exams
    CSE330: { difficulty: 3, hasLab: true },          // Numerical Methods; Python/MATLAB labs help cushion exam marks
    CSE331: { difficulty: 5, hasLab: false },         // Automata; pure theory/proofs with no lab buffer -> low averages
    CSE340: { difficulty: 4, hasLab: true },          // Computer Architecture; dense datapath/pipelining exams
    CSE341: { difficulty: 3, hasLab: true },          // Microprocessors; assembly labs are manageable with practice
    CSE350: { difficulty: 4, hasLab: true },          // Digital Electronics; strict hardware/pulse exams
    CSE360: { difficulty: 3, hasLab: true },          // Computer Interfacing; project/lab-supported grading
    CSE370: { difficulty: 2, hasLab: true },          // Database; SQL + web project gives high overall scores
    CSE420: { difficulty: 5, hasLab: true },          // Compiler Design; heavy flex/bison labs + tough parsing exams
    CSE421: { difficulty: 3, hasLab: true },          // Computer Networks; packet tracer labs boost final grades
    CSE422: { difficulty: 3, hasLab: true },          // AI; conceptual + lab assignments keep grades solid despite topic name
    CSE423: { difficulty: 3, hasLab: true },          // Computer Graphics; OpenGL labs help offset exam difficulty
    CSE460: { difficulty: 3, hasLab: true },          // VLSI; structured Cadence/layout labs support grades
    CSE461: { difficulty: 2, hasLab: true },          // Robotics; hands-on project grading is usually generous
    CSE470: { difficulty: 2, hasLab: true },          // Software Engineering; team project heavy -> high A/A- rate
    CSE471: { difficulty: 2, hasLab: true },          // System Analysis & Design; documentation/project heavy -> high grades
    CSE400: { difficulty: 2, hasLab: false },         // Thesis; steady supervisor progress usually yields A/A-

    // --- CSE Electives (Calibrated by real grading generosity vs exam strictness) ---
    CSE391: { difficulty: 2, hasLab: true },          // Web programming; project-based, high grades
    CSE402: { difficulty: 4, hasLab: false },         // Optimization; math-heavy exam grading
    CSE424: { difficulty: 3, hasLab: false },         // Pattern Recognition
    CSE425: { difficulty: 3, hasLab: false },         // Neural Networks; assignment/project cushioned
    CSE426: { difficulty: 5, hasLab: false },         // Advanced Algorithms; tough theoretical grading
    CSE427: { difficulty: 3, hasLab: false },         // Machine Learning; conceptual + coding assignments balance exams
    CSE428: { difficulty: 3, hasLab: false },         // Image Processing
    CSE430: { difficulty: 4, hasLab: false },         // DSP; signal math heavy
    CSE437: { difficulty: 2, hasLab: false },         // Data Science; practical coding, good grade distribution
    CSE440: { difficulty: 3, hasLab: false },         // NLP II
    CSE443: { difficulty: 2, hasLab: false },         // Bioinformatics I
    CSE446: { difficulty: 2, hasLab: false },         // Blockchain; conceptual/project friendly
    CSE447: { difficulty: 4, hasLab: false },         // Cryptography; number-theory proof heavy
    CSE449: { difficulty: 3, hasLab: false },         // HPC
    CSE463: { difficulty: 3, hasLab: false },         // Computer Vision
    CSE472: { difficulty: 1, hasLab: false },         // HCI; UI/UX project based, very high scoring
    CSE481: { difficulty: 4, hasLab: false },         // Quantum Computing I; linear algebra/physics heavy
    CSE489: { difficulty: 2, hasLab: true },          // Android App Dev; app project carries the grade
    CSE490A: { difficulty: 1, hasLab: false },        // Gamification; high-scoring elective
    CSE490B: { difficulty: 2, hasLab: false },        // Cybersecurity; practical/conceptual, fair grading
    CSE490D: { difficulty: 2, hasLab: false },        // Football Data Analytics; project-driven, high grades
};

export function getCourseMeta(course, pickedCode = '') {
    const lookupCode = (pickedCode || course.code || '').toUpperCase();
    if (COURSE_META[lookupCode]) {
        return COURSE_META[lookupCode];
    }
    if (course.isGenEdSlot || course.category === 'gened') {
        return { difficulty: 2, hasLab: false };
    }
    if (course.isElectiveSlot || course.category === 'elective') {
        return { difficulty: 2, hasLab: false };
    }
    return { difficulty: 3, hasLab: false };
}

export function getDifficultyLabel(level) {
    if (level <= 2) return { text: 'High Scoring', tone: 'badge-success' };
    if (level === 3) return { text: 'Moderate', tone: 'badge-info' };
    if (level === 4) return { text: 'Grade Risk', tone: 'badge-warning' };
    return { text: 'High Drop Risk', tone: 'badge-error' };
}