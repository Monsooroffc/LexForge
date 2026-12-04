import crypto from 'node:crypto';
import {
  ActiveRunState,
  AgentRunLog,
  ComplianceAnalysis,
  CorpusDocument,
  VerificationSummary,
} from '../../../src/types/lexforge';
import { runAgent01LegalResearcher } from './agent01LegalResearcher';
import { runAgent02ObligationExtractor } from './agent02ObligationExtractor';
import { runAgent03ConflictDetector } from './agent03ConflictDetector';
import { runAgent04ArchitectureEngineer } from './agent04ArchitectureEngineer';
import { AmendmentInput, runAgent05AmendmentMonitor } from './agent05AmendmentMonitor';
import { saveAnalysis, getAnalysisById } from '../../storage/store';

const activeRuns = new Map<string, ActiveRunState>();

export function getRunState(runId: string): ActiveRunState | null {
  return activeRuns.get(runId) ?? null;
}

function createInitialAgentLogs(): AgentRunLog[] {
  return [
    {
      agentId: 'AGENT_01',
      name: 'Legal Researcher',
      role: 'Searches uploaded corpus, retrieves exact statutory sections & page references',
      status: 'IDLE',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      inputSummary: 'Awaiting launch',
      outputSummary: 'Pending',
    },
    {
      agentId: 'AGENT_02',
      name: 'Obligation Extractor',
      role: 'Extracts mandatory duties, rights, conditions, deadlines & territorial scope',
      status: 'IDLE',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      inputSummary: 'Awaiting Agent 01 evidence',
      outputSummary: 'Pending',
    },
    {
      agentId: 'AGENT_03',
      name: 'Regulatory Conflict Detector',
      role: 'Compares jurisdictional obligations and verifies two-sided conflict evidence',
      status: 'IDLE',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      inputSummary: 'Awaiting Agent 02 obligations',
      outputSummary: 'Pending',
    },
    {
      agentId: 'AGENT_04',
      name: 'Compliance Architecture Engineer',
      role: 'Designs regional storage, data flows, safeguards, rights audit & policy spec',
      status: 'IDLE',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      inputSummary: 'Awaiting Agent 03 conflict matrix',
      outputSummary: 'Pending',
    },
    {
      agentId: 'AGENT_05',
      name: 'Regulatory Amendment Monitor',
      role: 'Evaluates hypothetical amendments and calculates compliance blast-radius',
      status: 'IDLE',
      startedAt: null,
      completedAt: null,
      durationMs: null,
      inputSummary: 'Standby until simulated amendment is injected',
      outputSummary: 'No amendment simulated yet',
    },
  ];
}

function updateLog(
  logs: AgentRunLog[],
  agentId: AgentRunLog['agentId'],
  patch: Partial<AgentRunLog>
): void {
  const idx = logs.findIndex((l) => l.agentId === agentId);
  if (idx >= 0) {
    logs[idx] = { ...logs[idx], ...patch };
  }
}

export interface RunAnalysisParams {
  featureTitle: string;
  featureDescription: string;
  jurisdictions: string[];
  documents: CorpusDocument[];
}

export function startMultiAgentAnalysis(params: RunAnalysisParams): {
  runId: string;
  analysisId: string;
} {
  const runId = `run_${crypto.randomBytes(6).toString('hex')}`;
  const analysisId = `an_${crypto.randomBytes(6).toString('hex')}`;
  const now = new Date().toISOString();

  const agentLogs = createInitialAgentLogs();

  const initialAnalysis: ComplianceAnalysis = {
    id: analysisId,
    createdAt: now,
    updatedAt: now,
    version: 1,
    featureTitle: params.featureTitle.trim(),
    featureDescription: params.featureDescription.trim(),
    jurisdictions: params.jurisdictions,
    documentIds: params.documents.map((d) => d.id),
    status: 'RUNNING',
    agentLogs,
    evidenceRecords: [],
    obligations: [],
    conflicts: [],
    architecture: null,
    policySpec: null,
    amendments: [],
    verificationSummary: {
      verifiedCount: 0,
      unverifiedCount: 0,
      conflictingEvidenceCount: 0,
      simulatedCount: 0,
      rejectedFabrications: [],
    },
    pendingReassessments: 0,
  };

  saveAnalysis(initialAnalysis);

  const runState: ActiveRunState = {
    runId,
    type: 'ANALYSIS',
    analysisId,
    status: 'RUNNING',
    currentStage: 'Agent 01: Legal Researcher retrieving statutory corpus excerpts...',
    agentLogs: [...agentLogs],
  };
  activeRuns.set(runId, runState);

  void executeBaselinePipeline(runId, initialAnalysis, params.documents);

  return { runId, analysisId };
}

