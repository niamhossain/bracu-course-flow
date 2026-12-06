export const GRADE_POINTS = {
    'A+': 4.0,
    'A': 4.0,
    'A-': 3.7,
    'B+': 3.3,
    'B': 3.0,
    'B-': 2.7,
    'C+': 2.3,
    'C': 2.0,
    'C-': 1.7,
    'D+': 1.3,
    'D': 1.0,
    'D-': 0.7,
    'F': 0.0,
};

export const GENED_SLOTS = ['GENED-1', 'GENED-2', 'GENED-3', 'GENED-4', 'GENED-5'];

// 3 mandatory stream picks (1 each from Streams 3, 4, 5) + 2 free GenEd electives = 5 total slots
export const GENED_STREAMS = {
    stream2: {
        id: 'stream2',
        label: 'Stream 2: Math & Natural Sciences (Optional)',
        minRequired: 0,
        maxAllowed: 2,
        courses: ['CHE101', 'BIO101', 'ENV103', 'GSC110'],
    },
    stream3: {
        id: 'stream3',
        label: 'Stream 3: Arts & Humanities',
        minRequired: 1,
        maxAllowed: 3,
        courses: [
            'HUM101', 'HUM102', 'HST102', 'HST103', 'HST104', 'HUM207',
            'ENG110', 'ENG113', 'ENG114', 'ENG115', 'ENG333',
            'HUM104', 'HUM110', 'HUM201', 'HUM210', 'HUM301',
        ],
    },
    stream4: {
        id: 'stream4',
        label: 'Stream 4: Social Sciences',
        minRequired: 1,
        maxAllowed: 3,
        courses: [
            'PSY101', 'SOC101', 'ANT101', 'POL101', 'BUS201', 'BU201',
            'ECO101', 'ECO102', 'ECO105', 'BUS102', 'POL102', 'POL103',
            'POL201', 'POL202', 'POL203', 'POL210', 'PSY102', 'DEV104',
            'DEV201', 'SOC201/ANT202', 'ANT342', 'ANT351', 'BUS333', 'BUS335',
        ],
    },
    stream5: {
        id: 'stream5',
        label: 'Stream 5: Communities, Seeking Transformation',
        minRequired: 1,
        maxAllowed: 3,
        courses: [
            'CST201', 'CST204', 'CST301', 'CST302', 'CST303', 'CST304',
            'CST305', 'CST306', 'CST307', 'CST308', 'CST309', 'CST310',
            'CST314', 'CST333', 'BUS334',
        ],
    },
};

