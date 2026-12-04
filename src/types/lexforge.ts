export const LEGAL_DISCLAIMER =
  'LexForge provides compliance-engineering drafts and technical analysis for informational purposes only. It does not provide formal legal counsel, determine legal liability, or replace review by qualified legal professionals.';

export type NavSection =
  | 'overview'
  | 'new-analysis'
  | 'legal-corpus'
  | 'agent-activity'
  | 'conflict-matrix'
  | 'conflict-graph'
  | 'architecture'
  | 'policy-spec'
  | 'amendment-simulator'
  | 'audit-evidence';

export type EvidenceStatus =
  | 'VERIFIED'
  | 'UNVERIFIED'
  | 'CONFLICTING_EVIDENCE'
  | 'SIMULATED';

export type ConflictClassification =
  | 'DIRECT_CONFLICT'
  | 'CONDITIONAL_CONFLICT'
  | 'APPARENT_CONFLICT'
  | 'COMPATIBLE_OBLIGATIONS'
  | 'INSUFFICIENT_EVIDENCE';

export type Severity = 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';

export type ObligationType =
  | 'MANDATORY_DUTY'
  | 'PROHIBITION'
  | 'CONDITIONAL_OBLIGATION'
  | 'STATUTORY_RIGHT'
  | 'PERMISSION';

export interface EvidenceChunk {
  id: string;
  documentId: string;
  documentName: string;
  jurisdiction: string;
  statuteTitle: string;
  sectionId: string;
  sectionHeading: string;
  pageNumber: number | null;
  charStart: number;
  charEnd: number;
  text: string;
}

export interface CorpusDocument {
  id: string;
  name: string;
  fileType: 'PDF' | 'DOCX' | 'TXT';
  jurisdiction: string;
  statuteTitle: string;
  uploadedAt: string;
  sizeBytes: number;
  pageCount: number | null;
  isDemoSample: boolean;
  parseWarnings: string[];
  rawTextLength: number;
  chunks: EvidenceChunk[];
}

export interface CitationProof {
  evidenceId: string;
  documentId: string;
  documentName: string;
  jurisdiction: string;
  sectionId: string;
  pageNumber: number | null;
  verbatimQuote: string;
  verificationStatus: EvidenceStatus;
  verificationNotes: string;
}

export interface RetrievedEvidenceRecord {
  id: string;
  documentId: string;
  documentName: string;
  jurisdiction: string;
  statuteTitle: string;
  sectionId: string;
  pageNumber: number | null;
  verbatimQuote: string;
  relatedObligation: string;
  verificationStatus: EvidenceStatus;
  verificationNotes: string;
}

export interface ExtractedObligation {
  id: string;
  jurisdiction: string;
  statute: string;
  sectionId: string;
  type: ObligationType;
  summary: string;
  conditions: string;
  deadline: string | null;
  territorialScope: string;
  protectedRight: boolean;
  citation: CitationProof;
}

export interface RegulatoryConflict {
  id: string;
  classification: ConflictClassification;
  jurisdictionA: string;
  statuteA: string;
  sectionA: string;
  quoteA: string;
  evidenceIdA: string;
  documentIdA: string;
  obligationA: string;
  jurisdictionB: string;
  statuteB: string;
  sectionB: string;
  quoteB: string;
  evidenceIdB: string;
  documentIdB: string;
  obligationB: string;
  incompatibilityExplanation: string;
  triggerConditions: string;
  severity: Severity;
  recommendedWorkaround: string;
  remainingUncertainty: string;
  affectedComponents: string[];
  verificationStatus: EvidenceStatus;
  verificationNotes: string;
  requiresLegalReview: boolean;
}

export interface ArchitectureRegion {
  id: string;
  regionName: string;
  jurisdiction: string;
  residencyConstraint: string;
  encryptionControl: string;
  dataClasses: string[];
  supportingEvidenceIds: string[];
}

export interface ArchitectureDataFlow {
  id: string;
  from: string;
  to: string;
  dataType: string;
  crossBorder: boolean;
  allowed: boolean;
  controlMechanism: string;
  supportingEvidenceIds: string[];
}

export interface ArchitectureRecommendation {
  id: string;
  title: string;
  componentLayer: string;
  affectedComponent: string;
  requirementAddressed: string;
  proposedImplementation: string;
  remainingConsiderations: string;
  supportingObligationIds: string[];
  supportingEvidenceIds: string[];
  requiresLegalReview: boolean;
  rightsCheckFlag?: string;
}