async function executeBaselinePipeline(
  runId: string,
  analysis: ComplianceAnalysis,
  documents: CorpusDocument[]
): Promise<void> {
  const rejectedFabrications: string[] = [];
  const syncRun = (
    stageText: string,
    status: ActiveRunState['status'] = 'RUNNING',
    error?: string
  ) => {
    analysis.updatedAt = new Date().toISOString();
    saveAnalysis(analysis);
    activeRuns.set(runId, {
      runId,
      type: 'ANALYSIS',
      analysisId: analysis.id,
      status,
      currentStage: stageText,
      agentLogs: [...analysis.agentLogs],
      error,
    });
  };

  try {
    // ── AGENT 01: LEGAL RESEARCHER ───────────────────────────────────────
    const t1 = Date.now();
    updateLog(analysis.agentLogs, 'AGENT_01', {
      status: 'RUNNING',
      startedAt: new Date(t1).toISOString(),
      inputSummary: `${documents.length} corpus document(s) across ${analysis.jurisdictions.join(', ')}`,
      outputSummary: 'Searching statutory sections and verifying verbatim quotations...',
    });
    syncRun('Agent 01 (Legal Researcher): Retrieving and verifying statutory excerpts');

    const res01 = await runAgent01LegalResearcher({
      featureTitle: analysis.featureTitle,
      featureDescription: analysis.featureDescription,
      jurisdictions: analysis.jurisdictions,
      documents,
    });

    rejectedFabrications.push(...res01.rejectedFabrications);
    analysis.evidenceRecords = res01.evidenceRecords;

    const verifiedEvCount = res01.evidenceRecords.filter(
      (e) => e.verificationStatus === 'VERIFIED'
    ).length;

    updateLog(analysis.agentLogs, 'AGENT_01', {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - t1,
      outputSummary: `Retrieved ${res01.evidenceRecords.length} passages (${verifiedEvCount} verbatim-verified, ${res01.rejectedFabrications.length} rejected)`,
    });

    // ── AGENT 02: OBLIGATION EXTRACTOR ───────────────────────────────────
    const t2 = Date.now();
    updateLog(analysis.agentLogs, 'AGENT_02', {
      status: 'RUNNING',
      startedAt: new Date(t2).toISOString(),
      inputSummary: `${verifiedEvCount} verified statutory passages`,
      outputSummary: 'Extracting mandatory duties, rights, deadlines & conditions...',
    });
    syncRun('Agent 02 (Obligation Extractor): Extracting structured legal obligations');

    const res02 = await runAgent02ObligationExtractor({
      featureTitle: analysis.featureTitle,
      featureDescription: analysis.featureDescription,
      jurisdictions: analysis.jurisdictions,
      verifiedEvidence: res01.evidenceRecords,
      documents,
    });

    rejectedFabrications.push(...res02.rejectedFabrications);
    analysis.obligations = res02.obligations;

    const verifiedObCount = res02.obligations.filter(
      (o) => o.citation.verificationStatus === 'VERIFIED'
    ).length;

    updateLog(analysis.agentLogs, 'AGENT_02', {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - t2,
      outputSummary: `Extracted ${res02.obligations.length} obligations (${verifiedObCount} verified, ${res02.obligations.filter((o) => o.protectedRight).length} mandatory rights protected)`,
    });

    // ── AGENT 03: REGULATORY CONFLICT DETECTOR ───────────────────────────
    const t3 = Date.now();
    updateLog(analysis.agentLogs, 'AGENT_03', {
      status: 'RUNNING',
      startedAt: new Date(t3).toISOString(),
      inputSummary: `${verifiedObCount} verified obligations across ${analysis.jurisdictions.length} jurisdictions`,
      outputSummary: 'Evaluating cross-jurisdictional incompatibilities & verifying both sides...',
    });
    syncRun('Agent 03 (Regulatory Conflict Detector): Building 18-column conflict matrix');

    const res03 = await runAgent03ConflictDetector({
      featureTitle: analysis.featureTitle,
      featureDescription: analysis.featureDescription,
      jurisdictions: analysis.jurisdictions,
      obligations: res02.obligations,
      documents,
    });

    rejectedFabrications.push(...res03.rejectedFabrications);
    analysis.conflicts = res03.conflicts;

    const directOrCond = res03.conflicts.filter(
      (c) =>
        c.classification === 'DIRECT_CONFLICT' ||
        c.classification === 'CONDITIONAL_CONFLICT'
    ).length;

    updateLog(analysis.agentLogs, 'AGENT_03', {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - t3,
      outputSummary: `Evaluated ${res03.conflicts.length} regulatory pairs (${directOrCond} direct/conditional conflicts, ${res03.conflicts.filter((c) => c.verificationStatus === 'VERIFIED').length} two-sided verified)`,
    });

    // ── AGENT 04: COMPLIANCE ARCHITECTURE ENGINEER ───────────────────────
    const t4 = Date.now();
    updateLog(analysis.agentLogs, 'AGENT_04', {
      status: 'RUNNING',
      startedAt: new Date(t4).toISOString(),
      inputSummary: `${verifiedObCount} obligations & ${res03.conflicts.length} conflict entries`,
      outputSummary: 'Engineering regional architecture, rights audit & policy specification...',
    });
    syncRun('Agent 04 (Compliance Architecture Engineer): Designing technical safeguards & policy spec');

    const res04 = await runAgent04ArchitectureEngineer({
      featureTitle: analysis.featureTitle,
      featureDescription: analysis.featureDescription,
      jurisdictions: analysis.jurisdictions,
      obligations: res02.obligations,
      conflicts: res03.conflicts,
    });

    analysis.architecture = res04.architecture;
    analysis.policySpec = res04.policySpec;

    updateLog(analysis.agentLogs, 'AGENT_04', {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - t4,
      outputSummary: `Designed ${res04.architecture.regions.length} regional stores, ${res04.architecture.dataFlows.length} data flows, ${res04.architecture.recommendations.length} safeguards (Rights: ${res04.architecture.rightsProtection.overallStatus})`,
    });

    // ── COMPUTE DETERMINISTIC VERIFICATION SUMMARY ───────────────────────
    const allStatuses = [
      ...analysis.evidenceRecords.map((e) => e.verificationStatus),
      ...analysis.obligations.map((o) => o.citation.verificationStatus),
      ...analysis.conflicts.map((c) => c.verificationStatus),
    ];

    const summary: VerificationSummary = {
      verifiedCount: allStatuses.filter((s) => s === 'VERIFIED').length,
      unverifiedCount: allStatuses.filter((s) => s === 'UNVERIFIED').length,
      conflictingEvidenceCount: allStatuses.filter((s) => s === 'CONFLICTING_EVIDENCE').length,
      simulatedCount: analysis.amendments.length,
      rejectedFabrications,
    };

    analysis.verificationSummary = summary;
    analysis.status = 'COMPLETED';
    syncRun('Multi-agent compliance analysis completed and verified.', 'COMPLETED');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const runningAgent = analysis.agentLogs.find((l) => l.status === 'RUNNING');
    if (runningAgent) {
      updateLog(analysis.agentLogs, runningAgent.agentId, {
        status: 'FAILED',
        completedAt: new Date().toISOString(),
        outputSummary: `Failed: ${message}`,
      });
    }
    analysis.status = 'FAILED';
    analysis.errorMessage = message;
    syncRun(`Pipeline failed: ${message}`, 'FAILED', message);
  }
}

