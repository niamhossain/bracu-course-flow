import * as pdfjsLib from 'pdfjs-dist';
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { GENED_SLOTS, GENED_STREAMS, SEMESTERS as CSE_SEMESTERS } from '../data/cseData';
import { CS_CSE_ELECTIVES, CS_ELECTIVE_SLOTS, CS_SEMESTERS } from '../data/csData';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorker;

const VALID_GRADES = new Set([
    'A+', 'A', 'A-',
    'B+', 'B', 'B-',
    'C+', 'C', 'C-',
    'D+', 'D', 'D-',
    'F',
]);

// Map transcript variations to curriculum codes
const CODE_ALIASES = {
    EMB101: 'DEV/EMB101',
    DEV101: 'DEV/EMB101',
    SOC201: 'SOC201/ANT202',
    ANT202: 'SOC201/ANT202',
};

function normalizeCourseCode(raw) {
    const compact = raw.replace(/\s+/g, '').toUpperCase();
    return CODE_ALIASES[compact] || compact;
}

function normalizeGrade(raw) {
    // Strip retake / transfer tags like "(NT)", "(RP)", "(TR)"
    const cleaned = raw.replace(/\([^)]*\)/g, '').trim().toUpperCase();
    return VALID_GRADES.has(cleaned) ? cleaned : null;
}

async function extractLinesFromPdf(arrayBuffer) {
    const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
    const allLines = [];

    for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
        const page = await pdf.getPage(pageNum);
        const content = await page.getTextContent();

        // Group text items by rounded Y coordinate (within ~3px)
        const rows = [];
        for (const item of content.items) {
            const str = item.str?.trim();
            if (!str) continue;
            const x = item.transform[4];
            const y = item.transform[5];

            let row = rows.find((r) => Math.abs(r.y - y) <= 3);
            if (!row) {
                row = { y, items: [] };
                rows.push(row);
            }
            row.items.push({ x, str });
        }

        // Sort top-to-bottom on page, then left-to-right within each row
        rows.sort((a, b) => b.y - a.y);
        for (const row of rows) {
            row.items.sort((a, b) => a.x - b.x);
            allLines.push(row.items.map((i) => i.str).join(' '));
        }
    }

    return allLines;
}

export async function parseGradeSheetPdf(file) {
    const buffer = await file.arrayBuffer();
    const lines = await extractLinesFromPdf(buffer);
    const fullText = lines.join('\n');

    // 1. Detect Program (CSE vs CS) before stripping headers
    let detectedProgram = 'CSE';
    if (/BACHELOR OF SCIENCE IN COMPUTER\s+SCIENCE(?!\s+AND\s+ENGINEERING)/i.test(fullText)) {
        detectedProgram = 'CS';
    }

    // Extract reported CGPA from the last CUMULATIVE summary block
    const cgpaMatches = [...fullText.matchAll(/CUMULATIVE[\s\S]{0,140}?CGPA\s+([0-4]\.\d{2})/gi)];
    const reportedCgpa = cgpaMatches.length > 0 ? cgpaMatches[cgpaMatches.length - 1][1] : null;

    // Strip repeated page-break headers so semesters split across pages stay intact
    const cleanedText = fullText
        .replace(/Page \d+ of \d+[\s\S]*?Grade Points/gi, '')
        .replace(/Student ID[\s\S]*?UNDERGRADUATE PROGRAM/gi, '');

    // 2. Split document into semester sections (works for 1 to 6+ courses per semester)
    const courseEntries = new Map();
    const semesterBlocks = cleanedText.split(/(?=SEMESTER:\s*[A-Z]+\s+\d{4})/i);

    const codePattern = /\b([A-Z]{2,4}\s*\d{3}[A-Z]?)\b/g;
    const gradeTriplePattern = /\b(\d+\.\d{2})\s+([A-DF][+-]?(?:\s*\([A-Z]+\))?)\s+(\d+\.\d{2})\b/g;

    for (const block of semesterBlocks) {
        const headerMatch = block.match(/^SEMESTER:\s*([^\n]+)/i);
        if (!headerMatch) continue;
        const currentSemester = headerMatch[1].trim();

        // Stop before the SEMESTER / CUMULATIVE summary footer of this block
        const body = block.split(/\nSEMESTER\b/i)[0];

        const codes = [...body.matchAll(codePattern)].map((m) => ({
            raw: m[1],
            index: m.index,
        }));

        const triples = [...body.matchAll(gradeTriplePattern)]
            .map((m) => ({
                credits: parseFloat(m[1]),
                rawGrade: m[2].trim(),
                grade: normalizeGrade(m[2]),
                index: m.index,
            }))
            .filter((t) => Boolean(t.grade));

        if (codes.length === 0 || triples.length === 0) continue;

        if (codes.length === triples.length) {
            for (let i = 0; i < codes.length; i += 1) {
                const code = normalizeCourseCode(codes[i].raw);
                const t = triples[i];
                const isRetake = /\(RP\)/i.test(t.rawGrade);
                const prev = courseEntries.get(code);

                const sliceEnd =
                    t.index > codes[i].index
                        ? t.index
                        : codes[i + 1]?.index || body.length;
                const title = body
                    .slice(codes[i].index + codes[i].raw.length, sliceEnd)
                    .replace(/\s+/g, ' ')
                    .trim();

                courseEntries.set(code, {
                    code,
                    title: title || code,
                    credits: t.credits,
                    grade: t.grade,
                    rawGrade: t.rawGrade,
                    semester: currentSemester,
                    retaken: Boolean(prev || isRetake),
                });
            }
        } else {
            for (let i = 0; i < codes.length; i += 1) {
                const nextCodeIdx = codes[i + 1]?.index ?? body.length;
                const t = triples.find((tr) => tr.index > codes[i].index && tr.index < nextCodeIdx);
                if (!t) continue;

                const code = normalizeCourseCode(codes[i].raw);
                const isRetake = /\(RP\)/i.test(t.rawGrade);
                const prev = courseEntries.get(code);
                const title = body
                    .slice(codes[i].index + codes[i].raw.length, t.index)
                    .replace(/\s+/g, ' ')
                    .trim();

                courseEntries.set(code, {
                    code,
                    title: title || code,
                    credits: t.credits,
                    grade: t.grade,
                    rawGrade: t.rawGrade,
                    semester: currentSemester,
                    retaken: Boolean(prev || isRetake),
                });
            }
        }
    }

    if (courseEntries.size === 0) {
        throw new Error(
            'No courses could be found in this PDF. Please upload an official or unofficial BRACU Grade Sheet PDF.'
        );
    }

    return mapEntriesToProgram(detectedProgram, courseEntries, reportedCgpa);
}

