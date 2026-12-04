import React, { useState } from 'react';
import {
  AlertCircle,
  GitCompare,
  Sparkles,
  ShieldAlert,
  Play,
  History,
  ArrowRight,
  Radar,
  FlaskConical,
} from 'lucide-react';
import {
  AmendmentSimulation,
  ComplianceAnalysis,
  NavSection,
} from '../types/lexforge';
import { loadSimulatorTestBaseline, simulateAmendment } from '../utils/api';
import {
  classificationTextClass,
  formatClassificationLabel,
  formatDateTime,
  impactTagClass,
  impactTagLabel,
  severityTextClass,
} from '../utils/format';
import { EmptyWorkspaceState } from './ui/MotionPrimitives';

interface AmendmentSimulatorViewProps {
  analyses: ComplianceAnalysis[];
  activeAnalysis: ComplianceAnalysis | null;
  demoAmendmentPreset: {
    simulatedJurisdiction: string;
    hypotheticalSectionLabel: string;
    effectiveDate: string;
    clauseText: string;
  } | null;
  geminiConfigured: boolean;
  onSelectAnalysis: (id: string) => void;
  onAnalysisUpdated: (updated: ComplianceAnalysis) => void;
  onBaselineCreated: () => Promise<void>;
  onNavigate: (section: NavSection) => void;
}

