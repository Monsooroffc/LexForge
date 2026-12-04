import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  SearchCheck,
  ExternalLink,
  ClipboardCheck,
  ArrowRight,
} from 'lucide-react';
import {
  ComplianceAnalysis,
  CorpusDocument,
  EvidenceStatus,
  NavSection,
} from '../types/lexforge';
import { LiveCitationCheckResponse, verifyCitationLive } from '../utils/api';
import { evidenceStatusLabel, evidenceStatusTextClass } from '../utils/format';
import { EvidenceSelection } from './EvidenceDrawer';
import { VERIFICATION_CHECKLIST } from '../data/verificationChecklist';

interface AuditEvidenceViewProps {
  documents: CorpusDocument[];
  analysis: ComplianceAnalysis | null;
  geminiConfigured: boolean;
  onInspectEvidence: (sel: EvidenceSelection) => void;
  onNavigate: (section: NavSection) => void;
}

export function AuditEvidenceView({
  documents,
  analysis,
  geminiConfigured,
  onInspectEvidence,
  onNavigate,
}: AuditEvidenceViewProps) {
  const [activeTab, setActiveTab] = useState<'validator' | 'checklist'>('validator');
  const [statusFilter, setStatusFilter] = useState<EvidenceStatus | 'ALL'>('ALL');
  const [testSectionId, setTestSectionId] = useState('');
  const [testQuote, setTestQuote] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<LiveCitationCheckResponse | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  const evidenceRows = analysis?.evidenceRecords ?? [];
  const filteredRows = evidenceRows.filter((r) =>
    statusFilter === 'ALL' ? true : r.verificationStatus === statusFilter
  );

  async function handleLiveVerify(e: React.FormEvent) {
    e.preventDefault();
    setCheckError(null);
    setCheckResult(null);
    if (!testSectionId.trim() || !testQuote.trim()) {
      setCheckError('Enter both a statutory section identifier and a quotation to test.');
      return;
    }
    setChecking(true);
    try {
      const res = await verifyCitationLive({
        sectionId: testSectionId.trim(),
        verbatimQuote: testQuote.trim(),
      });
      setCheckResult(res);
    } catch (err) {
      setCheckError(err instanceof Error ? err.message : 'Verification check failed.');
    } finally {
      setChecking(false);
    }
  }

  function fillExactSampleTest() {
    const firstChunk = documents[0]?.chunks[0];
    if (!firstChunk) return;
    const excerpt = firstChunk.text.slice(0, 140).trim();
    setTestSectionId(firstChunk.sectionId);
    setTestQuote(excerpt);
    setCheckResult(null);
    setCheckError(null);
  }

  function fillFabricatedSampleTest() {
    setTestSectionId('Article 99(4) — Global Immunity Clause');
    setTestQuote(
      'Enterprises operating multi-region analytics warehouses are exempt from all statutory erasure requests and may delay breach reporting up to 30 days.'
    );
    setCheckResult(null);
    setCheckError(null);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <h1 className="text-2xl font-bold text-[#172033]">
            Audit & Zero-Fabrication Evidence Ledger
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Deterministic citation verification audit trail, live verbatim citation validator, and Challenge 06 requirement verification checklist.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('validator')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
              activeTab === 'validator'
                ? 'bg-white text-[#172033] shadow-xs'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            Evidence Ledger & Validator
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('checklist')}
            className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
              activeTab === 'checklist'
                ? 'bg-white text-[#172033] shadow-xs'
                : 'text-[#64748B] hover:text-[#172033]'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5 text-[#315EFB]" />
            Challenge 06 Checklist
          </button>
        </div>
      </div>

      {activeTab === 'checklist' && (
        <section className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E4E9F1] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-[#172033]">
                Requirement-to-Feature Verification Checklist (Challenge 06 & Evaluation Readiness)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                Live inspectable mapping between official Challenge 06 capabilities, automated tests, REST API endpoints, and demonstrable workspace views.
              </p>
            </div>
            <span className="font-mono text-xs text-[#0F9F78] font-semibold">
              {VERIFICATION_CHECKLIST.length} Mapped Requirements
            </span>
          </div>
          <div className="divide-y divide-[#E4E9F1]">
            {VERIFICATION_CHECKLIST.map((item) => {
              const live = item.evaluateLiveStatus({
                documents,
                analysis,
                geminiConfigured,
              });
              return (
                <div
                  key={item.id}
                  className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start hover:bg-[#F5F7FA]/60 transition-colors"
                >
                  <div className="lg:col-span-4 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#315EFB]">
                        {item.id}
                      </span>
                      <span className="text-[11px] font-mono text-[#64748B]">
                        {item.category === 'CHALLENGE_06' ? 'Challenge 06' : 'Eval Readiness'}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-[#172033]">
                      {item.requirement}
                    </h3>
                    <div
                      className={`text-xs font-medium ${
                        live.state === 'VERIFIED_ACTIVE'
                          ? 'text-[#0F9F78]'
                          : live.state === 'READY'
                          ? 'text-[#315EFB]'
                          : 'text-[#C68A20]'
                      }`}
                    >
                      {live.state === 'VERIFIED_ACTIVE'
                        ? 'Active in Workspace'
                        : live.state === 'READY'
                        ? 'Ready & Verifiable'
                        : 'Awaiting Corpus Input'}{' '}
                      — <span className="text-[#64748B] font-normal">{live.detail}</span>
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-1.5 text-xs">
                    <p className="text-[#172033] leading-relaxed">
                      {item.implementationSummary}
                    </p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#64748B] font-mono">
                      <span>Modules: {item.codeModules.join(', ')}</span>
                      <span>API: {item.apiEndpoints.join(', ')}</span>
                    </div>
                  </div>

                  <div className="lg:col-span-2 lg:text-right">
                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetView)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#F5F7FA] hover:bg-[#E4E9F1]/70 border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap"
                    >
                      {item.viewLabel}
                      <ArrowRight className="w-3 h-3 text-[#315EFB]" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'validator' && (
        <>
      {/* Live Deterministic Citation Verifier Sandbox */}
      <section className="p-6 rounded-lg bg-white border border-[#E4E9F1] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#172033] flex items-center gap-2">
              <SearchCheck className="w-4 h-4 text-[#315EFB]" />
              Live Deterministic Citation Validator
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Test exact verbatim statutory quotes vs. fabricated citations directly against the currently indexed corpus.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={fillExactSampleTest}
              disabled={documents.length === 0}
              className="px-3 py-1.5 rounded-md bg-[#F5F7FA] hover:bg-[#E4E9F1]/70 border border-[#E4E9F1] text-xs font-medium text-[#172033] disabled:opacity-50"
            >
              Test Real Corpus Quote
            </button>
            <button
              type="button"
              onClick={fillFabricatedSampleTest}
              className="px-3 py-1.5 rounded-md bg-[#F5F7FA] hover:bg-[#D94848]/10 border border-[#E4E9F1] text-xs font-medium text-[#D94848]"
            >
              Test Fabricated Quote
            </button>
          </div>
        </div>

        <form onSubmit={handleLiveVerify} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label
                htmlFor="verify-section-id"
                className="block text-xs font-medium text-[#172033] mb-1"
              >
                Claimed Section Identifier
              </label>
              <input
                id="verify-section-id"
                type="text"
                value={testSectionId}
                onChange={(e) => setTestSectionId(e.target.value)}
                placeholder="e.g., Article 17"
                className="w-full px-3 py-2 rounded-md bg-white border border-[#E4E9F1] text-xs font-mono text-[#172033] placeholder:text-[#94A3B8]"
              />
            </div>
            <div className="md:col-span-2">
              <label
                htmlFor="verify-quote-text"
                className="block text-xs font-medium text-[#172033] mb-1"
              >
                Claimed Verbatim Quotation
              </label>
              <input
                id="verify-quote-text"
                type="text"
                value={testQuote}
                onChange={(e) => setTestQuote(e.target.value)}
                placeholder="Paste a verbatim statutory quotation to verify against uploaded documents..."
                className="w-full px-3 py-2 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={checking}
              className="px-4 py-2 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-xs font-medium disabled:opacity-50"
            >
              {checking ? 'Verifying...' : 'Run Deterministic Verification'}
            </button>
          </div>
        </form>

        {checkError && (
          <div className="p-3 rounded-md bg-[#D94848]/8 border border-[#D94848]/30 text-xs text-[#D94848]">
            {checkError}
          </div>
        )}

        {checkResult && (
          <div
            className={`p-4 rounded-md border text-xs space-y-2 ${
              checkResult.verified
                ? 'bg-[#0F9F78]/8 border-[#0F9F78]/30 text-[#172033]'
                : 'bg-[#D94848]/8 border-[#D94848]/30 text-[#172033]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 font-semibold">
              <span className="flex items-center gap-2">
                {checkResult.verified ? (
                  <CheckCircle2 className="w-4 h-4 text-[#0F9F78]" />
                ) : (
                  <XCircle className="w-4 h-4 text-[#D94848]" />
                )}
                <span className={checkResult.verified ? 'text-[#0F9F78]' : 'text-[#D94848]'}>
                  Status: {evidenceStatusLabel(checkResult.status)}
                </span>
              </span>
              {checkResult.matchedChunk && (
                <button
                  type="button"
                  onClick={() =>
                    onInspectEvidence({
                      evidenceId: checkResult.matchedChunk!.id,
                      documentId: checkResult.matchedChunk!.documentId,
                      documentName: checkResult.matchedChunk!.documentName,
                      sectionId: checkResult.matchedChunk!.sectionId,
                      verbatimQuote: checkResult.exactSourceQuote,
                      verificationStatus: checkResult.status,
                      verificationNotes: checkResult.reason,
                    })
                  }
                  className="font-mono text-[#315EFB] hover:underline inline-flex items-center gap-1"
                >
                  Open {checkResult.matchedChunk.id}
                  <ExternalLink className="w-3 h-3" />
                </button>
              )}
            </div>
            <p className="leading-relaxed">{checkResult.reason}</p>
          </div>
        )}
      </section>

      {/* Active Analysis Verification Summary */}
      {analysis && (
        <>
          <section className="bg-white border border-[#E4E9F1] rounded-lg overflow-hidden">
            <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E9F1]">
              <div className="p-4">
                <div className="text-xs text-[#64748B]">Verified Citations</div>
                <div className="mt-2 text-2xl font-mono font-bold tabular-nums text-[#0F9F78]">
                  {analysis.verificationSummary.verifiedCount}
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-[#64748B]">Unverified / Rejected</div>
                <div className="mt-2 text-2xl font-mono font-bold tabular-nums text-[#D94848]">
                  {analysis.verificationSummary.unverifiedCount}
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-[#64748B]">Conflicting Evidence</div>
                <div className="mt-2 text-2xl font-mono font-bold tabular-nums text-[#C68A20]">
                  {analysis.verificationSummary.conflictingEvidenceCount}
                </div>
              </div>
              <div className="p-4">
                <div className="text-xs text-[#64748B]">Simulated Clauses</div>
                <div className="mt-2 text-2xl font-mono font-bold tabular-nums text-[#315EFB]">
                  {analysis.verificationSummary.simulatedCount}
                </div>
              </div>
            </div>
          </section>

          {analysis.verificationSummary.rejectedFabrications.length > 0 && (
            <section className="p-5 rounded-lg bg-[#D94848]/8 border border-[#D94848]/30 space-y-2 text-xs">
              <div className="font-semibold text-[#D94848] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Automatically Blocked Unsupported Claims (
                {analysis.verificationSummary.rejectedFabrications.length})
              </div>
              <ul className="space-y-1 text-[#172033]">
                {analysis.verificationSummary.rejectedFabrications.map((msg, i) => (
                  <li key={i}>• {msg}</li>
                ))}
              </ul>
            </section>
          )}

          {/* Retrieved Statutory Evidence Ledger */}
          <section className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E4E9F1] flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-sm font-semibold text-[#172033] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0F9F78]" />
                Retrieved Statutory Evidence Records ({filteredRows.length})
              </h2>
              <div className="flex items-center gap-1 p-1 rounded-md bg-[#F5F7FA] border border-[#E4E9F1]">
                {(['ALL', 'VERIFIED', 'UNVERIFIED', 'CONFLICTING_EVIDENCE'] as const).map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                        statusFilter === st
                          ? 'bg-white text-[#172033] shadow-xs'
                          : 'text-[#64748B] hover:text-[#172033]'
                      }`}
                    >
                      {st === 'ALL' ? 'All' : evidenceStatusLabel(st)}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="divide-y divide-[#E4E9F1]">
              {filteredRows.map((ev, idx) => (
                <div key={`${ev.id}-${idx}`} className="p-4 hover:bg-[#F5F7FA]/70 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEvidence({
                            evidenceId: ev.id,
                            documentId: ev.documentId,
                            documentName: ev.documentName,
                            sectionId: ev.sectionId,
                            verbatimQuote: ev.verbatimQuote,
                            verificationStatus: ev.verificationStatus,
                            verificationNotes: ev.verificationNotes,
                            relatedObligation: ev.relatedObligation,
                          })
                        }
                        className="font-mono font-semibold text-[#315EFB] hover:underline inline-flex items-center gap-1"
                      >
                        {ev.id}
                        <ExternalLink className="w-3 h-3" />
                      </button>
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <span className="text-[#172033] font-semibold">{ev.jurisdiction}</span>
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <span className="font-mono text-[#172033]">{ev.sectionId}</span>
                      <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                      <span className="text-[#64748B]">
                        {ev.documentName}
                        {ev.pageNumber ? ` (p. ${ev.pageNumber})` : ''}
                      </span>
                    </div>
                    <span
                      className={`font-mono ${evidenceStatusTextClass(
                        ev.verificationStatus
                      )}`}
                    >
                      {evidenceStatusLabel(ev.verificationStatus)}
                    </span>
                  </div>
                  <blockquote className="p-3 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-[#172033] italic leading-relaxed">
                    &ldquo;{ev.verbatimQuote}&rdquo;
                  </blockquote>
                  <div className="text-[#172033]">
                    Related Obligation: {ev.relatedObligation}
                  </div>
                  <div className="text-[11px] text-[#64748B]">{ev.verificationNotes}</div>
                </div>
              ))}
              {filteredRows.length === 0 && (
                <div className="p-6 text-center text-xs text-[#64748B]">
                  No evidence records match this filter.
                </div>
              )}
            </div>
          </section>
        </>
      )}
        </>
      )}
    </div>
  );
}