export interface RightsProtectionAudit {
  overallStatus: 'ENFORCED' | 'REQUIRES_REMEDIATION' | 'REVIEW_REQUIRED';
  erasureRightStatus: string;
  breachNotificationStatus: string;
  flaggedViolations: string[];
  protectedItems: Array<{
    rightName: string;
    jurisdiction: string;
    statutoryReference: string;
    deadlinePreserved: string;
    status: 'PROTECTED' | 'FLAGGED_VIOLATION' | 'REVIEW_REQUIRED';
    assessmentNotes: string;
    evidenceId?: string;
  }>;
}

export interface ComplianceArchitecture {
  overview: string;
  regions: ArchitectureRegion[];
  dataFlows: ArchitectureDataFlow[];
  recommendations: ArchitectureRecommendation[];
  rightsProtection: RightsProtectionAudit;
}

export interface PolicySpec {
  generatedAt: string;
  jurisdictions: string[];
  featureDescription: string;
  obligationsSummary: string[];
  requiredTechnicalControls: string[];
  dataStorageRequirements: string[];
  dataAccessConditions: string[];
  retentionRequirements: string[];
  deletionRequirements: string[];
  notificationRequirements: string[];
  outstandingUncertainties: string[];
  humanReviewRequirements: string[];
  evidenceTrace: Array<{
    policySection: string;
    requirement: string;
    evidenceIds: string[];
    verificationStatus: EvidenceStatus;
  }>;
}

export type AmendmentImpactTag =
  | 'NEWLY_AFFECTED'
  | 'PREVIOUSLY_AFFECTED'
  | 'NEWLY_UNRESOLVED'
  | 'NO_LONGER_AFFECTED'
  | 'REQUIRES_HUMAN_REVIEW';

export interface AmendmentSimulation {
  id: string;
  versionNumber: number;
  createdAt: string;
  label: 'SIMULATED — NOT VERIFIED LAW';
  simulatedJurisdiction: string;
  hypotheticalSectionLabel: string;
  effectiveDate: string;
  clauseText: string;
  summary: string;
  blastRadius: {
    affectedServices: string[];
    affectedDatabaseRegions: string[];
    affectedDataFlows: string[];
    affectedAccessPermissions: string[];
    affectedPolicies: string[];
    affectedConflictIds: string[];
  };
  affectedObligations: Array<{
    obligationId: string;
    jurisdiction: string;
    previousRequirement: string;
    simulatedNewRequirement: string;
    impactCategory: AmendmentImpactTag;
    explanation: string;
  }>;
  conflictChanges: Array<{
    conflictId: string;
    previousClassification: ConflictClassification | 'NONE';
    previousSeverity: Severity | 'NONE';
    newClassification: ConflictClassification;
    newSeverity: Severity;
    statusTag: AmendmentImpactTag;
    changeSummary: string;
  }>;
  architectureImpacts: Array<{
    component: string;
    previousSafeguard: string;
    requiredUpdate: string;
    severity: Severity;
  }>;
  policyUpdates: string[];
  protectedRightsReassessment: string;
  remainingUnresolved: string[];
  humanReviewRequired: string[];
}

export interface AgentRunLog {
  agentId: 'AGENT_01' | 'AGENT_02' | 'AGENT_03' | 'AGENT_04' | 'AGENT_05';
  name: string;
  role: string;
  status: 'IDLE' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  startedAt: string | null;
  completedAt: string | null;
  durationMs: number | null;
  inputSummary: string;
  outputSummary: string;
}

export interface VerificationSummary {
  verifiedCount: number;
  unverifiedCount: number;
  conflictingEvidenceCount: number;
  simulatedCount: number;
  rejectedFabrications: string[];
}

export interface ComplianceAnalysis {
  id: string;
  version: number;
  status: 'RUNNING' | 'COMPLETED' | 'FAILED';
  errorMessage?: string;
  createdAt: string;
  updatedAt: string;
  featureTitle: string;
  featureDescription: string;
  jurisdictions: string[];
  documentIds: string[];
  agentLogs: AgentRunLog[];
  evidenceRecords: RetrievedEvidenceRecord[];
  obligations: ExtractedObligation[];
  conflicts: RegulatoryConflict[];
  architecture: ComplianceArchitecture | null;
  policySpec: PolicySpec | null;
  amendments: AmendmentSimulation[];
  verificationSummary: VerificationSummary;
  pendingReassessments: number;
}

export interface ActiveRunState {
  runId: string;
  type: 'ANALYSIS' | 'AMENDMENT';
  analysisId: string;
  status: 'RUNNING' | 'COMPLETED' | 'FAILED';
  currentStage: string;
  agentLogs: AgentRunLog[];
  error?: string;
}