export async function executeAmendmentSimulation(
  analysisId: string,
  input: AmendmentInput
): Promise<{ analysis: ComplianceAnalysis; simulationId: string }> {
  const baseline = getAnalysisById(analysisId);
  if (!baseline) {
    throw new Error(`Compliance analysis "${analysisId}" not found.`);
  }
  if (baseline.status !== 'COMPLETED') {
    throw new Error(
      'Cannot simulate an amendment on an incomplete or failed baseline analysis.'
    );
  }

  const t5 = Date.now();
  updateLog(baseline.agentLogs, 'AGENT_05', {
    status: 'RUNNING',
    startedAt: new Date(t5).toISOString(),
    inputSummary: `Simulated clause in ${input.simulatedJurisdiction} (${input.hypotheticalSectionLabel || 'Draft Clause'})`,
    outputSummary: 'Computing blast-radius and reevaluating baseline conflicts...',
  });
  saveAnalysis(baseline);

  try {
    const simulation = await runAgent05AmendmentMonitor(baseline, input);
    baseline.amendments = [simulation, ...baseline.amendments];
    baseline.version = simulation.versionNumber;
    baseline.pendingReassessments = baseline.amendments.reduce(
      (acc, a) => acc + a.humanReviewRequired.length,
      0
    );
    baseline.verificationSummary = {
      ...baseline.verificationSummary,
      simulatedCount: baseline.amendments.length,
    };

    updateLog(baseline.agentLogs, 'AGENT_05', {
      status: 'COMPLETED',
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - t5,
      outputSummary: `Generated v${simulation.versionNumber} impact report (${simulation.conflictChanges.length} conflict delta(s), ${simulation.architectureImpacts.length} architecture update(s)) — Marked SIMULATED`,
    });
    baseline.updatedAt = new Date().toISOString();
    saveAnalysis(baseline);

    return { analysis: baseline, simulationId: simulation.id };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    updateLog(baseline.agentLogs, 'AGENT_05', {
      status: 'FAILED',
      completedAt: new Date().toISOString(),
      durationMs: Date.now() - t5,
      outputSummary: `Amendment simulation failed: ${message}`,
    });
    saveAnalysis(baseline);
    throw err;
  }
}
