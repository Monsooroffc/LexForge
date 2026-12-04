import React, { useMemo, useRef, useState } from 'react';
import {
  Play,
  AlertCircle,
  Upload,
  Check,
  CheckSquare,
  Square,
  ChevronRight,
  ChevronLeft,
  BookOpen,
  FileText,
  Sparkles,
  Lock,
} from 'lucide-react';
import { CorpusDocument, NavSection } from '../types/lexforge';
import { uploadCorpusFiles } from '../utils/api';
import { formatBytes } from '../utils/format';

interface NewAnalysisViewProps {
  documents: CorpusDocument[];
  demoFeaturePreset: { title: string; description: string } | null;
  geminiConfigured: boolean;
  loadingSample: boolean;
  onCorpusChanged: () => Promise<void>;
  onLoadSampleCorpus: () => Promise<void>;
  onLaunchAnalysis: (payload: {
    featureTitle: string;
    featureDescription: string;
    jurisdictions: string[];
    documentIds: string[];
  }) => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

const STEPS = [
  { id: 1, title: 'Legal Corpus', subtitle: 'Select or upload statutes' },
  { id: 2, title: 'Product Feature', subtitle: 'Core feature brief' },
  { id: 3, title: 'Jurisdictions', subtitle: 'Choose 2+ indexed regions' },
  { id: 4, title: 'Data Flows', subtitle: 'Storage, audit & rights scope' },
  { id: 5, title: 'Review & Launch', subtitle: 'Verify & run 5-agent engine' },
];

export function NewAnalysisView({
  documents,
  demoFeaturePreset,
  geminiConfigured,
  loadingSample,
  onCorpusChanged,
  onLoadSampleCorpus,
  onLaunchAnalysis,
  onNavigate,
}: NewAnalysisViewProps) {
  const [step, setStep] = useState<number>(documents.length > 0 ? 2 : 1);

  // Step 1 inline upload state
  const [uploadJurisdiction, setUploadJurisdiction] = useState('');
  const [uploadFiles, setUploadFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Step 2 feature state
  const [featureTitle, setFeatureTitle] = useState('');
  const [featureDescription, setFeatureDescription] = useState('');

  // Step 3 jurisdictions & corpus scope
  const [selectedJurisdictions, setSelectedJurisdictions] = useState<string[]>([]);
  const [excludedDocIds, setExcludedDocIds] = useState<string[]>([]);

  // Step 4 structured data flows & requirements
  const [storageTarget, setStorageTarget] = useState('');
  const [crossBorderFlow, setCrossBorderFlow] = useState('');
  const [auditAndRetention, setAuditAndRetention] = useState('');
  const [erasureAndBreach, setErasureAndBreach] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableJurisdictions = useMemo(() => {
    const map = new Map<string, { count: number; chunks: number }>();
    for (const d of documents) {
      const prev = map.get(d.jurisdiction) ?? { count: 0, chunks: 0 };
      map.set(d.jurisdiction, {
        count: prev.count + 1,
        chunks: prev.chunks + d.chunks.length,
      });
    }
    return Array.from(map.entries()).map(([name, meta]) => ({
      name,
      count: meta.count,
      chunks: meta.chunks,
    }));
  }, [documents]);

  const eligibleDocs = useMemo(() => {
    if (selectedJurisdictions.length === 0) return [];
    return documents.filter((d) => selectedJurisdictions.includes(d.jurisdiction));
  }, [documents, selectedJurisdictions]);

  const activeDocIds = eligibleDocs
    .filter((d) => !excludedDocIds.includes(d.id))
    .map((d) => d.id);

  function composeFullDescription(): string {
    const parts = [featureDescription.trim()];
    if (storageTarget.trim()) {
      parts.push(`Primary Storage & Residency: ${storageTarget.trim()}`);
    }
    if (crossBorderFlow.trim()) {
      parts.push(`Cross-Border Transfers & Analytics: ${crossBorderFlow.trim()}`);
    }
    if (auditAndRetention.trim()) {
      parts.push(`Audit Access & Retention: ${auditAndRetention.trim()}`);
    }
    if (erasureAndBreach.trim()) {
      parts.push(`User Erasure & Incident Notification: ${erasureAndBreach.trim()}`);
    }
    return parts.filter(Boolean).join('\n');
  }

  function toggleJurisdiction(jur: string) {
    setSelectedJurisdictions((prev) =>
      prev.includes(jur) ? prev.filter((j) => j !== jur) : [...prev, jur]
    );
  }

  function toggleDocument(docId: string) {
    setExcludedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  }

  async function handleInlineUpload(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setUploadStatus(null);
    if (uploadFiles.length === 0) {
      setError('Select or drop at least one PDF, DOCX, or TXT legal document.');
      return;
    }
    if (!uploadJurisdiction.trim()) {
      setError('Specify the jurisdiction for the uploaded document(s).');
      return;
    }

    setUploading(true);
    setUploadStatus('Parsing & indexing statutory sections...');
    try {
      const res = await uploadCorpusFiles({
        files: uploadFiles,
        jurisdiction: uploadJurisdiction.trim(),
      });
      setUploadFiles([]);
      setUploadJurisdiction('');
      const chunksAdded = res.documents.reduce((acc, d) => acc + d.chunks.length, 0);
      setUploadStatus(
        `Indexed ${res.documents.length} document(s) (${chunksAdded} statutory chunks verified).`
      );
      await onCorpusChanged();
    } catch (err) {
      setUploadStatus(null);
      setError(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setUploading(false);
    }
  }

  function handleLoadDemoPreset() {
    if (!demoFeaturePreset) return;
    setFeatureTitle(demoFeaturePreset.title);
    setFeatureDescription(demoFeaturePreset.description);
    setStorageTarget('Regional transaction shards replicated to a centralized US analytics warehouse');
    setCrossBorderFlow('Automated real-time replication of EU & Indian payment records to US fraud scoring nodes');
    setAuditAndRetention('6-year immutable financial ledger retention with SEC examiner download access');
    setErasureAndBreach('Self-service user account deletion workflow and single global breach alert pipeline');
    setSelectedJurisdictions(availableJurisdictions.map((j) => j.name));
    setExcludedDocIds([]);
    setError(null);
  }

  function validateStep(targetStep: number): boolean {
    setError(null);
    if (targetStep > 1 && documents.length === 0) {
      setError(
        'Authoritative legal evidence must be indexed first. Upload statutes or load the illustrative sample corpus in Step 1.'
      );
      return false;
    }
    if (targetStep > 2) {
      if (featureTitle.trim().length < 3) {
        setError('Enter a clear product feature name (at least 3 characters).');
        return false;
      }
      if (featureDescription.trim().length < 20) {
        setError('Provide at least 20 characters describing the proposed product feature.');
        return false;
      }
    }
    if (targetStep > 3) {
      if (selectedJurisdictions.length < 2) {
        setError(
          'Select at least two jurisdictions represented in your indexed corpus so cross-jurisdictional conflicts can be evaluated.'
        );
        return false;
      }
      if (activeDocIds.length === 0) {
        setError('Keep at least one supporting corpus document selected.');
        return false;
      }
    }
    return true;
  }

  function goToStep(next: number) {
    if (next <= step || validateStep(next)) {
      setError(null);
      setStep(next);
    }
  }

  async function handleLaunch() {
    if (!validateStep(5)) return;
    setSubmitting(true);
    setError(null);
    try {
      await onLaunchAnalysis({
        featureTitle: featureTitle.trim(),
        featureDescription: composeFullDescription(),
        jurisdictions: selectedJurisdictions,
        documentIds: activeDocIds,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start analysis.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <h1 className="text-2xl font-bold text-[#172033]">New Compliance Analysis</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Guided 5-step intake to scope your legal corpus, product data flows, and multi-jurisdictional evaluation.
          </p>
        </div>
        {documents.length > 0 && demoFeaturePreset && (
          <button
            type="button"
            onClick={handleLoadDemoPreset}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#315EFB]" />
            Fill Illustrative Scenario
          </button>
        )}
      </div>

      {/* 5-Step Progress Rail */}
      <nav aria-label="Analysis setup steps" className="bg-white border border-[#E4E9F1] rounded-lg p-3">
        <ol className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          {STEPS.map((s) => {
            const isCurrent = step === s.id;
            const isCompleted = step > s.id;
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => goToStep(s.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-md transition-colors flex items-start gap-2.5 ${
                    isCurrent
                      ? 'bg-[#315EFB]/8 text-[#172033] ring-1 ring-[#315EFB]/30'
                      : isCompleted
                      ? 'hover:bg-[#F5F7FA] text-[#172033]'
                      : 'hover:bg-[#F5F7FA] text-[#64748B]'
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded-full text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5 ${
                      isCompleted
                        ? 'bg-[#0F9F78] text-white'
                        : isCurrent
                        ? 'bg-[#315EFB] text-white'
                        : 'bg-[#F5F7FA] border border-[#E4E9F1] text-[#64748B]'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3 h-3" /> : s.id}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold truncate">{s.title}</span>
                    <span className="block text-[11px] text-[#64748B] truncate">{s.subtitle}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {error && (
        <div className="p-4 rounded-lg bg-[#D94848]/5 border border-[#D94848]/30 text-xs text-[#D94848] flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* STEP 1: Select or Upload Legal Corpus */}
      {step === 1 && (
        <section className="bg-white border border-[#E4E9F1] rounded-lg p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-[#172033]">
                Step 1. Select or Upload Authoritative Legal Corpus
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                LexForge only cites statutes present in your indexed corpus. Upload official PDF, DOCX, or TXT laws for at least two jurisdictions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void onLoadSampleCorpus()}
              disabled={loadingSample}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#F5F7FA] hover:bg-[#E4E9F1]/60 border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#315EFB]" />
              {loadingSample ? 'Loading Sample...' : 'Load Illustrative Sample Corpus'}
            </button>
          </div>

          {/* Drag-and-Drop Inline Uploader */}
          <form onSubmit={handleInlineUpload} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="wizard-jur"
                  className="block text-xs font-medium text-[#172033] mb-1.5"
                >
                  Document Jurisdiction
                </label>
                <input
                  id="wizard-jur"
                  type="text"
                  value={uploadJurisdiction}
                  onChange={(e) => setUploadJurisdiction(e.target.value)}
                  placeholder="e.g., European Union, India, United States"
                  className="w-full px-3 py-2 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033] placeholder:text-[#94A3B8]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#172033] mb-1.5">
                  Statutory Document Files (PDF, DOCX, TXT)
                </label>
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const dropped = Array.from(e.dataTransfer.files);
                    if (dropped.length > 0) setUploadFiles(dropped);
                  }}
                  className={`px-4 py-3 rounded-md border border-dashed transition-colors flex flex-wrap items-center justify-between gap-3 ${
                    isDragging
                      ? 'border-[#315EFB] bg-[#315EFB]/5'
                      : 'border-[#CBD5E1] bg-[#F5F7FA]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 text-xs text-[#64748B] min-w-0">
                    <Upload className="w-4 h-4 text-[#315EFB] shrink-0" />
                    <span className="truncate">
                      {uploadFiles.length > 0
                        ? uploadFiles
                            .map((f) => `${f.name} (${formatBytes(f.size)})`)
                            .join(', ')
                        : 'Drag and drop statute files here, or browse'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.docx,.txt,.md"
                      multiple
                      onChange={(e) => setUploadFiles(Array.from(e.target.files ?? []))}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-md bg-white border border-[#E4E9F1] text-xs font-medium text-[#172033] hover:bg-[#F5F7FA]"
                    >
                      Browse Files
                    </button>
                    <button
                      type="submit"
                      disabled={uploading || uploadFiles.length === 0}
                      className="px-3 py-1.5 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium disabled:opacity-40"
                    >
                      {uploading ? 'Indexing...' : 'Upload & Index'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
            {uploadStatus && (
              <p className="text-xs font-medium text-[#0F9F78]">{uploadStatus}</p>
            )}
          </form>

          {/* Currently Indexed Inventory */}
          <div className="pt-4 border-t border-[#E4E9F1]">
            <div className="flex items-center justify-between text-xs mb-3">
              <span className="font-semibold text-[#172033]">
                Indexed Corpus Inventory ({documents.length} document(s) ·{' '}
                {availableJurisdictions.length} jurisdiction(s))
              </span>
              <button
                type="button"
                onClick={() => onNavigate('legal-corpus')}
                className="text-[#315EFB] hover:underline"
              >
                Open Full Document Workspace
              </button>
            </div>
            {documents.length === 0 ? (
              <div className="p-4 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs text-[#64748B]">
                No statutory documents indexed yet. Upload at least two jurisdictional documents above or load the illustrative sample corpus to continue.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] flex items-start gap-2.5 text-xs"
                  >
                    <FileText className="w-4 h-4 text-[#315EFB] shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="font-medium text-[#172033] truncate">
                        {doc.statuteTitle}
                      </div>
                      <div className="text-[#64748B] mt-0.5 font-mono tabular-nums">
                        {doc.jurisdiction} · {doc.chunks.length} chunks
                        {doc.isDemoSample ? ' · Sample' : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* STEP 2: Enter Product Feature */}
      {step === 2 && (
        <section className="bg-white border border-[#E4E9F1] rounded-lg p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              Step 2. Describe the Proposed Product Feature
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Provide a concise feature title and technical overview of what the product collects, processes, and shares.
            </p>
          </div>

          <div>
            <label
              htmlFor="feature-title"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Product Feature Name *
            </label>
            <input
              id="feature-title"
              type="text"
              value={featureTitle}
              onChange={(e) => setFeatureTitle(e.target.value)}
              placeholder="e.g., Global Cross-Border FinTech Settlement & Real-Time Fraud Analytics Platform"
              className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033] placeholder:text-[#94A3B8]"
              required
            />
          </div>

          <div>
            <label
              htmlFor="feature-description"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Feature Architecture & Scope Description *
            </label>
            <textarea
              id="feature-description"
              rows={5}
              value={featureDescription}
              onChange={(e) => setFeatureDescription(e.target.value)}
              placeholder="Explain what customer or financial data is collected, where it is processed, which teams or regulators inspect it, and what user controls are planned..."
              className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033] placeholder:text-[#94A3B8] leading-relaxed"
              required
            />
          </div>
        </section>
      )}

      {/* STEP 3: Select Supported Jurisdictions */}
      {step === 3 && (
        <section className="bg-white border border-[#E4E9F1] rounded-lg p-6 space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#172033]">
                Step 3. Select Supported Jurisdictions (Minimum 2)
              </h2>
              <p className="text-xs text-[#64748B] mt-1">
                Only jurisdictions represented by uploaded statutory documents are selectable. Jurisdictions without indexed legal sources are locked to enforce zero-fabrication integrity.
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-[#315EFB] tabular-nums">
              {selectedJurisdictions.length} selected
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {availableJurisdictions.map((jur) => {
              const checked = selectedJurisdictions.includes(jur.name);
              return (
                <button
                  key={jur.name}
                  type="button"
                  onClick={() => toggleJurisdiction(jur.name)}
                  className={`p-4 rounded-md border text-left transition-colors flex items-start gap-3 ${
                    checked
                      ? 'bg-[#315EFB]/6 border-[#315EFB] text-[#172033]'
                      : 'bg-white border-[#E4E9F1] text-[#172033] hover:bg-[#F5F7FA]'
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-[#315EFB] shrink-0 mt-0.5" />
                  ) : (
                    <Square className="w-4 h-4 text-[#94A3B8] shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{jur.name}</div>
                    <div className="text-xs text-[#64748B] font-mono tabular-nums mt-0.5">
                      {jur.count} doc(s) · {jur.chunks} chunks
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-3.5 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] flex items-start gap-2.5 text-xs text-[#64748B]">
            <Lock className="w-4 h-4 text-[#64748B] shrink-0 mt-0.5" />
            <span>
              Need another jurisdiction (e.g., United Kingdom, Singapore, Brazil)? Upload its official statute in Step 1 or Legal Corpus — LexForge never simulates laws without uploaded text.
            </span>
          </div>

          {eligibleDocs.length > 0 && (
            <div className="pt-4 border-t border-[#E4E9F1] space-y-2">
              <div className="text-xs font-semibold text-[#172033]">
                Supporting Corpus Documents in Scope ({activeDocIds.length} / {eligibleDocs.length})
              </div>
              {eligibleDocs.map((doc) => {
                const included = !excludedDocIds.includes(doc.id);
                return (
                  <label
                    key={doc.id}
                    className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs cursor-pointer"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        checked={included}
                        onChange={() => toggleDocument(doc.id)}
                        className="rounded border-[#CBD5E1] text-[#315EFB]"
                      />
                      <span className="font-medium text-[#172033] truncate">
                        {doc.statuteTitle}
                      </span>
                      <span className="text-[#64748B] shrink-0">· {doc.jurisdiction}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#64748B] shrink-0">
                      {doc.chunks.length} chunks
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* STEP 4: Define Important Data Flows & Requirements */}
      {step === 4 && (
        <section className="bg-white border border-[#E4E9F1] rounded-lg p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              Step 4. Define Data Flows & Technical Requirements (Optional Refinement)
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Specify key engineering parameters so Agents 03 and 04 can map exact statutory conflicts to concrete database regions, access pipelines, and mandatory rights controls.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="flow-storage"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Primary Storage & Regional Hosting
              </label>
              <textarea
                id="flow-storage"
                rows={3}
                value={storageTarget}
                onChange={(e) => setStorageTarget(e.target.value)}
                placeholder="e.g., Store payment and KYC records in US-East primary cluster with EU read replicas..."
                className="w-full px-3 py-2 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
              />
            </div>

            <div>
              <label
                htmlFor="flow-crossborder"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Cross-Border Data Transfers & Analytics
              </label>
              <textarea
                id="flow-crossborder"
                rows={3}
                value={crossBorderFlow}
                onChange={(e) => setCrossBorderFlow(e.target.value)}
                placeholder="e.g., Stream transaction payloads to centralized US fraud-scoring warehouse..."
                className="w-full px-3 py-2 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
              />
            </div>

            <div>
              <label
                htmlFor="flow-audit"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Regulator Audit Access & Retention Mandates
              </label>
              <textarea
                id="flow-audit"
                rows={3}
                value={auditAndRetention}
                onChange={(e) => setAuditAndRetention(e.target.value)}
                placeholder="e.g., 6-year WORM ledger retention with downloadable examiner access..."
                className="w-full px-3 py-2 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
              />
            </div>

            <div>
              <label
                htmlFor="flow-rights"
                className="block text-xs font-medium text-[#172033] mb-1.5"
              >
                Erasure Requests & Breach Notification Pipeline
              </label>
              <textarea
                id="flow-rights"
                rows={3}
                value={erasureAndBreach}
                onChange={(e) => setErasureAndBreach(e.target.value)}
                placeholder="e.g., Self-service account deletion and unified SOC breach alerting..."
                className="w-full px-3 py-2 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
              />
            </div>
          </div>
        </section>
      )}

      {/* STEP 5: Review & Start Analysis */}
      {step === 5 && (
        <section className="bg-white border border-[#E4E9F1] rounded-lg p-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              Step 5. Review Scope & Launch Multi-Agent Engine
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              Confirm your analysis specification. Agents 01 through 04 will execute sequentially with deterministic verbatim citation verification and mandatory rights auditing.
            </p>
          </div>

          {!geminiConfigured && (
            <div className="p-3.5 rounded-md bg-[#C68A20]/10 border border-[#C68A20]/30 text-xs text-[#172033]">
              GEMINI_API_KEY is not configured on the server; launching analysis requires a valid server-side Gemini API key.
            </div>
          )}

          <div className="divide-y divide-[#E4E9F1] border border-[#E4E9F1] rounded-md text-xs">
            <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <span className="font-medium text-[#64748B]">Proposed Feature</span>
              <span className="sm:col-span-2 font-semibold text-[#172033]">
                {featureTitle}
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <span className="font-medium text-[#64748B]">Jurisdictions ({selectedJurisdictions.length})</span>
              <span className="sm:col-span-2 text-[#172033]">
                {selectedJurisdictions.join(' · ')}
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <span className="font-medium text-[#64748B]">Indexed Source Documents</span>
              <span className="sm:col-span-2 font-mono text-[#172033] tabular-nums">
                {activeDocIds.length} authoritative document(s) in scope
              </span>
            </div>
            <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-2">
              <span className="font-medium text-[#64748B]">Full Specification</span>
              <pre className="sm:col-span-2 whitespace-pre-wrap font-sans text-[#172033] leading-relaxed">
                {composeFullDescription()}
              </pre>
            </div>
          </div>
        </section>
      )}

      {/* Stepper Footer Navigation */}
      <div className="flex items-center justify-between gap-4 pt-2">
        <button
          type="button"
          onClick={() => goToStep(Math.max(1, step - 1))}
          disabled={step === 1}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] transition-colors disabled:opacity-40"
        >
          <ChevronLeft className="w-4 h-4" />
          Back
        </button>

        {step < 5 ? (
          <button
            type="button"
            onClick={() => goToStep(step + 1)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium transition-colors"
          >
            Continue to {STEPS[step]?.title}
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleLaunch()}
            disabled={submitting || !geminiConfigured}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-sm font-medium transition-colors whitespace-nowrap disabled:opacity-50"
          >
            <Play className="w-4 h-4" />
            {submitting ? 'Launching Pipeline...' : 'Run Multi-Agent Analysis'}
          </button>
        )}
      </div>
    </div>
  );
}
