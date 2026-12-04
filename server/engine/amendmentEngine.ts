import crypto from 'node:crypto';
import {
  AmendmentImpactTag,
  AmendmentSimulation,
  ArchitectureRecommendation,
  ComplianceAnalysis,
  CorpusDocument,
  ExtractedObligation,
  RegulatoryConflict,
} from '../../src/types/lexforge';
import {
  buildVerifiedCitation,
  evaluateMandatoryRightsProtection,
  verifyConflictRecord,
} from './verifier';

export interface AmendmentInput {
  simulatedJurisdiction: string;
  hypotheticalSectionLabel: string;
  effectiveDate: string;
  clauseText: string;
}

export interface ClauseSignals {
  deadlinesDetected: string[];
  mentionsBreachNotification: boolean;
  mentionsErasureOrDeletion: boolean;
  mentionsCrossBorderRestriction: boolean;
  mentionsLocalizationOrResidency: boolean;
  mentionsRetentionOrWORM: boolean;
  mentionsAuditOrAccess: boolean;
  strictestHoursDetected: number | null;
}

export function extractClauseSignals(clauseText: string): ClauseSignals {
  const normalized = clauseText.trim();
  const deadlineMatches = Array.from(
    normalized.matchAll(/\b(\d+)\s*(hours?|hrs?|days?|months?|years?)\b/gi)
  ).map((m) => `${m[1]} ${m[2]}`);

  let strictestHoursDetected: number | null = null;
  for (const m of normalized.matchAll(/\b(\d+)\s*(hours?|hrs?)\b/gi)) {
    const hrs = Number.parseInt(m[1], 10);
    if (Number.isFinite(hrs) && (strictestHoursDetected === null || hrs < strictestHoursDetected)) {
      strictestHoursDetected = hrs;
    }
  }

  return {
    deadlinesDetected: Array.from(new Set(deadlineMatches)),
    mentionsBreachNotification: /\b(breach|incident|supervisory authority|cert-in|notify|notification)\b/i.test(
      normalized
    ),
    mentionsErasureOrDeletion: /\b(erasure|erase|delete|deletion|right to be forgotten|purge|crypto-shred)\b/i.test(
      normalized
    ),
    mentionsCrossBorderRestriction: /\b(prohibit|ban|restrict|block|cross-border|transfer|third country|outside)\b/i.test(
      normalized
    ),
    mentionsLocalizationOrResidency: /\b(localization|localisation|residency|onshore|within|sovereign|exclusively)\b/i.test(
      normalized
    ),
    mentionsRetentionOrWORM: /\b(retain|retention|preserve|worm|immutable|ledger|years?)\b/i.test(
      normalized
    ),
    mentionsAuditOrAccess: /\b(audit|regulator|examiner|inspection|access|supervisory)\b/i.test(
      normalized
    ),
    strictestHoursDetected,
  };
}

