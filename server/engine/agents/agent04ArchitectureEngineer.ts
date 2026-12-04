import { Type } from '@google/genai';
import { z } from 'zod';
import {
  ArchitectureRecommendation,
  ComplianceArchitecture,
  ExtractedObligation,
  PolicySpec,
  RegulatoryConflict,
} from '../../../src/types/lexforge';
import {
  getGeminiClient,
  LEXFORGE_MODEL_CONFIG,
  withRetry,
} from '../../config/modelConfig';
import { evaluateMandatoryRightsProtection } from '../verifier';

const Agent04OutputSchema = z.object({
  architecture: z.object({
    overview: z.string(),
    regions: z.array(
      z.object({
        id: z.string(),
        regionName: z.string(),
        jurisdiction: z.string(),
        dataClasses: z.array(z.string()),
        encryptionControl: z.string(),
        residencyConstraint: z.string(),
        supportingEvidenceIds: z.array(z.string()),
      })
    ),
    dataFlows: z.array(
      z.object({
        id: z.string(),
        from: z.string(),
        to: z.string(),
        dataType: z.string(),
        controlMechanism: z.string(),
        crossBorder: z.boolean(),
        allowed: z.boolean(),
        supportingEvidenceIds: z.array(z.string()),
      })
    ),
    recommendations: z.array(
      z.object({
        id: z.string(),
        title: z.string(),
        requirementAddressed: z.string(),
        supportingObligationIds: z.array(z.string()),
        supportingEvidenceIds: z.array(z.string()),
        proposedImplementation: z.string(),
        affectedComponent: z.string(),
        componentLayer: z.enum([
          'INGESTION',
          'STORAGE',
          'ACCESS',
          'SECURITY',
          'GOVERNANCE',
        ]),
        remainingConsiderations: z.string(),
        requiresLegalReview: z.boolean(),
      })
    ),
  }),
  policySpec: z.object({
    obligationsSummary: z.array(z.string()),
    requiredTechnicalControls: z.array(z.string()),
    dataStorageRequirements: z.array(z.string()),
    dataAccessConditions: z.array(z.string()),
    retentionRequirements: z.array(z.string()),
    deletionRequirements: z.array(z.string()),
    notificationRequirements: z.array(z.string()),
    outstandingUncertainties: z.array(z.string()),
    humanReviewRequirements: z.array(z.string()),
    evidenceTrace: z.array(
      z.object({
        policySection: z.string(),
        requirement: z.string(),
        evidenceIds: z.array(z.string()),
      })
    ),
  }),
});