export function mapEntriesToProgram(program, courseEntries, reportedCgpa = null) {
    const isCS = program === 'CS';
    const semesters = isCS ? CS_SEMESTERS : CSE_SEMESTERS;

    // Direct fixed course codes in the selected curriculum
    const directCodes = new Set();
    semesters.forEach((sem) => {
        sem.courses.forEach((c) => {
            if (!c.isGenEdSlot && !c.isElectiveSlot && !c.isMilestone) {
                directCodes.add(c.code);
            }
        });
    });

    // Map GenEd stream courses -> streamKey
    const genEdLookup = {};
    Object.entries(GENED_STREAMS).forEach(([streamKey, streamObj]) => {
        streamObj.courses.forEach((cCode) => {
            genEdLookup[cCode] = streamKey;
        });
    });

    // Map CS CSE electives -> elective metadata
    const csElectiveLookup = {};
    CS_CSE_ELECTIVES.forEach((item) => {
        csElectiveLookup[item.code] = item;
    });

    const completed = {};
    const genEdSelections = {};
    const electiveSelections = {};
    const mappedItems = [];
    const unmappedItems = [];

    let genEdSlotIdx = 0;
    let electiveSlotIdx = 0;

    for (const entry of courseEntries.values()) {
        // 1. Direct curriculum course
        if (directCodes.has(entry.code)) {
            completed[entry.code] = entry.grade;
            mappedItems.push({ ...entry, slot: entry.code, category: 'Core / Fixed' });
            continue;
        }

        // 2. GenEd Stream course (Streams 2-5)
        if (genEdLookup[entry.code] && genEdSlotIdx < GENED_SLOTS.length) {
            const slotCode = GENED_SLOTS[genEdSlotIdx++];
            genEdSelections[slotCode] = {
                stream: genEdLookup[entry.code],
                code: entry.code,
            };
            completed[slotCode] = entry.grade;
            mappedItems.push({ ...entry, slot: slotCode, category: 'GenEd Stream' });
            continue;
        }

        // 3. CS Elective slot (CSE elective from catalog)
        if (isCS && csElectiveLookup[entry.code] && electiveSlotIdx < CS_ELECTIVE_SLOTS.length) {
            const slotCode = CS_ELECTIVE_SLOTS[electiveSlotIdx++];
            const meta = csElectiveLookup[entry.code];
            electiveSelections[slotCode] = {
                type: 'cse',
                code: meta.code,
                title: meta.title,
                hp: meta.hp || [],
                sp: meta.sp || [],
            };
            completed[slotCode] = entry.grade;
            mappedItems.push({ ...entry, slot: slotCode, category: 'CS Elective' });
            continue;
        }

        // 4. Remaining non-CSE courses: assign to open CS Elective slot first (if CS), else GenEd external
        if (isCS && electiveSlotIdx < CS_ELECTIVE_SLOTS.length) {
            const slotCode = CS_ELECTIVE_SLOTS[electiveSlotIdx++];
            const deptMatch = entry.code.match(/^([A-Z]+)/);
            const dept = deptMatch ? deptMatch[1] : 'External';
            electiveSelections[slotCode] = {
                type: 'external',
                department: dept,
                code: entry.code,
                title: entry.title,
                hp: [],
                sp: [],
            };
            completed[slotCode] = entry.grade;
            mappedItems.push({ ...entry, slot: slotCode, category: `Elective (${dept})` });
            continue;
        }

        if (genEdSlotIdx < GENED_SLOTS.length) {
            const slotCode = GENED_SLOTS[genEdSlotIdx++];
            genEdSelections[slotCode] = {
                stream: 'external',
                code: entry.code,
            };
            completed[slotCode] = entry.grade;
            mappedItems.push({ ...entry, slot: slotCode, category: 'GenEd (Outside CSE)' });
            continue;
        }

        unmappedItems.push(entry);
    }

    return {
        program,
        reportedCgpa,
        totalDetected: courseEntries.size,
        completed,
        genEdSelections,
        electiveSelections,
        mappedItems,
        unmappedItems,
    };
}