import React, { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  PlusCircle,
  BookOpen,
  Cpu,
  Table2,
  Network,
  Boxes,
  FileCheck2,
  GitCompare,
  ShieldCheck,
  Menu,
  X,
  Scale,
  AlertTriangle,
} from 'lucide-react';
import {
  ActiveRunState,
  ComplianceAnalysis,
  CorpusDocument,
  LEGAL_DISCLAIMER,
  NavSection,
} from './types/lexforge';
import {
  fetchWorkspaceState,
  launchMultiAgentAnalysis,
  loadIllustrativeSampleCorpus,
  pollRunStatus,
  restoreWorkspaceSnapshot,
} from './utils/api';
import { OverviewView } from './components/OverviewView';
import { LegalCorpusView } from './components/LegalCorpusView';
import { NewAnalysisView } from './components/NewAnalysisView';
import { MultiAgentActivityView } from './components/MultiAgentActivityView';
import { ConflictMatrixView } from './components/ConflictMatrixView';
import { ConflictGraphView } from './components/ConflictGraphView';
import { ArchitectureDesignerView } from './components/ArchitectureDesignerView';
import { PolicySpecView } from './components/PolicySpecView';
import { AmendmentSimulatorView } from './components/AmendmentSimulatorView';
import { AuditEvidenceView } from './components/AuditEvidenceView';
import { EvidenceDrawer, EvidenceSelection } from './components/EvidenceDrawer';
import { PageTransition } from './components/ui/MotionPrimitives';

const BACKUP_STORAGE_KEY = 'lexforge_workspace_backup_v1';

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'new-analysis', label: 'New Analysis', icon: PlusCircle },
  { id: 'legal-corpus', label: 'Legal Corpus', icon: BookOpen },
  { id: 'agent-activity', label: 'Multi-Agent Activity', icon: Cpu },
  { id: 'conflict-matrix', label: 'Conflict Matrix', icon: Table2 },
  { id: 'conflict-graph', label: 'Conflict Graph', icon: Network },
  { id: 'architecture', label: 'Architecture Designer', icon: Boxes },
  { id: 'policy-spec', label: 'Policy Specifications', icon: FileCheck2 },
  { id: 'amendment-simulator', label: 'Amendment Simulator', icon: GitCompare },
  { id: 'audit-evidence', label: 'Audit & Evidence', icon: ShieldCheck },
];

function readBrowserBackup(): {
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
} | null {
  try {
    const raw = window.localStorage.getItem(BACKUP_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      documents?: unknown;
      analyses?: unknown;
    };
    const docs = Array.isArray(parsed.documents)
      ? (parsed.documents as CorpusDocument[])
      : [];
    const an = Array.isArray(parsed.analyses)
      ? (parsed.analyses as ComplianceAnalysis[])
      : [];
    if (docs.length === 0 && an.length === 0) return null;
    return { documents: docs, analyses: an };
  } catch {
    return null;
  }
}

