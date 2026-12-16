export const COURSE_META = {
    CSE110: { difficulty: 2, hasLab: true },
    CSE111: { difficulty: 2, hasLab: true },
    CSE230: { difficulty: 3, hasLab: false },
    MAT092: { difficulty: 1, hasLab: false },
    ENG091: { difficulty: 1, hasLab: false },
    ENG101: { difficulty: 2, hasLab: false },
    ENG102: { difficulty: 2, hasLab: false },
    PHY111: { difficulty: 3, hasLab: true },
    PHY112: { difficulty: 4, hasLab: true },
    BNG103: { difficulty: 1, hasLab: false },
    'DEV/EMB101': { difficulty: 2, hasLab: false },
    HUM103: { difficulty: 1, hasLab: false },
    STA201: { difficulty: 3, hasLab: false },

    MAT110: { difficulty: 3, hasLab: false },
    MAT120: { difficulty: 4, hasLab: false },
    MAT216: { difficulty: 4, hasLab: false },
    MAT215: { difficulty: 4, hasLab: false },

    CSE220: { difficulty: 4, hasLab: true },
    CSE221: { difficulty: 5, hasLab: true },
    CSE250: { difficulty: 4, hasLab: true },
    CSE251: { difficulty: 4, hasLab: true },
    CSE260: { difficulty: 1, hasLab: true },
    CSE320: { difficulty: 3, hasLab: false },
    CSE321: { difficulty: 5, hasLab: true },
    CSE330: { difficulty: 3, hasLab: true },
    CSE331: { difficulty: 5, hasLab: false },
    CSE340: { difficulty: 4, hasLab: true },
    CSE341: { difficulty: 4, hasLab: true },
    CSE350: { difficulty: 4, hasLab: true },
    CSE360: { difficulty: 3, hasLab: true },
    CSE370: { difficulty: 2, hasLab: true },
    CSE420: { difficulty: 5, hasLab: true },
    CSE421: { difficulty: 4, hasLab: true },
    CSE422: { difficulty: 3, hasLab: true },
    CSE423: { difficulty: 3, hasLab: true },
    CSE460: { difficulty: 3, hasLab: true },
    CSE461: { difficulty: 2, hasLab: true },
    CSE470: { difficulty: 3, hasLab: true },
    CSE471: { difficulty: 3, hasLab: true },
    CSE400: { difficulty: 3, hasLab: false },

    CSE391: { difficulty: 3, hasLab: true },
    CSE402: { difficulty: 3, hasLab: false },
    CSE424: { difficulty: 3, hasLab: false },
    CSE425: { difficulty: 3, hasLab: false },
    CSE426: { difficulty: 4, hasLab: false },
    CSE427: { difficulty: 3, hasLab: false },
    CSE428: { difficulty: 3, hasLab: false },
    CSE430: { difficulty: 3, hasLab: false },
    CSE437: { difficulty: 3, hasLab: false },
    CSE440: { difficulty: 3, hasLab: false },
    CSE443: { difficulty: 3, hasLab: false },
    CSE446: { difficulty: 3, hasLab: false },
    CSE447: { difficulty: 3, hasLab: false },
    CSE449: { difficulty: 3, hasLab: false },
    CSE463: { difficulty: 3, hasLab: false },
    CSE472: { difficulty: 3, hasLab: false },
    CSE481: { difficulty: 3, hasLab: false },
    CSE489: { difficulty: 3, hasLab: true },
    CSE490A: { difficulty: 3, hasLab: false },
    CSE490B: { difficulty: 3, hasLab: false },
    CSE490D: { difficulty: 3, hasLab: false },
};

export function getCourseMeta(course, pickedCode = '') {
    const lookupCode = (pickedCode || course?.code || '').toUpperCase();
    if (COURSE_META[lookupCode]) {
        return COURSE_META[lookupCode];
    }
    if (course?.isGenEdSlot || course?.category === 'gened') {
        return { difficulty: 2, hasLab: false };
    }
    if (course?.isElectiveSlot || course?.category === 'elective') {
        return { difficulty: 3, hasLab: false };
    }
    return { difficulty: 3, hasLab: false };
}

export function getDifficultyLabel(level) {
    if (level <= 2) return { text: 'Easy / High Scoring', tone: 'badge-success' };
    if (level === 3) return { text: 'Moderate', tone: 'badge-info' };
    if (level === 4) return { text: 'Hard', tone: 'badge-warning' };
    return { text: 'Very Hard', tone: 'badge-error' };
}