export function AmendmentSimulatorView({
  analyses,
  activeAnalysis,
  demoAmendmentPreset,
  geminiConfigured,
  onSelectAnalysis,
  onAnalysisUpdated,
  onBaselineCreated,
  onNavigate,
}: AmendmentSimulatorViewProps) {
  const completedAnalyses = analyses.filter((a) => a.status === 'COMPLETED');
  const selectedAnalysis =
    (activeAnalysis && activeAnalysis.status === 'COMPLETED'
      ? activeAnalysis
      : completedAnalyses[0]) ?? null;

  const [simulatedJurisdiction, setSimulatedJurisdiction] = useState(
    selectedAnalysis?.jurisdictions[0] ?? 'European Union'
  );
  const [sectionLabel, setSectionLabel] = useState('');
  const [effectiveDate, setEffectiveDate] = useState('');
  const [clauseText, setClauseText] = useState('');
  const [running, setRunning] = useState(false);
  const [loadingFixture, setLoadingFixture] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSimId, setSelectedSimId] = useState<string | null>(null);

  const activeSim: AmendmentSimulation | null =
    selectedAnalysis?.amendments.find((a) => a.id === selectedSimId) ??
    selectedAnalysis?.amendments[0] ??
    null;

  async function handleLoadPreVerifiedBaseline() {
    setError(null);
    setLoadingFixture(true);
    try {
      const res = await loadSimulatorTestBaseline();
      await onBaselineCreated();
      onSelectAnalysis(res.analysis.id);
      if (demoAmendmentPreset) {
        setSimulatedJurisdiction(demoAmendmentPreset.simulatedJurisdiction);
        setSectionLabel(demoAmendmentPreset.hypotheticalSectionLabel);
        setEffectiveDate(demoAmendmentPreset.effectiveDate);
        setClauseText(demoAmendmentPreset.clauseText);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not prepare pre-verified baseline fixture.'
      );
    } finally {
      setLoadingFixture(false);
    }
  }

  function loadDemoAmendment() {
    if (!demoAmendmentPreset) return;
    setSimulatedJurisdiction(demoAmendmentPreset.simulatedJurisdiction);
    setSectionLabel(demoAmendmentPreset.hypotheticalSectionLabel);
    setEffectiveDate(demoAmendmentPreset.effectiveDate);
    setClauseText(demoAmendmentPreset.clauseText);
    setError(null);
  }

  async function handleSimulate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedAnalysis) return;
    setError(null);

    if (simulatedJurisdiction.trim().length < 2) {
      setError('Specify the simulated jurisdiction for the hypothetical amendment.');
      return;
    }
    if (clauseText.trim().length < 20) {
      setError('Enter a hypothetical statutory clause (at least 20 characters).');
      return;
    }

    setRunning(true);
    try {
      const res = await simulateAmendment(selectedAnalysis.id, {
        simulatedJurisdiction: simulatedJurisdiction.trim(),
        hypotheticalSectionLabel: sectionLabel.trim() || 'Hypothetical Draft Clause',
        effectiveDate: effectiveDate.trim() || 'Not specified',
        clauseText: clauseText.trim(),
      });
      onAnalysisUpdated(res.analysis);
      setSelectedSimId(res.simulationId);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Regulatory amendment simulation failed.'
      );
    } finally {
      setRunning(false);
    }
  }

  if (!selectedAnalysis) {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E4E9F1]">
          <h1 className="text-2xl font-bold text-[#172033]">
            Regulatory Amendment Simulator
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Inject hypothetical statutory amendments into Agent 05 to visualize Compliance Blast-Radius and before/after diffs without altering the verified corpus.
          </p>
        </div>
        {error && (
          <div className="p-3.5 rounded-md bg-[#D94848]/8 border border-[#D94848]/30 text-xs text-[#D94848] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        <EmptyWorkspaceState
          icon={<GitCompare className="w-5 h-5" />}
          title="Baseline Analysis Required for Amendment Reevaluation"
          description="Run a full 5-agent analysis first, or load a deterministic pre-verified baseline constructed verbatim from the indexed corpus to test Agent 05 independently."
          primaryAction={{
            label: loadingFixture
              ? 'Preparing Verifiable Baseline...'
              : 'Load Verifiable Test Baseline',
            onClick: () => void handleLoadPreVerifiedBaseline(),
          }}
          secondaryAction={{
            label: 'Start Full Analysis',
            onClick: () => onNavigate('new-analysis'),
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <div className="text-xs font-medium text-[#C68A20]">
            Agent 05 · Regulatory Amendment Monitor · Strict Simulation Isolation
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#172033]">
            Regulatory Amendment Simulator
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Simulated clauses are stored separately, permanently marked{' '}
            <span className="font-mono font-semibold text-[#C68A20]">
              SIMULATED — NOT VERIFIED LAW
            </span>
            , and never merged into the verified legal corpus.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleLoadPreVerifiedBaseline()}
            disabled={loadingFixture}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap disabled:opacity-50"
          >
            <FlaskConical className="w-3.5 h-3.5 text-[#0F9F78]" />
            {loadingFixture ? 'Loading Baseline...' : 'New Independent Test Baseline'}
          </button>
          {demoAmendmentPreset && (
            <button
              type="button"
              onClick={loadDemoAmendment}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#315EFB]" />
              Load Illustrative Draft Amendment
            </button>
          )}
        </div>
      </div>

      {/* Amendment Input Workspace */}
      <form
        onSubmit={handleSimulate}
        className="p-6 rounded-lg bg-white border border-[#E4E9F1] space-y-5"
      >
        {error && (
          <div className="p-3.5 rounded-md bg-[#D94848]/8 border border-[#D94848]/30 text-xs text-[#D94848] flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label
              htmlFor="sim-baseline-select"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Baseline Compliance Analysis *
            </label>
            <select
              id="sim-baseline-select"
              value={selectedAnalysis.id}
              onChange={(e) => {
                onSelectAnalysis(e.target.value);
                setSelectedSimId(null);
              }}
              className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033]"
            >
              {completedAnalyses.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.featureTitle} (v{a.version} · {a.jurisdictions.join(', ')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sim-jurisdiction"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Simulated Jurisdiction *
            </label>
            <input
              id="sim-jurisdiction"
              type="text"
              value={simulatedJurisdiction}
              onChange={(e) => setSimulatedJurisdiction(e.target.value)}
              placeholder="e.g., European Union"
              className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
              required
            />
          </div>

          <div>
            <label
              htmlFor="sim-effective-date"
              className="block text-xs font-medium text-[#172033] mb-1.5"
            >
              Intended Effective Date (optional)
            </label>
            <input
              id="sim-effective-date"
              type="text"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              placeholder="e.g., 2027-01-01"
              className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="sim-section-label"
            className="block text-xs font-medium text-[#172033] mb-1.5"
          >
            Hypothetical Section Label (optional)
          </label>
          <input
            id="sim-section-label"
            type="text"
            value={sectionLabel}
            onChange={(e) => setSectionLabel(e.target.value)}
            placeholder="e.g., Proposed Article 33a (Simulated Draft)"
            className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
          />
        </div>

        <div>
          <label
            htmlFor="sim-clause-text"
            className="block text-xs font-medium text-[#172033] mb-1.5"
          >
            Hypothetical New Statutory Clause *
          </label>
          <textarea
            id="sim-clause-text"
            rows={4}
            value={clauseText}
            onChange={(e) => setClauseText(e.target.value)}
            placeholder="Enter the hypothetical regulatory amendment text to test against the baseline compliance architecture and conflict matrix..."
            className="w-full px-3.5 py-2.5 rounded-md bg-white border border-[#E4E9F1] text-sm text-[#172033] placeholder:text-[#94A3B8] leading-relaxed"
            required
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-[#C68A20] font-medium flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              Output will be permanently marked SIMULATED — NOT VERIFIED LAW; baseline v1 remains immutable.
            </span>
          </div>
          <button
            type="submit"
            disabled={running || !geminiConfigured}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" />
            {running ? 'Running Agent 05 Reassessment...' : 'Simulate Regulatory Amendment'}
          </button>
        </div>
      </form>

      {/* Version History Bar */}
      {selectedAnalysis.amendments.length > 0 && (
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#172033]">
              <History className="w-4 h-4 text-[#C68A20]" />
              <span>
                Amendment Simulation History ({selectedAnalysis.amendments.length})
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedAnalysis.amendments.map((sim) => (
                <button
                  key={sim.id}
                  type="button"
                  onClick={() => setSelectedSimId(sim.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors ${
                    activeSim?.id === sim.id
                      ? 'bg-[#111827] text-white'
                      : 'bg-white border border-[#E4E9F1] text-[#172033] hover:bg-[#F5F7FA]'
                  }`}
                >
                  v{sim.versionNumber} · {sim.simulatedJurisdiction}
                </button>
              ))}
            </div>
          </div>

          {activeSim && (
            <div className="space-y-6">
              {/* Prominent Simulation Label Banner */}
              <div className="p-5 rounded-lg bg-[#C68A20]/10 border border-[#C68A20]/35 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#C68A20]">
                    {activeSim.label}
                  </span>
                  <span className="font-mono text-xs text-[#64748B] tabular-nums">
                    Version v{activeSim.versionNumber} · Simulated{' '}
                    {formatDateTime(activeSim.createdAt)} · Effective: {activeSim.effectiveDate}
                  </span>
                </div>
                <h2 className="text-base font-semibold text-[#172033]">
                  {activeSim.simulatedJurisdiction} — {activeSim.hypotheticalSectionLabel}
                </h2>
                <blockquote className="p-3 rounded-md bg-white border border-[#C68A20]/25 text-xs text-[#172033] italic">
                  &ldquo;{activeSim.clauseText}&rdquo;
                </blockquote>
                <p className="text-xs text-[#172033] leading-relaxed pt-1">
                  {activeSim.summary}
                </p>
              </div>

              {/* Compliance Blast-Radius Visualization */}
              <div className="p-6 rounded-lg bg-white border border-[#E4E9F1] space-y-4">
                <div className="flex items-center gap-2">
                  <Radar className="w-4 h-4 text-[#C68A20]" />
                  <h3 className="text-sm font-semibold text-[#172033]">
                    Compliance Blast-Radius Analysis
                  </h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    { title: 'Affected Services', items: activeSim.blastRadius.affectedServices },
                    { title: 'Affected Database Regions', items: activeSim.blastRadius.affectedDatabaseRegions },
                    { title: 'Affected Data Flows', items: activeSim.blastRadius.affectedDataFlows },
                    { title: 'Affected Access Permissions', items: activeSim.blastRadius.affectedAccessPermissions },
                    { title: 'Affected Policies', items: activeSim.blastRadius.affectedPolicies },
                    { title: 'Previously & Newly Impacted Conflicts', items: activeSim.blastRadius.affectedConflictIds },
                  ].map((group) => (
                    <div
                      key={group.title}
                      className="p-4 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] space-y-2"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[#172033]">{group.title}</span>
                        <span className="font-mono font-semibold tabular-nums text-[#315EFB]">
                          {group.items.length}
                        </span>
                      </div>
                      {group.items.length === 0 ? (
                        <p className="text-xs text-[#64748B]">None impacted</p>
                      ) : (
                        <ul className="space-y-1 text-xs text-[#172033]">
                          {group.items.map((item, idx) => (
                            <li key={idx}>• {item}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Before vs After Conflict Status Changes */}
              <div className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E4E9F1]">
                  <h3 className="text-sm font-semibold text-[#172033]">
                    Before vs. After Regulatory Conflict Reevaluation ({activeSim.conflictChanges.length})
                  </h3>
                </div>
                <div className="divide-y divide-[#E4E9F1]">
                  {activeSim.conflictChanges.map((diff, i) => (
                    <div key={i} className="p-4 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono font-semibold text-[#315EFB]">
                            {diff.conflictId}
                          </span>
                          <span className={classificationTextClass(diff.previousClassification)}>
                            {formatClassificationLabel(diff.previousClassification)} ({diff.previousSeverity})
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#94A3B8]" />
                          <span className={classificationTextClass(diff.newClassification)}>
                            {formatClassificationLabel(diff.newClassification)} ({diff.newSeverity})
                          </span>
                        </div>
                        <span className={`font-mono ${impactTagClass(diff.statusTag)}`}>
                          {impactTagLabel(diff.statusTag)}
                        </span>
                      </div>
                      <p className="text-[#172033] leading-relaxed">{diff.changeSummary}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Before vs After Obligation Diffs */}
              <div className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E4E9F1]">
                  <h3 className="text-sm font-semibold text-[#172033]">
                    Before vs. After Obligation Impact ({activeSim.affectedObligations.length})
                  </h3>
                </div>
                <div className="divide-y divide-[#E4E9F1]">
                  {activeSim.affectedObligations.map((ob, i) => (
                    <div key={i} className="p-4 space-y-2.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-[#172033]">
                          {ob.obligationId} · {ob.jurisdiction}
                        </span>
                        <span className={`font-mono ${impactTagClass(ob.impactCategory)}`}>
                          {impactTagLabel(ob.impactCategory)}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="p-3 rounded-md bg-[#F5F7FA] border border-[#E4E9F1]">
                          <div className="text-[11px] font-medium text-[#64748B] mb-1">
                            Previous Baseline Requirement
                          </div>
                          <div className="text-[#172033]">{ob.previousRequirement}</div>
                        </div>
                        <div className="p-3 rounded-md bg-[#C68A20]/10 border border-[#C68A20]/30">
                          <div className="text-[11px] font-semibold text-[#C68A20] mb-1">
                            Simulated Amended Requirement
                          </div>
                          <div className="text-[#172033]">{ob.simulatedNewRequirement}</div>
                        </div>
                      </div>
                      <p className="text-[#64748B]">{ob.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Architecture & Rights Reassessment */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 p-5 rounded-lg bg-white border border-[#E4E9F1] space-y-3">
                  <h3 className="text-sm font-semibold text-[#172033]">
                    Affected Architecture Components ({activeSim.architectureImpacts.length})
                  </h3>
                  <div className="space-y-3">
                    {activeSim.architectureImpacts.map((imp, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#172033]">{imp.component}</span>
                          <span className={severityTextClass(imp.severity)}>{imp.severity}</span>
                        </div>
                        <div className="text-[#64748B]">
                          Previous safeguard: {imp.previousSafeguard}
                        </div>
                        <div className="text-[#172033]">
                          Required update: {imp.requiredUpdate}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="lg:col-span-5 p-5 rounded-lg bg-white border border-[#E4E9F1] space-y-4 text-xs">
                  <div>
                    <h3 className="text-sm font-semibold text-[#172033]">
                      Protected Mandatory Rights Reassessment
                    </h3>
                    <p className="mt-1.5 text-[#172033] leading-relaxed">
                      {activeSim.protectedRightsReassessment}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-[#E4E9F1]">
                    <h4 className="font-semibold text-[#172033]">Updated Policy Requirements</h4>
                    <ul className="mt-1.5 space-y-1 text-[#172033]">
                      {activeSim.policyUpdates.map((u, i) => (
                        <li key={i}>• {u}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-3 border-t border-[#E4E9F1]">
                    <h4 className="font-semibold text-[#C68A20]">
                      Remaining Unresolved & Human Review Items
                    </h4>
                    <ul className="mt-1.5 space-y-1 text-[#172033]">
                      {[...activeSim.remainingUnresolved, ...activeSim.humanReviewRequired].map(
                        (item, i) => (
                          <li key={i}>• {item}</li>
                        )
                      )}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