export async function runAgent04ArchitectureEngineer(params: {
  featureTitle: string;
  featureDescription: string;
  jurisdictions: string[];
  obligations: ExtractedObligation[];
  conflicts: RegulatoryConflict[];
}): Promise<{
  architecture: ComplianceArchitecture;
  policySpec: PolicySpec;
}> {
  const { featureTitle, featureDescription, jurisdictions, obligations, conflicts } = params;

  const verifiedObligations = obligations.filter(
    (o) => o.citation.verificationStatus === 'VERIFIED'
  );
  const verifiedEvidenceIds = new Set(
    verifiedObligations.map((o) => o.citation.evidenceId)
  );

  const obligationsSummaryBlock = verifiedObligations
    .map(
      (o) =>
        `${o.id} [${o.jurisdiction} | ${o.statute} ${o.sectionId} | EV:${o.citation.evidenceId} | ${o.type} | Deadline:${o.deadline ?? 'None'} | ProtectedRight:${o.protectedRight ? 'YES' : 'NO'}]: ${o.summary}`
    )
    .join('\n');

  const conflictsSummaryBlock = conflicts
    .map(
      (c) =>
        `${c.id} [${c.classification} | ${c.severity} | ${c.verificationStatus}]: ${c.jurisdictionA} (${c.sectionA}, EV:${c.evidenceIdA}) vs ${c.jurisdictionB} (${c.sectionB}, EV:${c.evidenceIdB}) -> ${c.incompatibilityExplanation} | Workaround hint: ${c.recommendedWorkaround}`
    )
    .join('\n');

  const ai = getGeminiClient();

  const rawText = await withRetry('Agent 04 Architecture Engineer', async (modelId) => {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: `PROPOSED PRODUCT FEATURE:
Title: ${featureTitle}
Description: ${featureDescription}
Jurisdictions: ${jurisdictions.join(', ')}

VERIFIED STATUTORY OBLIGATIONS:
${obligationsSummaryBlock || 'None verified in corpus.'}

DETECTED CONFLICTS:
${conflictsSummaryBlock || 'None detected.'}

Design a concrete, implementable compliant technical architecture and formal policy specification strictly grounded in the verified obligation and evidence IDs above.`,
      config: {
        systemInstruction: `You are AGENT 04 — COMPLIANCE ARCHITECTURE ENGINEER in LexForge.
CORE ENGINEERING & RIGHTS PROTECTION RULES:
1. Translate ONLY verified obligations and conflicts into concrete engineering components: regional data shards, tokenized/pseudonymized cross-border relays, KMS/BYOK encryption boundaries, RBAC/ABAC audit portals, retention-vs-erasure separation (e.g. separating PII vaults with crypto-shredding from immutable financial/audit ledgers), and automated breach notification timers.
2. Every recommendation, region, data flow, and policyTrace item MUST cite ONLY real Evidence IDs (EV-...) and Obligation IDs (OBL-...) provided in the prompt.
3. NON-NEGOTIABLE RIGHTS PROTECTION:
   - Never weaken, ignore, bypass, or downgrade mandatory rights to erasure or breach notification windows.
   - Always preserve the STRICTEST verified breach notification deadline (e.g. if one jurisdiction requires 6 hours and another 72 hours, engineer automated alerting well within 6 hours while fulfilling both regulatory formats).
   - Preserve exact statutory exceptions rather than inventing blanket exemptions.
4. Never present a technical workaround as "legally guaranteed" or "legally approved". Explicitly flag remaining considerations and human legal counsel review items.
5. Cover all 5 architecture layers (INGESTION, STORAGE, ACCESS, SECURITY, GOVERNANCE) with concrete, named system components.`,
        thinkingConfig: { thinkingLevel: LEXFORGE_MODEL_CONFIG.deepThinkingLevel },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            architecture: {
              type: Type.OBJECT,
              properties: {
                overview: { type: Type.STRING },
                regions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      regionName: { type: Type.STRING },
                      jurisdiction: { type: Type.STRING },
                      dataClasses: { type: Type.ARRAY, items: { type: Type.STRING } },
                      encryptionControl: { type: Type.STRING },
                      residencyConstraint: { type: Type.STRING },
                      supportingEvidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: [
                      'id',
                      'regionName',
                      'jurisdiction',
                      'dataClasses',
                      'encryptionControl',
                      'residencyConstraint',
                      'supportingEvidenceIds',
                    ],
                  },
                },
                dataFlows: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      from: { type: Type.STRING },
                      to: { type: Type.STRING },
                      dataType: { type: Type.STRING },
                      controlMechanism: { type: Type.STRING },
                      crossBorder: { type: Type.BOOLEAN },
                      allowed: { type: Type.BOOLEAN },
                      supportingEvidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: [
                      'id',
                      'from',
                      'to',
                      'dataType',
                      'controlMechanism',
                      'crossBorder',
                      'allowed',
                      'supportingEvidenceIds',
                    ],
                  },
                },
                recommendations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      id: { type: Type.STRING },
                      title: { type: Type.STRING },
                      requirementAddressed: { type: Type.STRING },
                      supportingObligationIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                      supportingEvidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                      proposedImplementation: { type: Type.STRING },
                      affectedComponent: { type: Type.STRING },
                      componentLayer: {
                        type: Type.STRING,
                        enum: ['INGESTION', 'STORAGE', 'ACCESS', 'SECURITY', 'GOVERNANCE'],
                      },
                      remainingConsiderations: { type: Type.STRING },
                      requiresLegalReview: { type: Type.BOOLEAN },
                    },
                    required: [
                      'id',
                      'title',
                      'requirementAddressed',
                      'supportingObligationIds',
                      'supportingEvidenceIds',
                      'proposedImplementation',
                      'affectedComponent',
                      'componentLayer',
                      'remainingConsiderations',
                      'requiresLegalReview',
                    ],
                  },
                },
              },
              required: ['overview', 'regions', 'dataFlows', 'recommendations'],
            },
            policySpec: {
              type: Type.OBJECT,
              properties: {
                obligationsSummary: { type: Type.ARRAY, items: { type: Type.STRING } },
                requiredTechnicalControls: { type: Type.ARRAY, items: { type: Type.STRING } },
                dataStorageRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                dataAccessConditions: { type: Type.ARRAY, items: { type: Type.STRING } },
                retentionRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                deletionRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                notificationRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                outstandingUncertainties: { type: Type.ARRAY, items: { type: Type.STRING } },
                humanReviewRequirements: { type: Type.ARRAY, items: { type: Type.STRING } },
                evidenceTrace: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      policySection: { type: Type.STRING },
                      requirement: { type: Type.STRING },
                      evidenceIds: { type: Type.ARRAY, items: { type: Type.STRING } },
                    },
                    required: ['policySection', 'requirement', 'evidenceIds'],
                  },
                },
              },
              required: [
                'obligationsSummary',
                'requiredTechnicalControls',
                'dataStorageRequirements',
                'dataAccessConditions',
                'retentionRequirements',
                'deletionRequirements',
                'notificationRequirements',
                'outstandingUncertainties',
                'humanReviewRequirements',
                'evidenceTrace',
              ],
            },
          },
          required: ['architecture', 'policySpec'],
        },
      },
    });
    return response.text ?? '{}';
  });

  const parsed = Agent04OutputSchema.parse(JSON.parse(rawText));

  const filterEvidenceIds = (ids: string[]) =>
    ids.filter((id) => verifiedEvidenceIds.has(id));

  const cleanRecs: ArchitectureRecommendation[] = parsed.architecture.recommendations.map(
    (rec, idx) => ({
      id: rec.id || `ARCH-${String(idx + 1).padStart(2, '0')}`,
      title: rec.title,
      componentLayer: rec.componentLayer,
      affectedComponent: rec.affectedComponent,
      requirementAddressed: rec.requirementAddressed,
      proposedImplementation: rec.proposedImplementation,
      remainingConsiderations: rec.remainingConsiderations,
      supportingObligationIds: rec.supportingObligationIds,
      supportingEvidenceIds: filterEvidenceIds(rec.supportingEvidenceIds),
      requiresLegalReview: rec.requiresLegalReview,
    })
  );

  const { assessment, auditedRecommendations } = evaluateMandatoryRightsProtection(
    obligations,
    cleanRecs
  );

  const architecture: ComplianceArchitecture = {
    overview: parsed.architecture.overview,
    regions: parsed.architecture.regions.map((r, idx) => ({
      ...r,
      id: r.id || `REG-${idx + 1}`,
      supportingEvidenceIds: filterEvidenceIds(r.supportingEvidenceIds),
    })),
    dataFlows: parsed.architecture.dataFlows.map((f, idx) => ({
      ...f,
      id: f.id || `FLOW-${idx + 1}`,
      supportingEvidenceIds: filterEvidenceIds(f.supportingEvidenceIds),
    })),
    recommendations: auditedRecommendations,
    rightsProtection: assessment,
  };

  const policySpec: PolicySpec = {
    featureDescription,
    jurisdictions,
    generatedAt: new Date().toISOString(),
    ...parsed.policySpec,
    evidenceTrace: parsed.policySpec.evidenceTrace.map((t) => {
      const validIds = filterEvidenceIds(t.evidenceIds);
      return {
        ...t,
        evidenceIds: validIds,
        verificationStatus: validIds.length > 0 ? 'VERIFIED' : 'UNVERIFIED',
      };
    }),
  };

  return { architecture, policySpec };
}