export function computeDeterministicBlastRadius(
  baseline: ComplianceAnalysis,
  input: AmendmentInput
): AmendmentSimulation['blastRadius'] {
  const signals = extractClauseSignals(input.clauseText);
  const targetJur = input.simulatedJurisdiction.trim().toLowerCase();

  const affectedServices = new Set<string>();
  const affectedDatabaseRegions = new Set<string>();
  const affectedDataFlows = new Set<string>();
  const affectedAccessPermissions = new Set<string>();
  const affectedPolicies = new Set<string>();
  const affectedConflictIds = new Set<string>();

  for (const reg of baseline.architecture?.regions ?? []) {
    if (
      reg.jurisdiction.toLowerCase() === targetJur ||
      signals.mentionsLocalizationOrResidency ||
      signals.mentionsCrossBorderRestriction
    ) {
      affectedDatabaseRegions.add(`${reg.regionName} (${reg.jurisdiction})`);
    }
  }

  for (const flow of baseline.architecture?.dataFlows ?? []) {
    const touchesJur =
      flow.from.toLowerCase().includes(targetJur) ||
      flow.to.toLowerCase().includes(targetJur) ||
      (targetJur.includes('european') &&
        (flow.from.toLowerCase().includes('eu') || flow.to.toLowerCase().includes('eu'))) ||
      (targetJur.includes('united states') &&
        (flow.from.toLowerCase().includes('us') || flow.to.toLowerCase().includes('us')));

    if ((flow.crossBorder && signals.mentionsCrossBorderRestriction) || touchesJur) {
      affectedDataFlows.add(`${flow.id}: ${flow.from} -> ${flow.to} (${flow.dataType})`);
    }
  }

  for (const rec of baseline.architecture?.recommendations ?? []) {
    const hay = `${rec.title} ${rec.affectedComponent} ${rec.proposedImplementation}`.toLowerCase();
    const relevant =
      (signals.mentionsBreachNotification && /\b(breach|notif|incident|siem|soc|alert)\b/.test(hay)) ||
      (signals.mentionsErasureOrDeletion && /\b(eras|delet|pii|shred|vault)\b/.test(hay)) ||
      (signals.mentionsCrossBorderRestriction && /\b(transfer|relay|cross-border|token|key|kms)\b/.test(hay)) ||
      (signals.mentionsLocalizationOrResidency && /\b(region|shard|local|residen|storage)\b/.test(hay)) ||
      (signals.mentionsRetentionOrWORM && /\b(worm|ledger|retain|retention|immutable)\b/.test(hay)) ||
      (signals.mentionsAuditOrAccess && /\b(audit|rbac|access|examiner)\b/.test(hay));

    if (relevant) {
      affectedServices.add(`${rec.affectedComponent} (${rec.componentLayer})`);
      if (rec.componentLayer === 'ACCESS' || signals.mentionsAuditOrAccess) {
        affectedAccessPermissions.add(`${rec.affectedComponent}: ${rec.title}`);
      }
    }
  }

  if (signals.mentionsBreachNotification) {
    affectedPolicies.add('Breach Notification & Incident Escalation Policy');
  }
  if (signals.mentionsCrossBorderRestriction || signals.mentionsLocalizationOrResidency) {
    affectedPolicies.add('Cross-Border Data Transfer & Residency Policy');
  }
  if (signals.mentionsErasureOrDeletion) {
    affectedPolicies.add('Data Subject Erasure & Crypto-Shredding Policy');
  }
  if (signals.mentionsRetentionOrWORM) {
    affectedPolicies.add('Statutory Retention & WORM Ledger Policy');
  }

  for (const c of baseline.conflicts) {
    const matchesJur =
      c.jurisdictionA.toLowerCase() === targetJur || c.jurisdictionB.toLowerCase() === targetJur;
    const hay = `${c.incompatibilityExplanation} ${c.obligationA} ${c.obligationB}`.toLowerCase();
    const matchesDomain =
      (signals.mentionsBreachNotification && /\b(breach|notif|hour)\b/.test(hay)) ||
      (signals.mentionsErasureOrDeletion && /\b(eras|delet)\b/.test(hay)) ||
      (signals.mentionsCrossBorderRestriction && /\b(transfer|cross-border|scc|local)\b/.test(hay)) ||
      (signals.mentionsRetentionOrWORM && /\b(retain|retention|worm|immutable)\b/.test(hay));

    if (matchesJur || matchesDomain) {
      affectedConflictIds.add(c.id);
    }
  }

  return {
    affectedServices: Array.from(affectedServices),
    affectedDatabaseRegions: Array.from(affectedDatabaseRegions),
    affectedDataFlows: Array.from(affectedDataFlows),
    affectedAccessPermissions: Array.from(affectedAccessPermissions),
    affectedPolicies: Array.from(affectedPolicies),
    affectedConflictIds: Array.from(affectedConflictIds),
  };
}

/**
 * Pure deterministic simulation builder usable both as an offline/standalone
 * test engine and as a cross-check baseline for Agent 05.
 */
