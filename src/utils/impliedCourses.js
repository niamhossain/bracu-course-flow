const NON_PASSING_GRADES = new Set(['', 'F', 'W', 'I', 'FAIL', 'WITHDRAWN', 'INCOMPLETE']);

function isEntryPassed(entry) {
    if (!entry) return false;
    if (typeof entry === 'boolean') return entry;
    if (typeof entry === 'string') {
        const clean = entry.trim().toUpperCase();
        return clean.length > 0 && !NON_PASSING_GRADES.has(clean);
    }
    if (typeof entry === 'object') {
        if (entry.passed === true || entry.completed === true) return true;
        if (typeof entry.grade === 'string') return isEntryPassed(entry.grade);
    }
    return false;
}

function makeImpliedValue(existingEntry) {
    if (typeof existingEntry === 'object' && existingEntry !== null) {
        return {
            ...existingEntry,
            grade: existingEntry.grade || 'P',
            completed: true,
            passed: true,
        };
    }
    return 'P';
}

export function applyImpliedCompletedCourses(importedCompleted = {}) {
    const next = { ...importedCompleted };

    if (isEntryPassed(next.MAT110) && !isEntryPassed(next.MAT092)) {
        next.MAT092 = makeImpliedValue(next.MAT092);
    }

    if (isEntryPassed(next.MAT120) && !isEntryPassed(next.ENG091)) {
        next.ENG091 = makeImpliedValue(next.ENG091);
    }

    return next;
}