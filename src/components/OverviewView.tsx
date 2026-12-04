import React from 'react';
import {
  ArrowRight,
  FileUp,
  Play,
  AlertTriangle,
  BookOpen,
  RotateCcw,
  CheckCircle2,
  Clock,
  XCircle,
  Loader2,
} from 'lucide-react';
import {
  ComplianceAnalysis,
  CorpusDocument,
  NavSection,
} from '../types/lexforge';
import {
  classificationTextClass,
  formatClassificationLabel,
  formatDateTime,
  severityTextClass,
} from '../utils/format';
import { AnimatedNumber } from './ui/MotionPrimitives';

interface OverviewViewProps {
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
  activeAnalysis: ComplianceAnalysis | null;
  storageMode: 'local-file' | 'ephemeral-memory';
  storageNotice: string;
  modelName: string;
  fallbackModelName: string;
  geminiConfigured: boolean;
  loadingSample: boolean;
  hasBrowserBackup: boolean;
  restoringBackup: boolean;
  onNavigate: (section: NavSection) => void;
  onSelectAnalysis: (id: string) => void;
  onLoadSampleCorpus: () => Promise<void>;
  onRestoreBackup: () => Promise<void>;
}

export function OverviewView({
  documents,
  analyses,
  activeAnalysis,
  storageMode,
  storageNotice,
  modelName,
  fallbackModelName,
  geminiConfigured,
  loadingSample,
  hasBrowserBackup,
  restoringBackup,
  onNavigate,
  onSelectAnalysis,
  onLoadSampleCorpus,
  onRestoreBackup,
}: OverviewViewProps) {
  const totalIndexedChunks = documents.reduce((acc, d) => acc + d.chunks.length, 0);
  const verifiedClaims = analyses.reduce(
    (acc, a) => acc + a.verificationSummary.verifiedCount,
    0
  );
  const unverifiedClaims = analyses.reduce(
    (acc, a) => acc + a.verificationSummary.unverifiedCount,
    0
  );
  const conflictingEvidence = analyses.reduce(
    (acc, a) => acc + a.verificationSummary.conflictingEvidenceCount,
    0
  );
  const regulatoryConflicts = analyses.reduce(
    (acc, a) =>
      acc +
      a.conflicts.filter(
        (c) =>
          c.classification === 'DIRECT_CONFLICT' ||
          c.classification === 'CONDITIONAL_CONFLICT'
      ).length,
    0
  );
  const jurisdictionsAnalyzed = new Set(
    analyses.flatMap((a) => a.jurisdictions)
  ).size;
  const pendingReassessments = analyses.reduce(
    (acc, a) => acc + a.pendingReassessments,
    0
  );

  const totalClaimsChecked = verifiedClaims + unverifiedClaims + conflictingEvidence;
  const verifiedPct =
    totalClaimsChecked > 0
      ? Math.round((verifiedClaims / totalClaimsChecked) * 100)
      : 0;

  const recentConflicts = analyses
    .flatMap((a) =>
      a.conflicts.map((c) => ({
        ...c,
        analysisId: a.id,
        featureTitle: a.featureTitle,
      }))
    )
    .slice(0, 4);

  const recentAmendments = analyses
    .flatMap((a) =>
      a.amendments.map((sim) => ({
        ...sim,
        analysisId: a.id,
        featureTitle: a.featureTitle,
      }))
    )
    .slice(0, 3);

  const latestAgentLogs = activeAnalysis?.agentLogs ?? [];

  return (
    <div className="space-y-8">
      {/* Top Executive Command Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-[#E4E9F1]">
        <div className="max-w-2xl">
          <div className="text-xs font-medium text-[#315EFB]">
            LEXFORGE · Where Laws Collide, Intelligence Resolves.
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-[#172033]">
            Cross-Jurisdictional Regulatory Intelligence
          </h1>
          <p className="mt-2 text-sm text-[#64748B] leading-relaxed">
            Verify statutory obligations verbatim against your uploaded legal corpus, expose two-sided regulatory conflicts, and engineer evidence-traced technical architectures.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {documents.length === 0 && (
            <button
              type="button"
              onClick={() => void onLoadSampleCorpus()}
              disabled={loadingSample}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-[#172033] text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <BookOpen className="w-4 h-4 text-[#64748B]" />
              {loadingSample ? 'Loading Sample...' : 'Load Sample Corpus'}
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('new-analysis')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" />
            New Analysis
          </button>
        </div>
      </section>

      {/* Alerts: Missing Gemini key or Ephemeral restore prompt */}
      {!geminiConfigured && (
        <div className="p-4 rounded-lg bg-white border border-[#C68A20]/40 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-[#C68A20] shrink-0 mt-0.5" />
          <div className="text-sm text-[#172033]">
            <span className="font-semibold">Server API key not configured:</span>{' '}
            Document ingestion and deterministic citation checks are active. Set{' '}
            <code className="font-mono text-xs bg-[#F5F7FA] px-1.5 py-0.5 rounded border border-[#E4E9F1]">
              GEMINI_API_KEY
            </code>{' '}
            on the server to execute live multi-agent analyses.
          </div>
        </div>
      )}

      {hasBrowserBackup && documents.length === 0 && analyses.length === 0 && (
        <div className="p-4 rounded-lg bg-white border border-[#315EFB]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-sm text-[#172033]">
            <span className="font-semibold">Browser workspace backup detected:</span>{' '}
            Server storage is currently empty. Restore your previously indexed legal documents and analyses from your browser snapshot.
          </div>
          <button
            type="button"
            onClick={() => void onRestoreBackup()}
            disabled={restoringBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            {restoringBackup ? 'Restoring...' : 'Restore Snapshot'}
          </button>
        </div>
      )}

      {/* Sophisticated Unified KPI Strip (Single Elevated Band, Zero Card Clones) */}
      <section
        aria-label="Workspace Metrics"
        className="bg-white border border-[#E4E9F1] rounded-lg overflow-hidden"
      >
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 divide-y md:divide-y-0 md:divide-x divide-[#E4E9F1]">
          {[
            {
              label: 'Legal documents indexed',
              value: documents.length,
              sub: `${totalIndexedChunks} statutory chunks`,
              tone: 'text-[#172033]',
            },
            {
              label: 'Verified claims',
              value: verifiedClaims,
              sub: totalClaimsChecked > 0 ? `${verifiedPct}% verification rate` : 'Verbatim checked',
              tone: verifiedClaims > 0 ? 'text-[#0F9F78]' : 'text-[#172033]',
            },
            {
              label: 'Unverified claims',
              value: unverifiedClaims,
              sub: 'Rejected or unsupported',
              tone: unverifiedClaims > 0 ? 'text-[#D94848]' : 'text-[#172033]',
            },
            {
              label: 'Regulatory conflicts',
              value: regulatoryConflicts,
              sub: 'Direct & conditional',
              tone: regulatoryConflicts > 0 ? 'text-[#D94848]' : 'text-[#172033]',
            },
            {
              label: 'Jurisdictions analyzed',
              value: jurisdictionsAnalyzed,
              sub: 'Cross-border scope',
              tone: 'text-[#172033]',
            },
            {
              label: 'Pending reassessments',
              value: pendingReassessments,
              sub: 'Amendment review items',
              tone: pendingReassessments > 0 ? 'text-[#C68A20]' : 'text-[#172033]',
            },
          ].map((kpi) => (
            <div key={kpi.label} className="p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-[#64748B]">
                {kpi.label}
              </span>
              <div className={`mt-3 text-3xl font-bold font-mono ${kpi.tone}`}>
                <AnimatedNumber value={kpi.value} />
              </div>
              <span className="mt-1.5 text-xs text-[#64748B] font-mono tabular-nums">
                {kpi.sub}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Main Command Center Grid (6 Focused Panels) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN (8 cols): Recent Analysis Activity + Recent Conflicts + Amendment Monitoring */}
        <div className="lg:col-span-8 space-y-6">
          {/* 1. Recent Analysis Activity */}
          <section className="bg-white border border-[#E4E9F1] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E9F1] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#172033]">
                  Recent Analysis Activity
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Versioned compliance runs grounded strictly in your uploaded corpus
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('new-analysis')}
                className="text-xs font-medium text-[#315EFB] hover:text-[#254EDB] whitespace-nowrap"
              >
                Start analysis
              </button>
            </div>

            {analyses.length === 0 ? (
              <div className="px-6 py-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#172033]">
                    No compliance analyses executed yet
                  </p>
                  <p className="mt-1 text-xs text-[#64748B] max-w-md leading-relaxed">
                    {documents.length === 0
                      ? 'Upload official PDF, DOCX, or TXT legal statutes first, then launch the guided 5-step analysis workflow.'
                      : `${documents.length} legal document(s) indexed and ready. Launch your first cross-jurisdictional analysis.`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(documents.length === 0 ? 'legal-corpus' : 'new-analysis')
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#111827] hover:bg-[#1F2937] text-white text-xs font-medium whitespace-nowrap shrink-0"
                >
                  {documents.length === 0 ? (
                    <>
                      <FileUp className="w-3.5 h-3.5" />
                      Upload Legal Corpus
                    </>
                  ) : (
                    <>
                      Configure Analysis
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#E4E9F1]">
                {analyses.slice(0, 5).map((a) => {
                  const isSelected = activeAnalysis?.id === a.id;
                  const directCount = a.conflicts.filter(
                    (c) =>
                      c.classification === 'DIRECT_CONFLICT' ||
                      c.classification === 'CONDITIONAL_CONFLICT'
                  ).length;
                  return (
                    <div
                      key={a.id}
                      className={`px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isSelected ? 'bg-[#F5F7FA]/75' : 'hover:bg-[#F5F7FA]/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <button
                          type="button"
                          onClick={() => onSelectAnalysis(a.id)}
                          className="text-left text-sm font-semibold text-[#172033] hover:text-[#315EFB] transition-colors truncate block max-w-full"
                        >
                          {a.featureTitle}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64748B]">
                          <span className="font-mono tabular-nums text-[#172033]">
                            v{a.version}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{a.jurisdictions.join(', ')}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {a.obligations.length} obligations
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#D94848]">
                            {directCount} conflict(s)
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatDateTime(a.updatedAt)}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 shrink-0 text-xs">
                        <span
                          className={
                            a.status === 'COMPLETED'
                              ? 'text-[#0F9F78] font-medium'
                              : a.status === 'RUNNING'
                              ? 'text-[#315EFB] font-medium'
                              : 'text-[#D94848] font-medium'
                          }
                        >
                          {a.status === 'COMPLETED'
                            ? 'Completed'
                            : a.status === 'RUNNING'
                            ? 'Running'
                            : 'Failed'}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectAnalysis(a.id);
                            onNavigate('conflict-matrix');
                          }}
                          className="font-medium text-[#315EFB] hover:text-[#254EDB] whitespace-nowrap"
                        >
                          Inspect Matrix
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 4. Recent Regulatory Conflicts */}
          <section className="bg-white border border-[#E4E9F1] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E9F1] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#172033]">
                  Recent Regulatory Conflicts
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Two-sided statutory incompatibilities detected across jurisdictions
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('conflict-matrix')}
                className="text-xs font-medium text-[#315EFB] hover:text-[#254EDB] whitespace-nowrap"
              >
                Open Matrix
              </button>
            </div>

            {recentConflicts.length === 0 ? (
              <div className="px-6 py-8 text-xs text-[#64748B]">
                No regulatory conflicts recorded yet. Run a multi-jurisdictional analysis to generate an evidence-backed conflict matrix.
              </div>
            ) : (
              <div className="divide-y divide-[#E4E9F1]">
                {recentConflicts.map((c) => (
                  <div
                    key={`${c.analysisId}-${c.id}`}
                    className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs hover:bg-[#F5F7FA]/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-[#315EFB]">
                          {c.id}
                        </span>
                        <span className={classificationTextClass(c.classification)}>
                          {formatClassificationLabel(c.classification)}
                        </span>
                        <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span className="text-[#172033] font-medium">
                          {c.jurisdictionA} ({c.sectionA}) vs. {c.jurisdictionB} ({c.sectionB})
                        </span>
                      </div>
                      <p className="mt-1 text-[#64748B] truncate max-w-2xl">
                        {c.incompatibilityExplanation}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className={severityTextClass(c.severity)}>{c.severity}</span>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectAnalysis(c.analysisId);
                          onNavigate('conflict-matrix');
                        }}
                        className="text-[#315EFB] hover:underline whitespace-nowrap"
                      >
                        Review
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 5. Amendment Monitoring */}
          <section className="bg-white border border-[#E4E9F1] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#E4E9F1] flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#172033]">
                  Amendment Monitoring
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Isolated hypothetical regulatory amendments and reassessment impact
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('amendment-simulator')}
                className="text-xs font-medium text-[#315EFB] hover:text-[#254EDB] whitespace-nowrap"
              >
                Open Simulator
              </button>
            </div>

            {recentAmendments.length === 0 ? (
              <div className="px-6 py-8 text-xs text-[#64748B]">
                No regulatory amendments simulated yet. Inject a hypothetical statutory clause in Amendment Simulator to calculate Compliance Blast-Radius.
              </div>
            ) : (
              <div className="divide-y divide-[#E4E9F1]">
                {recentAmendments.map((sim) => (
                  <div
                    key={sim.id}
                    className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-semibold text-[#C68A20]">
                          SIMULATED
                        </span>
                        <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span className="font-medium text-[#172033]">
                          {sim.simulatedJurisdiction} — {sim.hypotheticalSectionLabel}
                        </span>
                        <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                        <span className="font-mono text-[#64748B]">v{sim.versionNumber}</span>
                      </div>
                      <p className="mt-1 text-[#64748B] truncate max-w-2xl">
                        {sim.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onSelectAnalysis(sim.analysisId);
                        onNavigate('amendment-simulator');
                      }}
                      className="text-[#315EFB] hover:underline whitespace-nowrap shrink-0"
                    >
                      View Diff
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN (4 cols): Verification Health + Multi-Agent Pipeline + Quick Actions */}
        <div className="lg:col-span-4 space-y-6">
          {/* 2. Evidence Verification Health */}
          <section className="bg-white border border-[#E4E9F1] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#172033]">
                Evidence Verification Health
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('audit-evidence')}
                className="text-xs font-medium text-[#315EFB] hover:underline"
              >
                Trust Center
              </button>
            </div>

            {totalClaimsChecked === 0 ? (
              <p className="text-xs text-[#64748B] leading-relaxed">
                Zero claims evaluated. Once an analysis executes, deterministic verbatim checks will plot Verified, Conflicting, and Rejected proportions here.
              </p>
            ) : (
              <>
                <div className="flex items-baseline justify-between">
                  <span className="text-2xl font-bold font-mono tabular-nums text-[#0F9F78]">
                    {verifiedPct}%
                  </span>
                  <span className="text-xs font-mono tabular-nums text-[#64748B]">
                    {verifiedClaims} / {totalClaimsChecked} claims verified
                  </span>
                </div>
                <div
                  className="h-2 w-full rounded-full bg-[#F5F7FA] overflow-hidden flex"
                  aria-label="Citation verification distribution"
                >
                  <div
                    style={{ width: `${(verifiedClaims / totalClaimsChecked) * 100}%` }}
                    className="bg-[#0F9F78] h-full"
                  />
                  <div
                    style={{ width: `${(conflictingEvidence / totalClaimsChecked) * 100}%` }}
                    className="bg-[#C68A20] h-full"
                  />
                  <div
                    style={{ width: `${(unverifiedClaims / totalClaimsChecked) * 100}%` }}
                    className="bg-[#D94848] h-full"
                  />
                </div>
                <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] font-mono tabular-nums">
                  <div>
                    <div className="text-[#0F9F78] font-medium">Verified</div>
                    <div className="text-[#172033]">{verifiedClaims}</div>
                  </div>
                  <div>
                    <div className="text-[#C68A20] font-medium">Conflicting</div>
                    <div className="text-[#172033]">{conflictingEvidence}</div>
                  </div>
                  <div>
                    <div className="text-[#D94848] font-medium">Unverified</div>
                    <div className="text-[#172033]">{unverifiedClaims}</div>
                  </div>
                </div>
              </>
            )}
          </section>

          {/* 3. Multi-Agent Pipeline Status */}
          <section className="bg-white border border-[#E4E9F1] rounded-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#172033]">
                Multi-Agent Pipeline Status
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('agent-activity')}
                className="text-xs font-medium text-[#315EFB] hover:underline"
              >
                Inspect
              </button>
            </div>

            {latestAgentLogs.length === 0 ? (
              <ol className="space-y-2.5 text-xs text-[#64748B]">
                {[
                  '01 Legal Researcher',
                  '02 Obligation Extractor',
                  '03 Conflict Detector',
                  '04 Architecture Engineer',
                  '05 Amendment Monitor',
                ].map((label) => (
                  <li key={label} className="flex items-center justify-between">
                    <span>{label}</span>
                    <span className="font-mono text-[11px] text-[#94A3B8]">Standby</span>
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="space-y-2.5 text-xs">
                {latestAgentLogs.map((agent) => (
                  <li
                    key={agent.agentId}
                    className="flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-2 text-[#172033] truncate">
                      {agent.status === 'COMPLETED' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#0F9F78] shrink-0" />
                      ) : agent.status === 'RUNNING' ? (
                        <Loader2 className="w-3.5 h-3.5 text-[#315EFB] animate-spin shrink-0" />
                      ) : agent.status === 'FAILED' ? (
                        <XCircle className="w-3.5 h-3.5 text-[#D94848] shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-[#94A3B8] shrink-0" />
                      )}
                      <span className="truncate">{agent.name}</span>
                    </span>
                    <span
                      className={`font-mono text-[11px] shrink-0 ${
                        agent.status === 'COMPLETED'
                          ? 'text-[#0F9F78]'
                          : agent.status === 'RUNNING'
                          ? 'text-[#315EFB]'
                          : agent.status === 'FAILED'
                          ? 'text-[#D94848]'
                          : 'text-[#64748B]'
                      }`}
                    >
                      {agent.status === 'IDLE' ? 'Standby' : agent.status}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>

          {/* 6. Quick Actions & Runtime Configuration Disclosure */}
          <section className="bg-white border border-[#E4E9F1] rounded-lg p-5 space-y-4">
            <h2 className="text-sm font-semibold text-[#172033]">Quick Actions</h2>
            <div className="divide-y divide-[#E4E9F1] text-xs">
              {[
                { label: 'Upload or search Legal Corpus', target: 'legal-corpus' as NavSection },
                { label: 'Explore Regulatory Conflict Graph', target: 'conflict-graph' as NavSection },
                { label: 'Inspect Architecture & Rights Engine', target: 'architecture' as NavSection },
                { label: 'Review Policy Specifications', target: 'policy-spec' as NavSection },
                { label: 'Validate a quotation in Trust Center', target: 'audit-evidence' as NavSection },
              ].map((item) => (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="w-full py-2.5 flex items-center justify-between text-left text-[#172033] hover:text-[#315EFB] transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                </button>
              ))}
            </div>

            <div className="pt-3 border-t border-[#E4E9F1] space-y-1.5 text-[11px] text-[#64748B]">
              <div>
                Server model:{' '}
                <span className="font-mono text-[#172033]">{modelName}</span>
                {fallbackModelName && (
                  <span>
                    {' '}
                    (503 fallback:{' '}
                    <span className="font-mono text-[#172033]">{fallbackModelName}</span>)
                  </span>
                )}
              </div>
              <div>
                Storage:{' '}
                <span className="font-mono text-[#172033]">
                  {storageMode === 'local-file' ? 'Local JSON + Browser Backup' : 'Demo Ephemeral Memory'}
                </span>
              </div>
              <p className="leading-relaxed">{storageNotice}</p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