export function buildSimulationDiffDeterministically(
  baseline: ComplianceAnalysis,
  input: AmendmentInput
): AmendmentSimulation {
  if (baseline.status !== 'COMPLETED') {
    throw new Error('Cannot simulate an amendment on an incomplete baseline analysis.');
  }
  const signals = extractClauseSignals(input.clauseText);
  const blastRadius = computeDeterministicBlastRadius(baseline, input);
  const targetJur = input.simulatedJurisdiction.trim().toLowerCase();

  const affectedObligations: AmendmentSimulation['affectedObligations'] = baseline.obligations
    .filter((o) => {
      const sameJur = o.jurisdiction.toLowerCase() === targetJur;
      const hay = `${o.summary} ${o.conditions}`.toLowerCase();
      return (
        sameJur &&
        ((signals.mentionsBreachNotification && /\b(breach|notif|incident)\b/.test(hay)) ||
          (signals.mentionsCrossBorderRestriction && /\b(transfer|cross-border|third country)\b/.test(hay)) ||
          (signals.mentionsErasureOrDeletion && /\b(eras|delet)\b/.test(hay)) ||
          (signals.mentionsRetentionOrWORM && /\b(retain|preserv|record)\b/.test(hay)))
      );
    })
    .map((o) => {
      const impactCategory: AmendmentImpactTag =
        signals.mentionsCrossBorderRestriction || signals.strictestHoursDetected !== null
          ? 'NEWLY_UNRESOLVED'
          : 'NEWLY_AFFECTED';
      return {
        obligationId: o.id,
        jurisdiction: o.jurisdiction,
        previousRequirement: `${o.statute} ${o.sectionId}: ${o.summary}${
          o.deadline ? ` (Deadline: ${o.deadline})` : ''
        }`,
        simulatedNewRequirement: `${input.hypotheticalSectionLabel || 'Simulated Draft'}: ${input.clauseText.trim()}`,
        impactCategory,
        explanation: `Simulated clause in ${input.simulatedJurisdiction} modifies or tightens ${o.sectionId}.`,
      };
    });

  const conflictChanges: AmendmentSimulation['conflictChanges'] = [];
  for (const conflictId of blastRadius.affectedConflictIds) {
    const existing = baseline.conflicts.find((c) => c.id === conflictId);
    if (!existing) continue;
    const escalated =
      signals.mentionsCrossBorderRestriction || signals.strictestHoursDetected !== null;
    conflictChanges.push({
      conflictId: existing.id,
      previousClassification: existing.classification,
      previousSeverity: existing.severity,
      newClassification:
        existing.classification === 'COMPATIBLE_OBLIGATIONS' && escalated
          ? 'CONDITIONAL_CONFLICT'
          : existing.classification,
      newSeverity: escalated ? 'CRITICAL' : existing.severity,
      statusTag: escalated ? 'NEWLY_UNRESOLVED' : 'PREVIOUSLY_AFFECTED',
      changeSummary: `Reevaluated due to simulated ${input.simulatedJurisdiction} draft clause (${input.hypotheticalSectionLabel || 'Draft Clause'}).`,
    });
  }

  if (conflictChanges.length === 0) {
    conflictChanges.push({
      conflictId: 'SIM-CNF-01',
      previousClassification: 'NONE',
      previousSeverity: 'NONE',
      newClassification: 'CONDITIONAL_CONFLICT',
      newSeverity: signals.strictestHoursDetected && signals.strictestHoursDetected <= 12 ? 'CRITICAL' : 'HIGH',
      statusTag: 'NEWLY_AFFECTED',
      changeSummary: `Simulated draft clause introduces new compliance constraints in ${input.simulatedJurisdiction}.`,
    });
  }

  const architectureImpacts: AmendmentSimulation['architectureImpacts'] = (
    baseline.architecture?.recommendations ?? []
  )
    .filter((rec) =>
      blastRadius.affectedServices.some((s) => s.startsWith(rec.affectedComponent))
    )
    .map((rec) => ({
      component: rec.affectedComponent,
      previousSafeguard: rec.proposedImplementation,
      requiredUpdate: `Re-architect ${rec.affectedComponent} to satisfy ${input.hypotheticalSectionLabel || 'simulated draft'} (${signals.deadlinesDetected.join(', ') || 'residency/transfer delta'}).`,
      severity: signals.strictestHoursDetected !== null && signals.strictestHoursDetected <= 12 ? 'CRITICAL' : 'HIGH',
    }));

  const policyUpdates: string[] = [
    ...blastRadius.affectedPolicies.map(
      (p) => `Update ${p} for simulated ${input.simulatedJurisdiction} clause.`
    ),
  ];
  if (signals.deadlinesDetected.length > 0) {
    policyUpdates.push(
      `Align automated SLA/notification thresholds to strictest detected deadline (${signals.deadlinesDetected.join(', ')}).`
    );
  }

  const rightsNote = signals.mentionsBreachNotification || signals.mentionsErasureOrDeletion
    ? `Mandatory rights impact detected (${[
        signals.mentionsBreachNotification ? 'Breach Notification Window' : null,
        signals.mentionsErasureOrDeletion ? 'Erasure Right' : null,
      ]
        .filter(Boolean)
        .join(' & ')}): simulated clause must not weaken baseline statutory protections.`
    : 'No direct statutory weakening of baseline erasure or breach notification windows detected, subject to counsel verification.';

  return {
    id: `sim_${crypto.randomBytes(5).toString('hex')}`,
    versionNumber: baseline.amendments.length + 2,
    createdAt: new Date().toISOString(),
    label: 'SIMULATED — NOT VERIFIED LAW',
    simulatedJurisdiction: input.simulatedJurisdiction.trim(),
    hypotheticalSectionLabel: input.hypotheticalSectionLabel.trim() || 'Hypothetical Draft Clause',
    effectiveDate: input.effectiveDate.trim() || 'Not specified',
    clauseText: input.clauseText.trim(),
    summary: `Deterministic simulated impact analysis for ${input.simulatedJurisdiction} (${input.hypotheticalSectionLabel || 'Draft Clause'}) affecting ${blastRadius.affectedServices.length} service(s) and ${conflictChanges.length} conflict record(s).`,
    blastRadius,
    affectedObligations,
    conflictChanges,
    architectureImpacts,
    policyUpdates,
    protectedRightsReassessment: rightsNote,
    remainingUnresolved: [
      `Simulated clause (${input.hypotheticalSectionLabel || 'Draft Clause'}) is un-enacted and requires legal counsel sign-off before deployment changes.`,
    ],
    humanReviewRequired: [
      `Counsel review required for ${input.simulatedJurisdiction} simulated amendment before modifying production policy.`,
    ],
  };
}

