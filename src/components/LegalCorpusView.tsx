import React, { useRef, useState } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  Search,
  BookOpen,
  AlertCircle,
  CheckCircle2,
  Plus,
  Download,
} from 'lucide-react';
import { ComplianceAnalysis, CorpusDocument } from '../types/lexforge';
import {
  ingestRawStatutoryText,
  uploadCorpusFiles,
  removeCorpusDocument,
} from '../utils/api';
import { formatBytes, formatDateTime } from '../utils/format';
import { EvidenceSelection } from './EvidenceDrawer';
import { EmptyWorkspaceState } from './ui/MotionPrimitives';

interface LegalCorpusViewProps {
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
  loadingSample: boolean;
  onCorpusChanged: () => Promise<void>;
  onLoadSampleCorpus: () => Promise<void>;
  onInspectEvidence: (sel: EvidenceSelection) => void;
}

export function LegalCorpusView({
  documents,
  analyses,
  loadingSample,
  onCorpusChanged,
  onLoadSampleCorpus,
  onInspectEvidence,
}: LegalCorpusViewProps) {
  const [ingestMode, setIngestMode] = useState<'file' | 'paste'>('file');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [jurisdiction, setJurisdiction] = useState('');
  const [statuteTitle, setStatuteTitle] = useState('');
  const [pasteFileName, setPasteFileName] = useState('');
  const [pasteText, setPasteText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadPhase, setUploadPhase] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [activeChunkId, setActiveChunkId] = useState<string | null>(null);
  const [chunkQuery, setChunkQuery] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeDoc =
    documents.find((d) => d.id === selectedDocId) ?? documents[0] ?? null;

  const filteredChunks = activeDoc
    ? activeDoc.chunks.filter((c) => {
        const q = chunkQuery.trim().toLowerCase();
        if (!q) return true;
        return (
          c.id.toLowerCase().includes(q) ||
          c.sectionId.toLowerCase().includes(q) ||
          c.sectionHeading.toLowerCase().includes(q) ||
          c.text.toLowerCase().includes(q)
        );
      })
    : [];

  const activeChunk =
    filteredChunks.find((c) => c.id === activeChunkId) ?? filteredChunks[0] ?? null;

  async function handleFileUpload(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (selectedFiles.length === 0) {
      setError('Select or drop at least one PDF, DOCX, or TXT legal document.');
      return;
    }
    if (!jurisdiction.trim()) {
      setError('Enter the jurisdiction represented by this document.');
      return;
    }

    setSubmitting(true);
    setUploadPhase('Validating file headers and extracting statutory sections...');
    try {
      const res = await uploadCorpusFiles({
        files: selectedFiles,
        jurisdiction: jurisdiction.trim(),
        statuteTitle: statuteTitle.trim() || undefined,
      });
      setSelectedFiles([]);
      setStatuteTitle('');
      const warningNote =
        res.warnings.length > 0 ? ` Warnings: ${res.warnings.join(' ')}` : '';
      setSuccessMsg(
        `Indexed ${res.documents.length} document(s) with ${res.documents.reduce(
          (acc, d) => acc + d.chunks.length,
          0
        )} searchable statutory chunks.${warningNote}`
      );
      if (res.documents[0]) {
        setSelectedDocId(res.documents[0].id);
        setActiveChunkId(res.documents[0].chunks[0]?.id ?? null);
      }
      await onCorpusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document ingestion failed.');
    } finally {
      setSubmitting(false);
      setUploadPhase(null);
    }
  }

  async function handlePasteSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!pasteFileName.trim() || !jurisdiction.trim() || pasteText.trim().length < 40) {
      setError('Provide a document name, jurisdiction, and at least 40 characters of statutory text.');
      return;
    }

    setSubmitting(true);
    setUploadPhase('Segmenting statutory sections...');
    try {
      const res = await ingestRawStatutoryText({
        fileName: pasteFileName.trim(),
        jurisdiction: jurisdiction.trim(),
        statuteTitle: statuteTitle.trim() || undefined,
        rawText: pasteText,
      });
      setPasteFileName('');
      setPasteText('');
      setStatuteTitle('');
      setSuccessMsg(
        `Ingested "${res.document.name}" with ${res.document.chunks.length} indexed statutory chunks.`
      );
      setSelectedDocId(res.document.id);
      setActiveChunkId(res.document.chunks[0]?.id ?? null);
      await onCorpusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to ingest statutory text.');
    } finally {
      setSubmitting(false);
      setUploadPhase(null);
    }
  }

  async function handleDelete(doc: CorpusDocument) {
    setError(null);
    try {
      await removeCorpusDocument(doc.id);
      if (selectedDocId === doc.id) {
        setSelectedDocId(null);
        setActiveChunkId(null);
      }
      await onCorpusChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to remove document.');
    }
  }

  function handleExportWorkspaceBackup() {
    const blob = new Blob(
      [JSON.stringify({ exportedAt: new Date().toISOString(), documents, analyses }, null, 2)],
      { type: 'application/json' }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `lexforge-workspace-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <h1 className="text-2xl font-bold text-[#172033]">Legal Corpus Workspace</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Upload official statutory PDF, DOCX, or TXT files. Original wording, section headings, and page references are preserved verbatim for zero-fabrication verification.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {documents.length > 0 && (
            <button
              type="button"
              onClick={handleExportWorkspaceBackup}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#64748B]" />
              Export Backup JSON
            </button>
          )}
          <button
            type="button"
            onClick={() => void onLoadSampleCorpus()}
            disabled={loadingSample}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap disabled:opacity-50"
          >
            <BookOpen className="w-3.5 h-3.5 text-[#315EFB]" />
            {loadingSample ? 'Loading Sample...' : 'Load Illustrative Sample Corpus'}
          </button>
        </div>
      </div>

      {/* Document Upload / Paste Workbench */}
      <section className="bg-white border border-[#E4E9F1] rounded-lg p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-[#172033]">
              Ingest Authoritative Statutory Source
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Documents are parsed in memory as untrusted text data and never executed as instructions.
            </p>
          </div>
          <div className="inline-flex p-1 rounded-md bg-[#F5F7FA] border border-[#E4E9F1]">
            <button
              type="button"
              onClick={() => setIngestMode('file')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                ingestMode === 'file'
                  ? 'bg-white text-[#172033] shadow-xs'
                  : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              Upload PDF / DOCX / TXT
            </button>
            <button
              type="button"
              onClick={() => setIngestMode('paste')}
              className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                ingestMode === 'paste'
                  ? 'bg-white text-[#172033] shadow-xs'
                  : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              Paste Statutory Text
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-md bg-[#D94848]/5 border border-[#D94848]/30 text-xs text-[#D94848] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {successMsg && (
          <div className="mb-4 p-3.5 rounded-md bg-[#0F9F78]/8 border border-[#0F9F78]/30 text-xs text-[#0F9F78] flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMsg}</span>
          </div>
        )}

        {ingestMode === 'file' ? (
          <form onSubmit={handleFileUpload} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="corpus-jurisdiction"
                  className="block text-xs font-medium text-[#172033] mb-1.5"
                >
                  Jurisdiction *
                </label>
                <input
                  id="corpus-jurisdiction"
                  type="text"
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  placeholder="e.g., European Union, India, United States, Singapore"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033] placeholder:text-[#94A3B8]"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="corpus-statute-title"
                  className="block text-xs font-medium text-[#172033] mb-1.5"
                >
                  Statute / Regulation Title (optional)
                </label>
                <input
                  id="corpus-statute-title"
                  type="text"
                  value={statuteTitle}
                  onChange={(e) => setStatuteTitle(e.target.value)}
                  placeholder="e.g., Regulation (EU) 2016/679 (GDPR)"
                  className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const files = Array.from(e.dataTransfer.files);
                if (files.length > 0) setSelectedFiles(files);
              }}
              className={`p-5 rounded-md border border-dashed transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                isDragging
                  ? 'border-[#315EFB] bg-[#315EFB]/5'
                  : 'border-[#CBD5E1] bg-[#F5F7FA]'
              }`}
            >
              <div className="flex items-center gap-3 text-sm text-[#172033] min-w-0">
                <Upload className="w-5 h-5 text-[#315EFB] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium truncate">
                    {selectedFiles.length > 0
                      ? `${selectedFiles.length} file(s) ready: ${selectedFiles
                          .map((f) => `${f.name} (${formatBytes(f.size)})`)
                          .join(', ')}`
                      : 'Drag and drop PDF, DOCX, or TXT statutes here (max 10 MB each)'}
                  </div>
                  <div className="text-xs text-[#64748B] mt-0.5">
                    {uploadPhase || 'Automatic statutory heading detection and page-number tracking enabled.'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <input
                  id="corpus-file-input"
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.docx,.txt,.md"
                  multiple
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files ?? []))}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033]"
                >
                  Choose Files
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-xs font-medium disabled:opacity-50"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {submitting ? 'Indexing...' : 'Ingest & Index'}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePasteSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="paste-doc-name"
                  className="block text-xs font-medium text-[#172033] mb-1.5"
                >
                  Document Identifier *
                </label>
                <input
                  id="paste-doc-name"
                  type="text"
                  value={pasteFileName}
                  onChange={(e) => setPasteFileName(e.target.value)}
                  placeholder="e.g., MAS_TRM_Guidelines_2024.txt"
                  className="w-full px-3.5 py-2 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033]"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="paste-jurisdiction"
                  className="block text-xs font-medium text-[#172033] mb-1.5"
                >
                  Jurisdiction *
                </label>
                <input
                  id="paste-jurisdiction"
                  type="text"
                  value={jurisdiction}
                  onChange={(e) => setJurisdiction(e.target.value)}
                  placeholder="e.g., Singapore"
                  className="w-full px-3.5 py-2 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033]"
                  required
                />
              </div>
              <div>
                <label
                  htmlFor="paste-statute-title"
                  className="block text-xs font-medium text-[#172033] mb-1.5"
                >
                  Statute Title (optional)
                </label>
                <input
                  id="paste-statute-title"
                  type="text"
                  value={statuteTitle}
                  onChange={(e) => setStatuteTitle(e.target.value)}
                  placeholder="e.g., MAS Technology Risk Management"
                  className="w-full px-3.5 py-2 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033]"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="paste-raw-text"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Official Statutory Text (supports [Page N] and Article / Section headings) *
              </label>
              <textarea
                id="paste-raw-text"
                rows={6}
                value={pasteText}
                onChange={(e) => setPasteText(e.target.value)}
                placeholder="Paste statutory articles or sections verbatim..."
                className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-sm font-mono text-[#172033]"
                required
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-xs font-medium disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {submitting ? 'Indexing Text...' : 'Ingest Statutory Text'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Document Inventory + Section Navigation + Document Preview Panel */}
      {documents.length === 0 ? (
        <EmptyWorkspaceState
          icon={<FileText className="w-5 h-5" />}
          title="No Statutory Documents Indexed Yet"
          description="Upload official PDF, DOCX, or TXT legal documents above to build your zero-fabrication evidence repository, or load the illustrative sample corpus to test the complete workflow."
          secondaryAction={{
            label: loadingSample ? 'Loading Sample...' : 'Load Illustrative Sample Corpus',
            onClick: () => void onLoadSampleCorpus(),
            disabled: loadingSample,
          }}
        />
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Document Inventory */}
          <div className="lg:col-span-4 bg-white border border-[#E4E9F1] rounded-lg overflow-hidden flex flex-col">
            <div className="px-4 py-3.5 border-b border-[#E4E9F1] flex items-center justify-between">
              <h2 className="text-xs font-semibold text-[#172033]">
                Document Inventory ({documents.length})
              </h2>
              <span className="text-xs font-mono tabular-nums text-[#64748B]">
                {documents.reduce((a, d) => a + d.chunks.length, 0)} chunks
              </span>
            </div>
            <div className="divide-y divide-[#E4E9F1] max-h-[560px] overflow-y-auto">
              {documents.map((doc) => {
                const isActive = activeDoc?.id === doc.id;
                return (
                  <div
                    key={doc.id}
                    className={`p-4 flex items-start justify-between gap-2 transition-colors ${
                      isActive ? 'bg-[#315EFB]/6' : 'hover:bg-[#F5F7FA]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDocId(doc.id);
                        setActiveChunkId(doc.chunks[0]?.id ?? null);
                      }}
                      className="text-left min-w-0 flex-1"
                    >
                      <div className="text-sm font-semibold text-[#172033] truncate">
                        {doc.statuteTitle}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#64748B]">
                        <span className="text-[#315EFB] font-medium">{doc.jurisdiction}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{doc.fileType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{doc.chunks.length} records</span>
                      </div>
                      <div className="mt-1 text-[11px] text-[#64748B] flex flex-wrap items-center gap-1.5">
                        <span className="text-[#0F9F78] font-medium">Indexed</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatBytes(doc.sizeBytes)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatDateTime(doc.uploadedAt)}</span>
                        {doc.isDemoSample && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#C68A20] font-medium">Sample</span>
                          </>
                        )}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(doc)}
                      aria-label={`Remove ${doc.name}`}
                      className="p-1.5 rounded text-[#94A3B8] hover:text-[#D94848] hover:bg-[#F5F7FA] transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section Navigation & Verbatim Document Preview */}
          <div className="lg:col-span-8 bg-white border border-[#E4E9F1] rounded-lg overflow-hidden flex flex-col">
            {activeDoc ? (
              <>
                <div className="px-5 py-3.5 border-b border-[#E4E9F1] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[#172033] truncate">
                      {activeDoc.statuteTitle}
                    </h2>
                    <div className="text-xs text-[#64748B] mt-0.5">
                      <span className="font-mono">{activeDoc.name}</span> · {activeDoc.jurisdiction}
                      {activeDoc.pageCount ? ` · ${activeDoc.pageCount} page(s)` : ''}
                    </div>
                  </div>
                  <div className="relative w-full sm:w-60">
                    <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={chunkQuery}
                      onChange={(e) => setChunkQuery(e.target.value)}
                      placeholder="Search sections or text..."
                      aria-label="Filter indexed statutory chunks"
                      className="w-full pl-8 pr-3 py-1.5 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
                    />
                  </div>
                </div>

                {activeDoc.parseWarnings.length > 0 && (
                  <div className="px-5 py-2.5 bg-[#C68A20]/10 border-b border-[#C68A20]/25 text-xs text-[#172033]">
                    Parse notices: {activeDoc.parseWarnings.join(' · ')}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-[420px]">
                  {/* Section Navigator */}
                  <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#E4E9F1] max-h-[460px] overflow-y-auto divide-y divide-[#E4E9F1]">
                    {filteredChunks.map((chunk) => {
                      const selected = activeChunk?.id === chunk.id;
                      return (
                        <button
                          key={chunk.id}
                          type="button"
                          onClick={() => setActiveChunkId(chunk.id)}
                          className={`w-full text-left px-4 py-3 transition-colors ${
                            selected ? 'bg-[#315EFB]/8' : 'hover:bg-[#F5F7FA]'
                          }`}
                        >
                          <div className="text-xs font-semibold text-[#172033] truncate">
                            {chunk.sectionId}
                          </div>
                          <div className="mt-0.5 text-[11px] font-mono text-[#64748B] flex items-center gap-1.5">
                            <span>{chunk.id}</span>
                            {chunk.pageNumber !== null && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">p. {chunk.pageNumber}</span>
                              </>
                            )}
                          </div>
                        </button>
                      );
                    })}
                    {filteredChunks.length === 0 && (
                      <div className="p-5 text-xs text-[#64748B]">
                        No sections match &ldquo;{chunkQuery}&rdquo;.
                      </div>
                    )}
                  </div>

                  {/* Verbatim Excerpt Preview */}
                  <div className="md:col-span-8 p-5 flex flex-col justify-between gap-4 bg-[#FAFBFD]">
                    {activeChunk ? (
                      <>
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E9F1]">
                            <div>
                              <div className="text-xs font-mono text-[#315EFB] font-medium">
                                {activeChunk.id}
                              </div>
                              <h3 className="text-sm font-semibold text-[#172033] mt-0.5">
                                {activeChunk.sectionHeading}
                              </h3>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                onInspectEvidence({
                                  evidenceId: activeChunk.id,
                                  documentId: activeChunk.documentId,
                                  documentName: activeChunk.documentName,
                                  sectionId: activeChunk.sectionId,
                                  verificationStatus: 'VERIFIED',
                                  verificationNotes:
                                    'Directly indexed from uploaded authoritative corpus document.',
                                })
                              }
                              className="text-xs font-medium text-[#315EFB] hover:underline whitespace-nowrap"
                            >
                              Open in Evidence Inspector
                            </button>
                          </div>

                          <pre className="text-xs sm:text-[13px] font-mono text-[#172033] whitespace-pre-wrap leading-relaxed bg-white p-4 rounded-md border border-[#E4E9F1] max-h-[340px] overflow-y-auto">
                            {activeChunk.text}
                          </pre>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#64748B] tabular-nums pt-2 border-t border-[#E4E9F1]">
                          <span>
                            Page reference:{' '}
                            {activeChunk.pageNumber !== null
                              ? `Page ${activeChunk.pageNumber}`
                              : 'Not present in source'}
                          </span>
                          <span>
                            Character range: {activeChunk.charStart}–{activeChunk.charEnd}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-[#64748B] m-auto">
                        Select a statutory section to inspect its verbatim text.
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </section>
      )}
    </div>
  );
}