export const SEMESTERS = [
    {
        id: 1,
        label: 'Semester 1',
        courses: [
            { code: 'CSE110', title: 'Programming Language I', credits: 3, category: 'program-core', hp: [], sp: [] },
            { code: 'MAT092', title: 'Remedial Mathematics', credits: 0, category: 'gened-noncredit', hp: [], sp: [] },
            { code: 'ENG091', title: 'Foundation Course in English', credits: 0, category: 'gened-noncredit', hp: [], sp: [] },
        ],
    },
    {
        id: 2,
        label: 'Semester 2',
        courses: [
            { code: 'CSE111', title: 'Programming Language II', credits: 3, category: 'program-core', hp: ['CSE110'], sp: [] },
            { code: 'CSE230', title: 'Discrete Mathematics', credits: 3, category: 'program-core', hp: [], sp: [] },
            { code: 'ENG101', title: 'English Fundamentals', credits: 3, category: 'gened', hp: ['ENG091'], sp: [] },
            { code: 'PHY111', title: 'Principles of Physics I', credits: 3, category: 'gened', hp: [], sp: [] },
        ],
    },
    {
        id: 3,
        label: 'Semester 3 (RS)',
        courses: [
            { code: 'BNG103', title: 'Bangla Language and Literature', credits: 3, category: 'gened', hp: [], sp: [] },
            { code: 'DEV/EMB101', title: 'Bangladesh Studies / Emergence of Bangladesh', credits: 3, category: 'gened', hp: [], sp: [] },
            { code: 'ENG102', title: 'English Composition I', credits: 3, category: 'gened', hp: ['ENG101'], sp: [] },
            { code: 'HUM103', title: 'Ethics and Culture', credits: 3, category: 'gened', hp: [], sp: [] },
        ],
    },
    {
        id: 4,
        label: 'Semester 4',
        courses: [
            { code: 'CSE220', title: 'Data Structures', credits: 3, category: 'program-core', hp: ['CSE111', 'CSE230'], sp: [] },
            { code: 'STA201', title: 'Elements of Statistics and Probability', credits: 3, category: 'gened', hp: [], sp: [] },
            { code: 'PHY112', title: 'Principles of Physics II', credits: 3, category: 'school-core', hp: ['PHY111'], sp: [] },
            { code: 'GENED-1', title: 'GenEd Course', credits: 3, category: 'gened', hp: [], sp: [], isGenEdSlot: true },
        ],
    },
    {
        id: 5,
        label: 'Semester 5',
        courses: [
            { code: 'CSE221', title: 'Algorithms', credits: 3, category: 'program-core', hp: ['CSE220'], sp: [] },
            { code: 'MAT110', title: 'Mathematics I (Differential Calculus)', credits: 3, category: 'gened', hp: ['MAT092'], sp: [] },
            { code: 'CSE250', title: 'Circuits and Electronics', credits: 3, category: 'program-core', hp: [], sp: ['PHY112'] },
            { code: 'GENED-2', title: 'GenEd Course', credits: 3, category: 'gened', hp: [], sp: [], isGenEdSlot: true },
        ],
    },
    {
        id: 6,
        label: 'Semester 6',
        courses: [
            { code: 'CSE321', title: 'Operating Systems', credits: 3, category: 'program-core', hp: ['CSE221'], sp: [] },
            { code: 'MAT120', title: 'Mathematics II (Integral Calculus & Diff. Eq.)', credits: 3, category: 'school-core', hp: ['MAT110'], sp: [] },
            { code: 'CSE251', title: 'Electronic Devices and Circuits', credits: 3, category: 'program-core', hp: ['CSE250'], sp: [] },
            { code: 'GENED-3', title: 'GenEd Course', credits: 3, category: 'gened', hp: [], sp: [], isGenEdSlot: true },
        ],
    },
    {
        id: 7,
        label: 'Semester 7',
        courses: [
            { code: 'CSE370', title: 'Database Systems', credits: 3, category: 'program-core', hp: ['CSE221'], sp: [] },
            { code: 'MAT216', title: 'Linear Algebra and Fourier Analysis', credits: 3, category: 'school-core', hp: ['MAT120'], sp: [] },
            { code: 'CSE260', title: 'Digital Logic Design', credits: 3, category: 'program-core', hp: [], sp: [] },
            { code: 'GENED-4', title: 'GenEd Course', credits: 3, category: 'gened', hp: [], sp: [], isGenEdSlot: true },
        ],
    },
    {
        id: 8,
        label: 'Semester 8',
        courses: [
            { code: 'CSE422', title: 'Artificial Intelligence', credits: 3, category: 'program-core', hp: ['CSE221'], sp: [] },
            { code: 'MAT215', title: 'Complex Variables and Laplace Transforms', credits: 3, category: 'school-core', hp: ['MAT216'], sp: [] },
            { code: 'CSE340', title: 'Computer Architecture', credits: 3, category: 'program-core', hp: [], sp: ['CSE260'] },
            { code: 'CSE350', title: 'Digital Electronics and Pulse Techniques', credits: 3, category: 'program-core', hp: ['CSE251'], sp: [] },
        ],
    },
    {
        id: 9,
        label: 'Semester 9',
        courses: [
            { code: 'CSE331', title: 'Automata and Computability', credits: 3, category: 'program-core', hp: ['CSE221'], sp: [] },
            { code: 'CSE330', title: 'Numerical Methods', credits: 3, category: 'program-core', hp: ['MAT216'], sp: [] },
            { code: 'CSE341', title: 'Microprocessors', credits: 3, category: 'program-core', hp: [], sp: ['CSE321', 'CSE340'] },
            { code: 'CSE320', title: 'Data Communications', credits: 3, category: 'program-core', hp: [], sp: [] },
            { code: 'PRE-THESIS-1', title: 'Pre-Thesis I (Not a course)', credits: 0, category: 'thesis', hp: [], sp: [], isMilestone: true },
        ],
    },
    {
        id: 10,
        label: 'Semester 10',
        courses: [
            { code: 'CSE420', title: 'Compiler Design', credits: 3, category: 'program-core', hp: ['CSE321', 'CSE331', 'CSE340'], sp: [] },
            { code: 'CSE423', title: 'Computer Graphics', credits: 3, category: 'program-core', hp: ['MAT216'], sp: [] },
            { code: 'CSE360', title: 'Computer Interfacing', credits: 3, category: 'program-core', hp: ['CSE341'], sp: [] },
            { code: 'CSE421', title: 'Computer Networks', credits: 3, category: 'program-core', hp: [], sp: ['CSE320'] },
            { code: 'PRE-THESIS-2', title: 'Pre-Thesis II (Not a course)', credits: 0, category: 'thesis', hp: ['PRE-THESIS-1'], sp: [], isMilestone: true },
        ],
    },
    {
        id: 11,
        label: 'Semester 11',
        courses: [
            { code: 'CSE470', title: 'Software Engineering', credits: 3, category: 'program-core', hp: ['CSE370'], sp: [] },
            { code: 'CSE471', title: 'System Analysis and Design', credits: 3, category: 'program-core', hp: ['CSE370'], sp: [] },
            { code: 'CSE460', title: 'VLSI Design', credits: 3, category: 'program-core', hp: ['CSE260'], sp: [] },
            { code: 'CSE400', title: 'Final Thesis', credits: 4, category: 'thesis', hp: ['PRE-THESIS-2'], sp: [] },
        ],
    },
    {
        id: 12,
        label: 'Semester 12',
        courses: [
            { code: 'ELECTIVE-1', title: 'Elective I: CSE ___', credits: 3, category: 'elective', hp: [], sp: [] },
            { code: 'ELECTIVE-2', title: 'Elective II: CSE ___', credits: 3, category: 'elective', hp: [], sp: [] },
            { code: 'CSE461', title: 'Introduction to Robotics', credits: 3, category: 'program-core', hp: ['CSE260'], sp: [] },
            { code: 'GENED-5', title: 'GenEd Course', credits: 3, category: 'gened', hp: [], sp: [], isGenEdSlot: true },
            { code: 'CSE400-DEF', title: '(IF DEFERRED) Final Thesis CSE400', credits: 0, category: 'thesis', hp: ['CSE400'], sp: [], isMilestone: true },
        ],
    },
];