/**
 * Merges Agent 05 LLM output with deterministic blast-radius checks and enforces
 * simulation isolation invariants.
 */
export function finalizeAmendmentSimulation(
  baseline: ComplianceAnalysis,
  input: AmendmentInput,
  aiDraft: Omit<AmendmentSimulation, 'id' | 'versionNumber' | 'createdAt' | 'label' | 'simulatedJurisdiction' | 'hypotheticalSectionLabel' | 'effectiveDate' | 'clauseText'>
): AmendmentSimulation {
  const detRadius = computeDeterministicBlastRadius(baseline, input);
  const mergeUnique = (a: string[], b: string[]) => Array.from(new Set([...a, ...b]));

  return {
    id: `sim_${crypto.randomBytes(5).toString('hex')}`,
    createdAt: new Date().toISOString(),
    versionNumber: baseline.amendments.length + 2,
    label: 'SIMULATED — NOT VERIFIED LAW',
    simulatedJurisdiction: input.simulatedJurisdiction.trim(),
    hypotheticalSectionLabel:
      input.hypotheticalSectionLabel.trim() || 'Hypothetical Draft Clause',
    effectiveDate: input.effectiveDate.trim() || 'Not specified',
    clauseText: input.clauseText.trim(),
    summary: aiDraft.summary,
    blastRadius: {
      affectedServices: mergeUnique(aiDraft.blastRadius.affectedServices, detRadius.affectedServices),
      affectedDatabaseRegions: mergeUnique(
        aiDraft.blastRadius.affectedDatabaseRegions,
        detRadius.affectedDatabaseRegions
      ),
      affectedDataFlows: mergeUnique(
        aiDraft.blastRadius.affectedDataFlows,
        detRadius.affectedDataFlows
      ),
      affectedAccessPermissions: mergeUnique(
        aiDraft.blastRadius.affectedAccessPermissions,
        detRadius.affectedAccessPermissions
      ),
      affectedPolicies: mergeUnique(aiDraft.blastRadius.affectedPolicies, detRadius.affectedPolicies),
      affectedConflictIds: mergeUnique(
        aiDraft.blastRadius.affectedConflictIds,
        detRadius.affectedConflictIds
      ),
    },
    affectedObligations: aiDraft.affectedObligations,
    conflictChanges: aiDraft.conflictChanges,
    architectureImpacts: aiDraft.architectureImpacts,
    policyUpdates: aiDraft.policyUpdates,
    protectedRightsReassessment: aiDraft.protectedRightsReassessment,
    remainingUnresolved: aiDraft.remainingUnresolved,
    humanReviewRequired:
      aiDraft.humanReviewRequired.length > 0
        ? aiDraft.humanReviewRequired
        : [
            `Human legal review required for simulated ${input.simulatedJurisdiction} amendment.`,
          ],
  };
}

