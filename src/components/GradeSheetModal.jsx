import React, { useRef, useState } from 'react';
import { parseGradeSheetPdf, mapEntriesToProgram } from '../utils/gradeSheetParser';
import { Check, X } from './Icons';

export default function GradeSheetModal({ open, onClose, onApply }) {
    const fileInputRef = useRef(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [preview, setPreview] = useState(null);
    const [rawEntries, setRawEntries] = useState(null);

    if (!open) return null;

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setLoading(true);
        setError('');
        setPreview(null);

        try {
            const result = await parseGradeSheetPdf(file);
            const entryMap = new Map();
            [...result.mappedItems, ...result.unmappedItems].forEach((item) => {
                entryMap.set(item.code, item);
            });
            setRawEntries(entryMap);
            setPreview(result);
        } catch (err) {
            setError(err.message || 'Failed to read the PDF file.');
        } finally {
            setLoading(false);
            e.target.value = '';
        }
    };

    const handlePreviewProgramSwitch = (nextProg) => {
        if (!rawEntries || !preview || preview.program === nextProg) return;
        setPreview(mapEntriesToProgram(nextProg, rawEntries, preview.reportedCgpa));
    };

    const handleConfirm = () => {
        if (!preview) return;
        onApply(preview);
        setPreview(null);
        setRawEntries(null);
        onClose();
    };

    const handleClose = () => {
        setPreview(null);
        setRawEntries(null);
        setError('');
        onClose();
    };

    return (
        <dialog open className="modal modal-open">
            <div className="modal-box border border-base-300 bg-base-100 text-base-content max-w-2xl">
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <h3 className="font-bold text-lg">Import BRACU Grade Sheet (PDF)</h3>
                        <p className="text-xs text-base-content/65 mt-0.5">
                            Processed 100% locally in your browser — your transcript is never uploaded to any server.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={handleClose}
                        className="btn btn-xs btn-ghost btn-circle"
                        aria-label="Close modal"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <div className="mt-4 space-y-4">
                    <div className="rounded-xl border border-dashed border-base-300 bg-base-200/40 p-5 text-center space-y-2">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="application/pdf"
                            onChange={handleFileChange}
                            className="hidden"
                        />
                        <button
                            type="button"
                            disabled={loading}
                            onClick={() => fileInputRef.current?.click()}
                            className="btn btn-primary btn-sm"
                        >
                            {loading ? 'Reading PDF...' : preview ? 'Choose Another PDF' : 'Select Grade Sheet PDF'}
                        </button>
                        <p className="text-xs text-base-content/60">
                            Supports official &amp; unofficial BRACU Grade Sheet PDFs from USIS / Connect.
                        </p>
                    </div>

                    {error && (
                        <div role="alert" className="rounded-xl border border-error/40 bg-error/10 px-4 py-3 text-xs text-error">
                            {error}
                        </div>
                    )}

                    {preview && (
                        <div className="space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-base-200/60 border border-base-300 px-4 py-2.5 text-xs">
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold">Detected Program:</span>
                                    <div className="inline-flex p-0.5 rounded-lg bg-base-100 border border-base-300">
                                        {['CSE', 'CS'].map((prog) => (
                                            <button
                                                key={prog}
                                                type="button"
                                                onClick={() => handlePreviewProgramSwitch(prog)}
                                                className={`px-2.5 py-0.5 rounded-md font-mono font-bold cursor-pointer ${preview.program === prog
                                                        ? 'bg-primary text-primary-content'
                                                        : 'text-base-content/70'
                                                    }`}
                                            >
                                                {prog}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="flex items-center gap-3 font-mono">
                                    <span>
                                        Matched: <strong>{preview.mappedItems.length}</strong>/{preview.totalDetected}
                                    </span>
                                    {preview.reportedCgpa && (
                                        <span className="badge badge-sm badge-primary badge-soft">
                                            Sheet CGPA: {preview.reportedCgpa}
                                        </span>
                                    )}
                                </div>
                            </div>

                            <div className="max-h-64 overflow-y-auto rounded-xl border border-base-300">
                                <table className="table table-xs w-full">
                                    <thead className="bg-base-200 sticky top-0">
                                        <tr>
                                            <th>Course</th>
                                            <th>Mapped To</th>
                                            <th>Semester</th>
                                            <th className="text-right">Grade</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {preview.mappedItems.map((item) => (
                                            <tr key={item.code}>
                                                <td className="font-mono font-bold">
                                                    {item.code}
                                                    {item.retaken && (
                                                        <span className="ml-1.5 badge badge-xs badge-info badge-soft">
                                                            Retake
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="text-xs opacity-75">
                                                    {item.slot === item.code
                                                        ? item.category
                                                        : `${item.slot} (${item.category})`}
                                                </td>
                                                <td className="text-xs opacity-65">{item.semester}</td>
                                                <td className="text-right font-mono font-bold">{item.grade}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {preview.unmappedItems.length > 0 && (
                                <p className="text-xs text-warning">
                                    Note: {preview.unmappedItems.map((u) => u.code).join(', ')} could not be mapped to an open slot in {preview.program}.
                                </p>
                            )}
                        </div>
                    )}
                </div>

                <div className="modal-action">
                    <button type="button" onClick={handleClose} className="btn btn-sm btn-ghost">
                        Cancel
                    </button>
                    {preview && (
                        <button type="button" onClick={handleConfirm} className="btn btn-sm btn-primary gap-1.5">
                            <Check className="w-4 h-4" />
                            Apply {preview.mappedItems.length} Courses
                        </button>
                    )}
                </div>
            </div>
            <form method="dialog" className="modal-backdrop bg-black/50">
                <button type="button" onClick={handleClose}>
                    close
                </button>
            </form>
        </dialog>
    );
}