export const CATEGORY_STYLES = {
    'gened': {
        label: 'GenEd',
        card: 'bg-amber-50 border-amber-200 text-amber-950 dark:bg-amber-400/[0.07] dark:border-amber-400/25 dark:text-amber-50',
        bar: 'bg-amber-400',
        dot: 'bg-amber-300 border-amber-500',
    },
    'gened-noncredit': {
        label: 'GenEd (Non-credit)',
        card: 'bg-amber-50/60 border-dashed border-amber-300 text-amber-950 dark:bg-amber-400/[0.04] dark:border-amber-400/30 dark:text-amber-50',
        bar: 'bg-amber-300',
        dot: 'bg-amber-200 border-dashed border-amber-600',
    },
    'school-core': {
        label: 'School Core',
        card: 'bg-sky-50 border-sky-200 text-sky-950 dark:bg-sky-400/[0.07] dark:border-sky-400/25 dark:text-sky-50',
        bar: 'bg-sky-400',
        dot: 'bg-sky-300 border-sky-500',
    },
    'program-core': {
        label: 'Program Core',
        card: 'bg-base-100 border-base-300 text-base-content',
        bar: 'bg-base-content/40',
        dot: 'bg-base-100 border-base-content/50',
    },
    'elective': {
        label: 'Program Elective',
        card: 'bg-purple-50 border-purple-200 text-purple-950 dark:bg-purple-400/[0.07] dark:border-purple-400/25 dark:text-purple-50',
        bar: 'bg-purple-400',
        dot: 'bg-purple-300 border-purple-500',
    },
    'thesis': {
        label: 'Thesis / Project / Internship',
        card: 'bg-rose-50 border-rose-200 text-rose-950 dark:bg-rose-400/[0.07] dark:border-rose-400/25 dark:text-rose-50',
        bar: 'bg-rose-400',
        dot: 'bg-rose-300 border-rose-500',
    },
};