export default function App() {
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [documents, setDocuments] = useState<CorpusDocument[]>([]);
  const [analyses, setAnalyses] = useState<ComplianceAnalysis[]>([]);
  const [activeAnalysisId, setActiveAnalysisId] = useState<string | null>(null);
  const [storageMode, setStorageMode] = useState<'local-file' | 'ephemeral-memory'>('local-file');
  const [storageNotice, setStorageNotice] = useState('');
  const [modelName, setModelName] = useState('gemini-3.1-flash-lite');
  const [fallbackModelName, setFallbackModelName] = useState('gemini-4-hydrogen');
  const [geminiConfigured, setGeminiConfigured] = useState(true);
  const [demoPresets, setDemoPresets] = useState<{
    feature: { title: string; description: string };
    amendment: {
      simulatedJurisdiction: string;
      hypotheticalSectionLabel: string;
      effectiveDate: string;
      clauseText: string;
    };
  } | null>(null);

  const [loadingInitial, setLoadingInitial] = useState(true);
  const [loadingSample, setLoadingSample] = useState(false);
  const [hasBrowserBackup, setHasBrowserBackup] = useState(false);
  const [restoringBackup, setRestoringBackup] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [activeRun, setActiveRun] = useState<ActiveRunState | null>(null);
  const [evidenceSelection, setEvidenceSelection] =
    useState<EvidenceSelection | null>(null);

  const refreshState = useCallback(async () => {
    try {
      const data = await fetchWorkspaceState();
      setDocuments(data.documents);
      setAnalyses(data.analyses);
      setStorageMode(data.storageMode);
      setStorageNotice(data.storageNotice);
      setModelName(data.modelName);
      setFallbackModelName(data.fallbackModelName);
      setGeminiConfigured(data.geminiConfigured);
      setDemoPresets(data.demoPresets);
      setActiveAnalysisId((prev) => {
        if (prev && data.analyses.some((a) => a.id === prev)) return prev;
        return data.analyses[0]?.id ?? null;
      });
      setGlobalError(null);
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Unable to reach LexForge server.'
      );
    } finally {
      setLoadingInitial(false);
    }
  }, []);

  useEffect(() => {
    setHasBrowserBackup(readBrowserBackup() !== null);
    void refreshState();
  }, [refreshState]);

  // Keep a client-side snapshot backup when workspace has data
  useEffect(() => {
    if (documents.length === 0 && analyses.length === 0) return;
    try {
      window.localStorage.setItem(
        BACKUP_STORAGE_KEY,
        JSON.stringify({
          savedAt: new Date().toISOString(),
          documents,
          analyses,
        })
      );
      setHasBrowserBackup(true);
    } catch {
      // Ignore quota errors in private browsing
    }
  }, [documents, analyses]);

  // Poll live multi-agent orchestration status while a run is active
  useEffect(() => {
    if (!activeRun || activeRun.status !== 'RUNNING') return;
    let cancelled = false;
    const timer = setInterval(async () => {
      try {
        const res = await pollRunStatus(activeRun.runId);
        if (cancelled) return;
        setActiveRun(res.run);
        if (res.analysis) {
          setAnalyses((prev) => {
            const exists = prev.some((a) => a.id === res.analysis!.id);
            if (exists) {
              return prev.map((a) => (a.id === res.analysis!.id ? res.analysis! : a));
            }
            return [res.analysis!, ...prev];
          });
          setActiveAnalysisId(res.analysis.id);
        }
        if (res.run.status !== 'RUNNING') {
          void refreshState();
        }
      } catch {
        // Keep polling gracefully on transient network hiccups
      }
    }, 1500);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [activeRun, refreshState]);

  const activeAnalysis =
    analyses.find((a) => a.id === activeAnalysisId) ?? analyses[0] ?? null;

  async function handleLoadSampleCorpus() {
    setLoadingSample(true);
    setGlobalError(null);
    try {
      await loadIllustrativeSampleCorpus();
      await refreshState();
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Failed to load illustrative sample corpus.'
      );
    } finally {
      setLoadingSample(false);
    }
  }

  async function handleRestoreBackup() {
    const backup = readBrowserBackup();
    if (!backup) {
      setHasBrowserBackup(false);
      return;
    }
    setRestoringBackup(true);
    setGlobalError(null);
    try {
      const res = await restoreWorkspaceSnapshot(backup);
      setDocuments(res.documents);
      setAnalyses(res.analyses);
      if (res.analyses[0]) {
        setActiveAnalysisId(res.analyses[0].id);
      }
    } catch (err) {
      setGlobalError(
        err instanceof Error ? err.message : 'Failed to restore workspace snapshot.'
      );
    } finally {
      setRestoringBackup(false);
    }
  }

  async function handleLaunchAnalysis(payload: {
    featureTitle: string;
    featureDescription: string;
    jurisdictions: string[];
    documentIds: string[];
  }) {
    const { runId, analysisId } = await launchMultiAgentAnalysis(payload);
    setActiveAnalysisId(analysisId);
    setActiveRun({
      runId,
      type: 'ANALYSIS',
      analysisId,
      status: 'RUNNING',
      currentStage: 'Agent 01 (Legal Researcher): Retrieving statutory evidence...',
      agentLogs: [],
    });
    setActiveNav('agent-activity');
    await refreshState();
  }

  function handleAnalysisUpdated(updated: ComplianceAnalysis) {
    setAnalyses((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    setActiveAnalysisId(updated.id);
  }

  function navigateTo(section: NavSection) {
    setActiveNav(section);
    setMobileMenuOpen(false);
  }

  const activeNavMeta = NAV_ITEMS.find((i) => i.id === activeNav);

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#172033] flex">
      {/* Desktop Left Navigation Sidebar (Institutional Slate Rail) */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-[#111827] text-slate-100 border-r border-slate-800 sticky top-0 h-screen">
        <div className="px-5 py-5 border-b border-slate-800">
          <button
            type="button"
            onClick={() => navigateTo('overview')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="w-8 h-8 rounded-md bg-[#315EFB] flex items-center justify-center shrink-0">
              <Scale className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="font-bold text-base tracking-tight text-white leading-none">
                LEXFORGE
              </div>
              <div className="text-[11px] text-slate-400 mt-1">
                Regulatory Conflict Engine
              </div>
            </div>
          </button>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#315EFB] text-white'
                    : 'text-slate-300 hover:text-white hover:bg-white/8'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 text-[11px] text-slate-400 leading-relaxed">
          {LEGAL_DISCLAIMER}
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#111827]/50 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation"
        >
          <aside className="w-72 max-w-[85vw] bg-[#111827] text-slate-100 border-r border-slate-800 h-full flex flex-col">
            <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
              <span className="font-bold text-base text-white">LEXFORGE</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close Navigation Menu"
                className="p-2 rounded-md text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Mobile Primary Navigation" className="flex-1 overflow-y-auto p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeNav === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateTo(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 rounded-md text-sm font-medium ${
                      isActive
                        ? 'bg-[#315EFB] text-white'
                        : 'text-slate-300 hover:bg-white/8'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Clean Light Top Header Bar */}
        <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 bg-white/95 backdrop-blur border-b border-[#E4E9F1] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open Navigation Menu"
              className="lg:hidden p-2 -ml-2 rounded-md text-[#64748B] hover:text-[#172033]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#64748B] min-w-0">
              <span className="font-semibold text-[#172033] whitespace-nowrap">LexForge</span>
              <span aria-hidden="true">/</span>
              <span className="text-[#172033] font-medium truncate">{activeNavMeta?.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {analyses.length > 0 && (
              <select
                aria-label="Select active compliance analysis"
                value={activeAnalysis?.id ?? ''}
                onChange={(e) => setActiveAnalysisId(e.target.value)}
                className="hidden sm:block max-w-[240px] px-2.5 py-1.5 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs text-[#172033]"
              >
                {analyses.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.featureTitle} (v{a.version})
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => navigateTo('new-analysis')}
              className="px-3.5 py-1.5 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
            >
              New Analysis
            </button>
          </div>
        </header>

        {/* Main Workspace Canvas */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {globalError && (
            <div className="mb-6 p-4 rounded-lg bg-[#D94848]/8 border border-[#D94848]/30 text-xs text-[#D94848] flex items-center gap-2.5">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{globalError}</span>
            </div>
          )}

          {loadingInitial ? (
            <div className="space-y-4">
              <div className="h-8 w-72 rounded bg-[#E4E9F1] animate-pulse" />
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-24 rounded-lg bg-white border border-[#E4E9F1] animate-pulse"
                  />
                ))}
              </div>
            </div>
          ) : (
            <PageTransition pageKey={activeNav}>
              {activeNav === 'overview' && (
                <OverviewView
                  documents={documents}
                  analyses={analyses}
                  activeAnalysis={activeAnalysis}
                  storageMode={storageMode}
                  storageNotice={storageNotice}
                  modelName={modelName}
                  fallbackModelName={fallbackModelName}
                  geminiConfigured={geminiConfigured}
                  loadingSample={loadingSample}
                  hasBrowserBackup={hasBrowserBackup}
                  restoringBackup={restoringBackup}
                  onNavigate={navigateTo}
                  onSelectAnalysis={setActiveAnalysisId}
                  onLoadSampleCorpus={handleLoadSampleCorpus}
                  onRestoreBackup={handleRestoreBackup}
                />
              )}

              {activeNav === 'legal-corpus' && (
                <LegalCorpusView
                  documents={documents}
                  analyses={analyses}
                  loadingSample={loadingSample}
                  onCorpusChanged={refreshState}
                  onLoadSampleCorpus={handleLoadSampleCorpus}
                  onInspectEvidence={setEvidenceSelection}
                />
              )}

              {activeNav === 'new-analysis' && (
                <NewAnalysisView
                  documents={documents}
                  demoFeaturePreset={demoPresets?.feature ?? null}
                  geminiConfigured={geminiConfigured}
                  loadingSample={loadingSample}
                  onCorpusChanged={refreshState}
                  onLoadSampleCorpus={handleLoadSampleCorpus}
                  onLaunchAnalysis={handleLaunchAnalysis}
                  onNavigate={navigateTo}
                />
              )}

              {activeNav === 'agent-activity' && (
                <MultiAgentActivityView
                  analysis={activeAnalysis}
                  activeRun={activeRun}
                  onNavigate={navigateTo}
                  onInspectEvidence={setEvidenceSelection}
                />
              )}

              {activeNav === 'conflict-matrix' && (
                <ConflictMatrixView
                  analysis={activeAnalysis}
                  onNavigate={navigateTo}
                  onInspectEvidence={setEvidenceSelection}
                />
              )}

              {activeNav === 'conflict-graph' && (
                <ConflictGraphView
                  analysis={activeAnalysis}
                  onNavigate={navigateTo}
                  onInspectEvidence={setEvidenceSelection}
                />
              )}

              {activeNav === 'architecture' && (
                <ArchitectureDesignerView
                  analysis={activeAnalysis}
                  onNavigate={navigateTo}
                  onInspectEvidence={setEvidenceSelection}
                />
              )}

              {activeNav === 'policy-spec' && (
                <PolicySpecView
                  analysis={activeAnalysis}
                  onNavigate={navigateTo}
                  onInspectEvidence={setEvidenceSelection}
                />
              )}

              {activeNav === 'amendment-simulator' && (
                <AmendmentSimulatorView
                  analyses={analyses}
                  activeAnalysis={activeAnalysis}
                  demoAmendmentPreset={demoPresets?.amendment ?? null}
                  geminiConfigured={geminiConfigured}
                  onSelectAnalysis={setActiveAnalysisId}
                  onAnalysisUpdated={handleAnalysisUpdated}
                  onBaselineCreated={refreshState}
                  onNavigate={navigateTo}
                />
              )}

              {activeNav === 'audit-evidence' && (
                <AuditEvidenceView
                  documents={documents}
                  analysis={activeAnalysis}
                  geminiConfigured={geminiConfigured}
                  onInspectEvidence={setEvidenceSelection}
                  onNavigate={navigateTo}
                />
              )}
            </PageTransition>
          )}
        </main>

        {/* Quiet Legal Disclaimer Footer */}
        <footer className="mt-auto px-4 sm:px-6 lg:px-8 py-4 border-t border-[#E4E9F1] bg-white text-[11px] text-[#64748B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <span>{LEGAL_DISCLAIMER}</span>
          <span className="font-mono text-[#172033] whitespace-nowrap shrink-0">LexForge</span>
        </footer>
      </div>

      {/* Global Slide-Over Evidence Viewer Drawer */}
      <EvidenceDrawer
        selection={evidenceSelection}
        documents={documents}
        onClose={() => setEvidenceSelection(null)}
      />
    </div>
  );
}
