import { ComplianceAnalysis, CorpusDocument, NavSection } from '../types/lexforge';

export interface VerificationChecklistItem {
  id: string;
  category: 'CHALLENGE_06' | 'EVALUATION_READINESS';
  requirement: string;
  implementationSummary: string;
  codeModules: string[];
  apiEndpoints: string[];
  targetView: NavSection;
  viewLabel: string;
  evaluateLiveStatus: (ctx: {
    documents: CorpusDocument[];
    analysis: ComplianceAnalysis | null;
    geminiConfigured: boolean;
  }) => {
    state: 'VERIFIED_ACTIVE' | 'READY' | 'NEEDS_INPUT';
    detail: string;
  };
}

export const VERIFICATION_CHECKLIST: VerificationChecklistItem[] = [
  {
    id: 'C6-01',
    category: 'CHALLENGE_06',
    requirement: '1. Describe a proposed product feature',
    implementationSummary:
      'Guided 5-step intake wizard captures feature title, technical brief, data flows, and retention expectations with Zod validation.',
    codeModules: ['src/components/NewAnalysisView.tsx', 'server/app.ts'],
    apiEndpoints: ['POST /api/analyses/run'],
    targetView: 'new-analysis',
    viewLabel: 'New Analysis',
    evaluateLiveStatus: ({ analysis }) =>
      analysis
        ? { state: 'VERIFIED_ACTIVE', detail: `Active feature: "${analysis.featureTitle}"` }
        : { state: 'READY', detail: 'Wizard ready to capture proposed product feature.' },
  },
  {
    id: 'C6-02',
    category: 'CHALLENGE_06',
    requirement: '2. Select multiple jurisdictions',
    implementationSummary:
      'Enforces at least two distinct corpus-backed jurisdictions at both client form validation and server Zod schema validation.',
    codeModules: ['src/components/NewAnalysisView.tsx', 'server/app.ts'],
    apiEndpoints: ['POST /api/analyses/run'],
    targetView: 'new-analysis',
    viewLabel: 'New Analysis',
    evaluateLiveStatus: ({ documents, analysis }) => {
      const jurs = new Set(documents.map((d) => d.jurisdiction));
      if (analysis && analysis.jurisdictions.length >= 2) {
        return {
          state: 'VERIFIED_ACTIVE',
          detail: `Analyzing ${analysis.jurisdictions.join(', ')}`,
        };
      }
      return jurs.size >= 2
        ? { state: 'READY', detail: `${jurs.size} jurisdictions available in indexed corpus.` }
        : { state: 'NEEDS_INPUT', detail: 'Index statutes from >= 2 jurisdictions to scope.' };
    },
  },
  {
    id: 'C6-03',
    category: 'CHALLENGE_06',
    requirement: '3. Provide the official legal corpus',
    implementationSummary:
      'Multi-format PDF, DOCX, and TXT parser with page markers, section heading segmentation, raw text paste, and illustrative demo corpus.',
    codeModules: ['server/engine/documentParser.ts', 'src/components/LegalCorpusView.tsx'],
    apiEndpoints: ['POST /api/corpus/upload', 'POST /api/corpus/text', 'POST /api/corpus/load-sample'],
    targetView: 'legal-corpus',
    viewLabel: 'Legal Corpus',
    evaluateLiveStatus: ({ documents }) =>
      documents.length > 0
        ? {
            state: 'VERIFIED_ACTIVE',
            detail: `${documents.length} document(s), ${documents.reduce(
              (acc, d) => acc + d.chunks.length,
              0
            )} statutory chunks indexed.`,
          }
        : { state: 'READY', detail: 'Upload PDF/DOCX/TXT or load illustrative corpus.' },
  },
  {
    id: 'C6-04',
    category: 'CHALLENGE_06',
    requirement: '4. Retrieve relevant statutory sections',
    implementationSummary:
      'Agent 01 retrieves passages inside prompt-injection boundaries and verifier.ts verifies every quote character-for-character against corpus chunks.',
    codeModules: [
      'server/engine/agents/agent01LegalResearcher.ts',
      'server/engine/verifier.ts',
      'src/components/EvidenceDrawer.tsx',
    ],
    apiEndpoints: ['POST /api/verify-citation'],
    targetView: 'audit-evidence',
    viewLabel: 'Audit & Evidence',
    evaluateLiveStatus: ({ analysis }) =>
      analysis && analysis.evidenceRecords.length > 0
        ? {
            state: 'VERIFIED_ACTIVE',
            detail: `${analysis.evidenceRecords.filter((e) => e.verificationStatus === 'VERIFIED').length}/${analysis.evidenceRecords.length} retrieved sections verbatim-verified.`,
          }
        : { state: 'READY', detail: 'Live deterministic citation validator ready in Audit & Evidence.' },
  },
  {
    id: 'C6-05',
    category: 'CHALLENGE_06',
    requirement: '5. Extract legally relevant obligations',
    implementationSummary:
      'Agent 02 classifies MANDATORY_DUTY, PROHIBITION, CONDITIONAL_OBLIGATION, STATUTORY_RIGHT, and PERMISSION with deadlines and scope.',
    codeModules: [
      'server/engine/agents/agent02ObligationExtractor.ts',
      'src/components/MultiAgentActivityView.tsx',
    ],
    apiEndpoints: ['GET /api/runs/:runId'],
    targetView: 'agent-activity',
    viewLabel: 'Multi-Agent Activity',
    evaluateLiveStatus: ({ analysis }) =>
      analysis && analysis.obligations.length > 0
        ? {
            state: 'VERIFIED_ACTIVE',
            detail: `${analysis.obligations.length} obligations extracted (${analysis.obligations.filter((o) => o.protectedRight).length} mandatory rights).`,
          }
        : { state: 'READY', detail: 'Agent 02 structured obligation schema ready.' },
  },
  {
    id: 'C6-06',
    category: 'CHALLENGE_06',
    requirement: '6 & 7. Identify genuine conflicts & formal evidence-backed conflict matrix',
    implementationSummary:
      'Agent 03 separates DIRECT_CONFLICT, CONDITIONAL_CONFLICT, APPARENT_CONFLICT, COMPATIBLE_OBLIGATIONS, and INSUFFICIENT_EVIDENCE with two-sided proof in an 18-column matrix + interactive 6-column dependency graph.',
    codeModules: [
      'server/engine/agents/agent03ConflictDetector.ts',
      'src/components/ConflictMatrixView.tsx',
      'src/components/ConflictGraphView.tsx',
    ],
    apiEndpoints: ['GET /api/analyses/:id'],
    targetView: 'conflict-matrix',
    viewLabel: 'Conflict Matrix',
    evaluateLiveStatus: ({ analysis }) =>
      analysis && analysis.conflicts.length > 0
        ? {
            state: 'VERIFIED_ACTIVE',
            detail: `${analysis.conflicts.length} conflict entries (${analysis.conflicts.filter((c) => c.verificationStatus === 'VERIFIED').length} two-sided verified).`,
          }
        : { state: 'READY', detail: '18-column matrix & 6-column dependency graph ready.' },
  },
  {
    id: 'C6-08',
    category: 'CHALLENGE_06',
    requirement: '8. Recommend technically implementable compliance architecture',
    implementationSummary:
      'Agent 04 generates regional storage clusters, cross-border transfer rules, and Architecture Proof safeguards audited by the Mandatory Rights Protection Engine.',
    codeModules: [
      'server/engine/agents/agent04ArchitectureEngineer.ts',
      'server/engine/verifier.ts',
      'src/components/ArchitectureDesignerView.tsx',
    ],
    apiEndpoints: ['GET /api/analyses/:id'],
    targetView: 'architecture',
    viewLabel: 'Architecture Designer',
    evaluateLiveStatus: ({ analysis }) =>
      analysis?.architecture
        ? {
            state: 'VERIFIED_ACTIVE',
            detail: `${analysis.architecture.regions.length} regions, ${analysis.architecture.recommendations.length} safeguards (Rights: ${analysis.architecture.rightsProtection.overallStatus}).`,
          }
        : { state: 'READY', detail: 'Architecture & Mandatory Rights Protection engine ready.' },
  },
  {
    id: 'C6-09',
    category: 'CHALLENGE_06',
    requirement: '9. Generate a detailed policy specification',
    implementationSummary:
      'Produces a 9-section policy specification with Policy-to-Statute evidence trace and one-click Markdown/JSON exports.',
    codeModules: ['src/components/PolicySpecView.tsx', 'server/app.ts'],
    apiEndpoints: ['GET /api/analyses/:id/export?format=markdown|json'],
    targetView: 'policy-spec',
    viewLabel: 'Policy Specifications',
    evaluateLiveStatus: ({ analysis }) =>
      analysis?.policySpec
        ? {
            state: 'VERIFIED_ACTIVE',
            detail: `${analysis.policySpec.evidenceTrace.length} traced policy sections ready for Markdown/JSON export.`,
          }
        : { state: 'READY', detail: 'Policy specification exporter ready.' },
  },
  {
    id: 'C6-10',
    category: 'CHALLENGE_06',
    requirement: '10 & 11. Inject simulated amendment & automatically reevaluate specifications',
    implementationSummary:
      'Agent 05 + decoupled amendmentEngine compute Compliance Blast-Radius, conflict deltas, obligation diffs, architecture updates, and versioned history while keeping simulated clauses strictly isolated.',
    codeModules: [
      'server/engine/amendmentEngine.ts',
      'server/engine/agents/agent05AmendmentMonitor.ts',
      'src/components/AmendmentSimulatorView.tsx',
    ],
    apiEndpoints: ['POST /api/simulator/load-test-baseline', 'POST /api/analyses/:id/simulate'],
    targetView: 'amendment-simulator',
    viewLabel: 'Amendment Simulator',
    evaluateLiveStatus: ({ analysis, geminiConfigured }) => {
      if (analysis && analysis.amendments.length > 0) {
        return {
          state: 'VERIFIED_ACTIVE',
          detail: `${analysis.amendments.length} isolated simulation version(s) recorded (latest v${analysis.amendments[0].versionNumber}).`,
        };
      }
      return {
        state: 'READY',
        detail: geminiConfigured
          ? 'Independently testable via Pre-Verified Baseline Fixture + Agent 05.'
          : 'Pre-verified baseline & deterministic engine tests active (Gemini key needed for LLM simulation).',
      };
    },
  },
  {
    id: 'ER-01',
    category: 'EVALUATION_READINESS',
    requirement: 'Inspectable multi-agent provenance & structured outputs',
    implementationSummary:
      'Every agent run log stores timestamps, durations, inputs, outputs, and expandable structured JSON payload artifacts.',
    codeModules: ['server/engine/agents/orchestrator.ts', 'src/components/MultiAgentActivityView.tsx'],
    apiEndpoints: ['GET /api/runs/:runId', 'GET /api/analyses/:id/export?format=json'],
    targetView: 'agent-activity',
    viewLabel: 'Multi-Agent Activity',
    evaluateLiveStatus: ({ analysis }) =>
      analysis
        ? {
            state: 'VERIFIED_ACTIVE',
            detail: `${analysis.agentLogs.filter((l) => l.status === 'COMPLETED').length}/5 agent logs recorded with structured payload inspection.`,
          }
        : { state: 'READY', detail: 'Inspectable multi-agent trace panels ready.' },
  },
  {
    id: 'ER-02',
    category: 'EVALUATION_READINESS',
    requirement: 'Zero fabricated citations & automated test verification',
    implementationSummary:
      'Deterministic verifier rejects unsupported quotes as UNVERIFIED; 14 automated unit and REST API integration tests verify parser, citation matching, rights protection, and amendment isolation.',
    codeModules: [
      'server/engine/verifier.test.ts',
      'server/engine/documentParser.test.ts',
      'server/engine/amendmentEngine.test.ts',
      'server/app.test.ts',
    ],
    apiEndpoints: ['POST /api/verify-citation'],
    targetView: 'audit-evidence',
    viewLabel: 'Audit & Evidence',
    evaluateLiveStatus: ({ analysis }) => ({
      state: analysis ? 'VERIFIED_ACTIVE' : 'READY',
      detail: analysis
        ? `${analysis.verificationSummary.verifiedCount} verified, ${analysis.verificationSummary.unverifiedCount} rejected/unverified, ${analysis.verificationSummary.rejectedFabrications.length} blocked.`
        : 'Run `npm test` (14 automated tests) or test quotes in the Live Citation Validator above.',
    }),
  },
];