/**
 * Builds a pre-verified baseline ComplianceAnalysis directly from indexed corpus chunks
 * so the Amendment Simulator (Agent 05) is independently testable without first running
 * the full multi-agent pipeline. Every citation is verified verbatim against `documents`
 * at runtime via `verifier.ts` — zero fabricated citations are ever emitted.
 */
export function buildStandaloneSimulatorBaseline(
  documents: CorpusDocument[],
  featureTitle = 'Global Cross-Border FinTech Settlement & Real-Time Fraud Analytics Platform',
  featureDescription = 'Multi-region payment settlement and fraud analytics architecture across EU, India, and US jurisdictions.'
): ComplianceAnalysis {
  if (documents.length < 2) {
    throw new Error(
      'At least 2 indexed corpus documents across different jurisdictions are required to construct a standalone simulator baseline.'
    );
  }

  const findChunkMatching = (pattern: RegExp) => {
    for (const doc of documents) {
      for (const chunk of doc.chunks) {
        if (pattern.test(`${chunk.sectionId} ${chunk.text}`)) {
          return { doc, chunk };
        }
      }
    }
    return null;
  };

  const picks = [
    findChunkMatching(/Article\s*17|Right to erasure/i),
    findChunkMatching(/Article\s*33|72 hours/i),
    findChunkMatching(/Article\s*44|Article\s*46|transfers/i),
    findChunkMatching(/Clause\s*2|stored in a system only in India/i),
    findChunkMatching(/Section\s*4|CERT-In|6 hours/i),
    findChunkMatching(/Rule\s*17a-4\(a\)|Rule\s*17a-4\(f\)|not less than six years/i),
  ].filter((x): x is { doc: CorpusDocument; chunk: CorpusDocument['chunks'][number] } => Boolean(x));

  // Fallback to first chunk per document if custom documents were uploaded
  const selectedPairs =
    picks.length >= 2
      ? picks
      : documents.slice(0, 4).flatMap((doc) =>
          doc.chunks.slice(0, 1).map((chunk) => ({ doc, chunk }))
        );

  const obligations: ExtractedObligation[] = selectedPairs.map(({ doc, chunk }, idx) => {
    const firstSentence =
      chunk.text
        .split('\n')
        .filter((line) => line.trim().length >= 30 && !line.trim().startsWith(chunk.sectionId))
        .join(' ')
        .slice(0, 220)
        .trim() || chunk.text.slice(0, 200).trim();

    const citation = buildVerifiedCitation(
      {
        evidenceId: chunk.id,
        documentId: doc.id,
        sectionId: chunk.sectionId,
        verbatimQuote: firstSentence,
      },
      documents,
      doc.jurisdiction
    );

    const isErasure = /erasure|delete/i.test(chunk.text);
    const isBreach = /breach|6 hours|72 hours/i.test(chunk.text);
    const deadlineMatch = chunk.text.match(/\b(\d+\s*(?:hours?|days?|years?)|without undue delay)\b/i);

    return {
      id: `OBL-${String(idx + 1).padStart(2, '0')}`,
      jurisdiction: doc.jurisdiction,
      statute: doc.statuteTitle,
      sectionId: chunk.sectionId,
      type: isErasure ? 'STATUTORY_RIGHT' : 'MANDATORY_DUTY',
      summary: `${chunk.sectionHeading || chunk.sectionId} (${doc.jurisdiction})`,
      conditions: 'Verified directly from indexed corpus chunk',
      deadline: deadlineMatch ? deadlineMatch[1] : null,
      territorialScope: doc.jurisdiction,
      protectedRight: isErasure || isBreach,
      citation,
    };
  });

  const evidenceRecords = selectedPairs.map(({ doc, chunk }, idx) => ({
    id: obligations[idx].citation.evidenceId,
    documentId: doc.id,
    documentName: doc.name,
    jurisdiction: doc.jurisdiction,
    statuteTitle: doc.statuteTitle,
    sectionId: chunk.sectionId,
    pageNumber: chunk.pageNumber,
    verbatimQuote: obligations[idx].citation.verbatimQuote,
    relatedObligation: obligations[idx].summary,
    verificationStatus: obligations[idx].citation.verificationStatus,
    verificationNotes: obligations[idx].citation.verificationNotes,
  }));

  const conflicts: RegulatoryConflict[] = [];
  for (let i = 0; i < obligations.length; i++) {
    for (let j = i + 1; j < obligations.length; j++) {
      const a = obligations[i];
      const b = obligations[j];
      if (a.jurisdiction.toLowerCase() === b.jurisdiction.toLowerCase()) continue;
      if (conflicts.length >= 2) break;

      const isErasureVsRetention =
        (/erasure|delete/i.test(a.citation.verbatimQuote) &&
          /six years|WORM|preserve/i.test(b.citation.verbatimQuote)) ||
        (/six years|WORM|preserve/i.test(a.citation.verbatimQuote) &&
          /erasure|delete/i.test(b.citation.verbatimQuote));

      const isBreachPair =
        /breach|incident/i.test(a.citation.verbatimQuote) &&
        /breach|incident/i.test(b.citation.verbatimQuote);

      if (!isErasureVsRetention && !isBreachPair && conflicts.length > 0) continue;

      const candidate: RegulatoryConflict = {
        id: `CNF-${String(conflicts.length + 1).padStart(2, '0')}`,
        classification: isErasureVsRetention
          ? 'CONDITIONAL_CONFLICT'
          : isBreachPair
          ? 'COMPATIBLE_OBLIGATIONS'
          : 'CONDITIONAL_CONFLICT',
        jurisdictionA: a.jurisdiction,
        statuteA: a.statute,
        sectionA: a.sectionId,
        quoteA: a.citation.verbatimQuote,
        evidenceIdA: a.citation.evidenceId,
        documentIdA: a.citation.documentId,
        obligationA: a.summary,
        jurisdictionB: b.jurisdiction,
        statuteB: b.statute,
        sectionB: b.sectionId,
        quoteB: b.citation.verbatimQuote,
        evidenceIdB: b.citation.evidenceId,
        documentIdB: b.citation.documentId,
        obligationB: b.summary,
        incompatibilityExplanation: isErasureVsRetention
          ? 'Data subject erasure duties collide with statutory immutable ledger retention requirements unless PII and ledger records are architecturally decoupled.'
          : isBreachPair
          ? 'Dual breach reporting deadlines coexist and are simultaneously satisfied by automating alerts to meet the strictest statutory window.'
          : 'Cross-jurisdictional processing requirements intersect and require regional partitioning and transfer controls.',
        triggerConditions: 'Triggered when cross-border customer records span both statutory regimes.',
        severity: isErasureVsRetention ? 'HIGH' : 'MEDIUM',
        recommendedWorkaround: isErasureVsRetention
          ? 'Isolate PII in a regional crypto-shredding vault separate from the immutable financial ledger.'
          : 'Configure P1 SIEM escalation workflow at the strictest statutory SLA.',
        remainingUncertainty: 'Requires legal counsel confirmation of statutory exception boundaries.',
        affectedComponents: isErasureVsRetention
          ? ['Regional PII Vault', 'Immutable Financial Ledger']
          : ['SIEM Incident Escalation Pipeline'],
        verificationStatus: 'UNVERIFIED',
        verificationNotes: '',
        requiresLegalReview: true,
      };
      conflicts.push(verifyConflictRecord(candidate, documents));
    }
  }

  const recommendations: ArchitectureRecommendation[] = [
    {
      id: 'ARCH-01',
      title: 'Regional PII Vault with Crypto-Shredding',
      componentLayer: 'STORAGE',
      affectedComponent: 'Regional PII Vault',
      requirementAddressed: 'Preserve statutory erasure rights alongside immutable ledger duties',
      proposedImplementation:
        'Encrypt subject PII with per-user DEKs in regional storage and support verifiable key destruction for erasure without altering immutable ledger entries.',
      remainingConsiderations: 'Validate statutory legal-obligation retention carve-outs with counsel.',
      supportingObligationIds: obligations.slice(0, 2).map((o) => o.id),
      supportingEvidenceIds: obligations.slice(0, 2).map((o) => o.citation.evidenceId),
      requiresLegalReview: true,
    },
    {
      id: 'ARCH-02',
      title: 'Strictest-SLA Automated Breach Notification Pipeline',
      componentLayer: 'GOVERNANCE',
      affectedComponent: 'SIEM Incident Pipeline',
      requirementAddressed: 'Preserve all statutory breach notification windows without delay',
      proposedImplementation:
        'Trigger automated supervisory authority and CERT-In reporting templates within the shortest verified statutory deadline.',
      remainingConsiderations: 'Confirm regional authority contact routing.',
      supportingObligationIds: obligations.slice(0, 2).map((o) => o.id),
      supportingEvidenceIds: obligations.slice(0, 2).map((o) => o.citation.evidenceId),
      requiresLegalReview: true,
    },
  ];

  const { assessment, auditedRecommendations } = evaluateMandatoryRightsProtection(
    obligations,
    recommendations
  );

  const uniqueJurisdictions = Array.from(new Set(obligations.map((o) => o.jurisdiction)));
  const now = new Date().toISOString();

  const allStatuses = [
    ...evidenceRecords.map((e) => e.verificationStatus),
    ...obligations.map((o) => o.citation.verificationStatus),
    ...conflicts.map((c) => c.verificationStatus),
  ];

  return {
    id: `an_fix_${crypto.randomBytes(5).toString('hex')}`,
    version: 1,
    status: 'COMPLETED',
    createdAt: now,
    updatedAt: now,
    featureTitle,
    featureDescription,
    jurisdictions: uniqueJurisdictions,
    documentIds: documents.map((d) => d.id),
    agentLogs: [
      {
        agentId: 'AGENT_01',
        name: 'Legal Researcher',
        role: 'Pre-verified corpus excerpt baseline fixture',
        status: 'COMPLETED',
        startedAt: now,
        completedAt: now,
        durationMs: 2,
        inputSummary: `${documents.length} corpus documents`,
        outputSummary: `Deterministic pre-verified fixture (${evidenceRecords.length} verbatim passages verified)`,
      },
      {
        agentId: 'AGENT_02',
        name: 'Obligation Extractor',
        role: 'Pre-verified obligation baseline fixture',
        status: 'COMPLETED',
        startedAt: now,
        completedAt: now,
        durationMs: 2,
        inputSummary: `${evidenceRecords.length} verbatim passages`,
        outputSummary: `Deterministic pre-verified fixture (${obligations.length} obligations verified)`,
      },
      {
        agentId: 'AGENT_03',
        name: 'Regulatory Conflict Detector',
        role: 'Pre-verified conflict matrix baseline fixture',
        status: 'COMPLETED',
        startedAt: now,
        completedAt: now,
        durationMs: 2,
        inputSummary: `${obligations.length} obligations`,
        outputSummary: `Deterministic pre-verified fixture (${conflicts.length} two-sided conflicts verified)`,
      },
      {
        agentId: 'AGENT_04',
        name: 'Compliance Architecture Engineer',
        role: 'Pre-verified baseline topology & rights check',
        status: 'COMPLETED',
        startedAt: now,
        completedAt: now,
        durationMs: 2,
        inputSummary: `${conflicts.length} conflict entries`,
        outputSummary: `Deterministic pre-verified fixture (Rights: ${assessment.overallStatus})`,
      },
      {
        agentId: 'AGENT_05',
        name: 'Regulatory Amendment Monitor',
        role: 'Evaluates hypothetical amendments and calculates compliance blast-radius',
        status: 'IDLE',
        startedAt: null,
        completedAt: null,
        durationMs: null,
        inputSummary: 'Ready for independent Agent 05 amendment simulation',
        outputSummary: 'Awaiting hypothetical amendment injection',
      },
    ],
    evidenceRecords,
    obligations,
    conflicts,
    architecture: {
      overview:
        'Pre-verified standalone simulator baseline built strictly from indexed corpus documents to enable independent Agent 05 amendment testing.',
      regions: uniqueJurisdictions.map((jur, idx) => ({
        id: `REG-${idx + 1}`,
        regionName: `${jur} Primary Shard`,
        jurisdiction: jur,
        residencyConstraint: `Regional partition scoped to ${jur} statutes`,
        encryptionControl: 'KMS per-region envelope encryption',
        dataClasses: ['Payment Payloads', 'Subject PII', 'Security Logs'],
        supportingEvidenceIds: evidenceRecords
          .filter((e) => e.jurisdiction === jur)
          .map((e) => e.id),
      })),
      dataFlows:
        uniqueJurisdictions.length >= 2
          ? [
              {
                id: 'FLOW-01',
                from: `${uniqueJurisdictions[0]} Edge`,
                to: `${uniqueJurisdictions[uniqueJurisdictions.length - 1]} Analytics`,
                dataType: 'Pseudonymized Transaction Metadata',
                crossBorder: true,
                allowed: true,
                controlMechanism: 'Tokenized payload + SCC transfer guard',
                supportingEvidenceIds: evidenceRecords.slice(0, 2).map((e) => e.id),
              },
            ]
          : [],
      recommendations: auditedRecommendations,
      rightsProtection: assessment,
    },
    policySpec: {
      generatedAt: now,
      jurisdictions: uniqueJurisdictions,
      featureDescription,
      obligationsSummary: obligations.map((o) => `${o.id}: ${o.summary}`),
      requiredTechnicalControls: auditedRecommendations.map((r) => `${r.id}: ${r.title}`),
      dataStorageRequirements: ['Maintain regional shard boundaries per indexed statutory directives.'],
      dataAccessConditions: ['Enforce RBAC and audit logging on cross-border inspection paths.'],
      retentionRequirements: ['Preserve financial ledger records per verified statutory windows.'],
      deletionRequirements: ['Support verified erasure without violating mandatory retention carve-outs.'],
      notificationRequirements: ['Trigger breach workflows within strictest verified deadline.'],
      outstandingUncertainties: ['Run full 5-agent LLM analysis or counsel review for exhaustive cross-clause coverage.'],
      humanReviewRequirements: ['Counsel sign-off required prior to production policy adoption.'],
      evidenceTrace: obligations.slice(0, 3).map((o) => ({
        policySection: o.sectionId,
        requirement: o.summary,
        evidenceIds: [o.citation.evidenceId],
        verificationStatus: o.citation.verificationStatus,
      })),
    },
    amendments: [],
    verificationSummary: {
      verifiedCount: allStatuses.filter((s) => s === 'VERIFIED').length,
      unverifiedCount: allStatuses.filter((s) => s === 'UNVERIFIED').length,
      conflictingEvidenceCount: allStatuses.filter((s) => s === 'CONFLICTING_EVIDENCE').length,
      simulatedCount: 0,
      rejectedFabrications: [],
    },
    pendingReassessments: 0,
  };
}
