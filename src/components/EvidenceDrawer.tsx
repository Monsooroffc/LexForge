import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, FileText, CheckCircle2, AlertTriangle, ShieldAlert, BookOpen } from 'lucide-react';
import { CorpusDocument, EvidenceStatus } from '../types/lexforge';
import { evidenceStatusLabel, evidenceStatusTextClass } from '../utils/format';
import { LEXFORGE_EASE } from './ui/MotionPrimitives';

export interface EvidenceSelection {
  evidenceId?: string;
  documentId?: string;
  documentName?: string;
  sectionId?: string;
  verbatimQuote?: string;
  verificationStatus?: EvidenceStatus;
  verificationNotes?: string;
  relatedObligation?: string;
}

interface EvidenceDrawerProps {
  selection: EvidenceSelection | null;
  documents: CorpusDocument[];
  onClose: () => void;
}

function renderHighlightedText(sourceText: string, quote?: string): React.ReactNode {
  if (!quote || quote.trim().length < 6) {
    return <span>{sourceText}</span>;
  }
  const cleanQuote = quote.replace(/^["""']+|["""']+$/g, '').trim();
  const idx = sourceText.indexOf(cleanQuote);
  if (idx >= 0) {
    return (
      <>
        <span>{sourceText.slice(0, idx)}</span>
        <motion.mark
          initial={{ backgroundColor: 'rgba(49, 94, 251, 0.32)' }}
          animate={{ backgroundColor: 'rgba(49, 94, 251, 0.14)' }}
          transition={{ duration: 0.75, ease: LEXFORGE_EASE }}
          className="text-[#172033] rounded-sm px-0.5 py-0.5 ring-1 ring-[#315EFB]/30"
        >
          {sourceText.slice(idx, idx + cleanQuote.length)}
        </motion.mark>
        <span>{sourceText.slice(idx + cleanQuote.length)}</span>
      </>
    );
  }
  return <span>{sourceText}</span>;
}

export function EvidenceDrawer({
  selection,
  documents,
  onClose,
}: EvidenceDrawerProps) {
  useEffect(() => {
    if (!selection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selection, onClose]);

  let matchedDoc: CorpusDocument | undefined;
  let matchedChunk: CorpusDocument['chunks'][number] | undefined;

  if (selection) {
    matchedDoc = documents.find((d) => d.id === selection.documentId);
    matchedChunk = matchedDoc?.chunks.find((c) => c.id === selection.evidenceId);

    if (!matchedChunk && selection.evidenceId) {
      for (const doc of documents) {
        const found = doc.chunks.find((c) => c.id === selection.evidenceId);
        if (found) {
          matchedDoc = doc;
          matchedChunk = found;
          break;
        }
      }
    }

    if (!matchedChunk && selection.verbatimQuote) {
      const clean = selection.verbatimQuote.trim();
      for (const doc of documents) {
        const found = doc.chunks.find((c) => c.text.includes(clean));
        if (found) {
          matchedDoc = doc;
          matchedChunk = found;
          break;
        }
      }
    }
  }

  const status: EvidenceStatus =
    selection?.verificationStatus ?? (matchedChunk ? 'VERIFIED' : 'UNVERIFIED');

  return (
    <AnimatePresence>
      {selection && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Statutory Evidence Inspector"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="flex-1 bg-[#111827]/45 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.24, ease: LEXFORGE_EASE }}
            className="w-full max-w-2xl bg-white border-l border-[#E4E9F1] h-full flex flex-col shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-[#E4E9F1]">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-mono text-[#64748B]">
                  <span className="text-[#172033] font-medium">
                    {selection.evidenceId || matchedChunk?.id || 'Evidence Inspector'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className={evidenceStatusTextClass(status)}>
                    {evidenceStatusLabel(status)}
                  </span>
                </div>
                <h2 className="mt-1 text-lg font-semibold text-[#172033] truncate">
                  {matchedDoc?.statuteTitle ||
                    selection.documentName ||
                    'Statutory Source Record'}
                </h2>
                <p className="mt-0.5 text-xs text-[#64748B]">
                  {matchedDoc?.jurisdiction || 'Jurisdiction unspecified'}
                  <span className="mx-1.5" aria-hidden="true">·</span>
                  <span>
                    {matchedChunk?.sectionId ||
                      selection.sectionId ||
                      'Section unspecified'}
                  </span>
                  {matchedChunk?.pageNumber ? (
                    <>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Page {matchedChunk.pageNumber}
                      </span>
                    </>
                  ) : null}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close Evidence Inspector"
                className="p-2 rounded-md text-[#64748B] hover:text-[#172033] hover:bg-[#F5F7FA] transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              <div className="p-4 rounded-lg bg-[#F5F7FA] border border-[#E4E9F1]">
                <div className="flex items-center gap-2 text-sm font-medium">
                  {status === 'VERIFIED' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#0F9F78] shrink-0" />
                  ) : status === 'SIMULATED' ? (
                    <ShieldAlert className="w-4 h-4 text-[#C68A20] shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-[#D94848] shrink-0" />
                  )}
                  <span className={evidenceStatusTextClass(status)}>
                    {evidenceStatusLabel(status)}
                  </span>
                </div>
                {selection.verificationNotes && (
                  <p className="mt-2 text-sm text-[#172033] leading-relaxed">
                    {selection.verificationNotes}
                  </p>
                )}
                {matchedDoc?.isDemoSample && (
                  <p className="mt-2 text-xs text-[#C68A20]">
                    Source notice: Illustrative sample excerpt. Upload your official statutory PDF, DOCX, or TXT corpus for production analysis.
                  </p>
                )}
              </div>

              {selection.relatedObligation && (
                <div>
                  <h3 className="text-xs font-medium text-[#64748B]">
                    Associated Legal Obligation
                  </h3>
                  <p className="mt-1.5 text-sm text-[#172033] leading-relaxed">
                    {selection.relatedObligation}
                  </p>
                </div>
              )}

              {selection.verbatimQuote && (
                <div>
                  <h3 className="text-xs font-medium text-[#64748B]">
                    Cited Verbatim Quotation
                  </h3>
                  <blockquote className="mt-2 p-4 rounded-lg bg-[#F5F7FA] border border-[#E4E9F1] text-sm text-[#172033] leading-relaxed italic">
                    &ldquo;{selection.verbatimQuote}&rdquo;
                  </blockquote>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-medium text-[#64748B] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-[#315EFB]" />
                    Original Uploaded Document Excerpt
                  </h3>
                  {matchedDoc && (
                    <span className="text-xs font-mono text-[#64748B]">
                      {matchedDoc.name}
                    </span>
                  )}
                </div>

                {matchedChunk ? (
                  <div className="mt-2 rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
                    <div className="px-4 py-2.5 border-b border-[#E4E9F1] bg-[#F5F7FA] flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
                      <span className="font-medium text-[#172033]">
                        {matchedChunk.sectionHeading}
                      </span>
                      <span className="font-mono tabular-nums">
                        Chars {matchedChunk.charStart}–{matchedChunk.charEnd}
                        {matchedChunk.pageNumber
                          ? ` · p. ${matchedChunk.pageNumber}`
                          : ''}
                      </span>
                    </div>
                    <pre className="p-4 text-xs sm:text-[13px] text-[#172033] whitespace-pre-wrap font-mono leading-relaxed overflow-x-auto">
                      {renderHighlightedText(
                        matchedChunk.text,
                        selection.verbatimQuote
                      )}
                    </pre>
                  </div>
                ) : (
                  <div className="mt-2 p-5 rounded-lg bg-[#F5F7FA] border border-[#E4E9F1] text-sm text-[#64748B] flex items-start gap-3">
                    <FileText className="w-4 h-4 text-[#64748B] mt-0.5 shrink-0" />
                    <div>
                      Original statutory passage could not be located in the currently indexed corpus. This claim cannot be relied upon as verified statutory law.
                    </div>
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
