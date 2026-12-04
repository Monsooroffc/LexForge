import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLegalDocument } from './documentParser';
import {
  evaluateMandatoryRightsProtection,
  verifyCitationAgainstCorpus,
  verifyConflictRecord,
} from './verifier';
import {
  ArchitectureRecommendation,
  ExtractedObligation,
  RegulatoryConflict,
} from '../../src/types/lexforge';

async function buildSampleCorpus() {
  const euDoc = await parseLegalDocument({
    fileName: 'EU_GDPR_Test.txt',
    fileType: 'TXT',
    jurisdiction: 'European Union',
    statuteTitle: 'GDPR',
    rawText: `[Page 1]
Article 17 - Right to erasure
The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay.

[Page 2]
Article 33 - Notification of a personal data breach
In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the supervisory authority.`,
  });

  const usDoc = await parseLegalDocument({
    fileName: 'US_SEC_Test.txt',
    fileType: 'TXT',
    jurisdiction: 'United States',
    statuteTitle: 'SEC Rule 17a-4',
    rawText: `[Page 1]
Rule 17a-4(b) - Financial Record Retention
Every member, broker and dealer must preserve for a period of not less than six years all account ledgers, transaction journals, and customer financial records.`,
  });

  return [euDoc, usDoc];
}

test('TEST 02 — Exact verbatim citation is VERIFIED with source offsets and page reference', async () => {
  const corpus = await buildSampleCorpus();
  const res = verifyCitationAgainstCorpus(
    {
      documentId: corpus[0].id,
      sectionId: 'Article 17',
      verbatimQuote:
        'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay.',
    },
    corpus
  );

  assert.equal(res.verified, true);
  assert.equal(res.status, 'VERIFIED');
  assert.equal(res.matchedDocument?.id, corpus[0].id);
  assert.equal(res.matchedChunk?.pageNumber, 1);
  assert.notEqual(res.matchedCharStart, null);
});

test('TEST 03 — Fabricated or altered quotation is rejected as UNVERIFIED', async () => {
  const corpus = await buildSampleCorpus();
  const res = verifyCitationAgainstCorpus(
    {
      documentId: corpus[0].id,
      sectionId: 'Article 17',
      verbatimQuote:
        'Controllers may ignore data subject erasure requests whenever analytics databases are distributed globally.',
    },
    corpus
  );

  assert.equal(res.verified, false);
  assert.equal(res.status, 'UNVERIFIED');
  assert.match(res.reason, /Rejected/i);
});

test('TEST 04 — Missing corpus returns UNVERIFIED rather than inventing a citation', () => {
  const res = verifyCitationAgainstCorpus(
    {
      sectionId: 'Article 17',
      verbatimQuote: 'Some claimed statutory obligation text that has no corpus.',
    },
    []
  );

  assert.equal(res.verified, false);
  assert.equal(res.status, 'UNVERIFIED');
});

test('TEST 05 & TEST 06 — Conflict verification requires two-sided verbatim proof and preserves COMPATIBLE_OBLIGATIONS', async () => {
  const corpus = await buildSampleCorpus();
  const validConflict: RegulatoryConflict = {
    id: 'CNF-01',
    classification: 'DIRECT_CONFLICT',
    jurisdictionA: 'European Union',
    statuteA: 'GDPR',
    sectionA: 'Article 17',
    quoteA:
      'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay.',
    obligationA: 'Erase personal data without undue delay',
    evidenceIdA: corpus[0].chunks[0].id,
    documentIdA: corpus[0].id,
    jurisdictionB: 'United States',
    statuteB: 'SEC Rule 17a-4',
    sectionB: 'Rule 17a-4(b)',
    quoteB:
      'Every member, broker and dealer must preserve for a period of not less than six years all account ledgers, transaction journals, and customer financial records.',
    obligationB: 'Preserve customer financial records for 6 years',
    evidenceIdB: corpus[1].chunks[0].id,
    documentIdB: corpus[1].id,
    incompatibilityExplanation: 'Erasure demand collides with 6-year financial retention.',
    triggerConditions: 'EU resident requests erasure while US broker-dealer retention applies.',
    severity: 'HIGH',
    recommendedWorkaround: 'Separate PII vault with crypto-shredding from immutable financial ledger.',
    remainingUncertainty: 'Requires counsel confirmation of Article 17(3)(b) applicability to non-EU law.',
    verificationStatus: 'UNVERIFIED',
    verificationNotes: '',
    affectedComponents: ['Ledger DB', 'PII Vault'],
    requiresLegalReview: true,
  };

  const checkedValid = verifyConflictRecord(validConflict, corpus);
  assert.equal(checkedValid.verificationStatus, 'VERIFIED');
  assert.equal(checkedValid.classification, 'DIRECT_CONFLICT');

  // If Side B is fabricated, conflict must be downgraded to INSUFFICIENT_EVIDENCE & UNVERIFIED
  const fabricatedSideB: RegulatoryConflict = {
    ...validConflict,
    id: 'CNF-02',
    quoteB: 'Fabricated SEC text that does not appear anywhere in the uploaded document.',
  };
  const checkedInvalid = verifyConflictRecord(fabricatedSideB, corpus);
  assert.equal(checkedInvalid.verificationStatus, 'UNVERIFIED');
  assert.equal(checkedInvalid.classification, 'INSUFFICIENT_EVIDENCE');
});

test('TEST 08 — Mandatory Rights Protection Engine flags architecture proposals that weaken erasure or breach deadlines', async () => {
  const corpus = await buildSampleCorpus();
  const obligations: ExtractedObligation[] = [
    {
      id: 'OBL-01',
      jurisdiction: 'European Union',
      statute: 'GDPR',
      sectionId: 'Article 17',
      type: 'STATUTORY_RIGHT',
      summary: 'Right to erasure without undue delay',
      conditions: 'When grounds in Art. 17(1) apply',
      deadline: 'Without undue delay',
      territorialScope: 'EU',
      protectedRight: true,
      citation: {
        evidenceId: corpus[0].chunks[0].id,
        documentId: corpus[0].id,
        documentName: corpus[0].name,
        jurisdiction: 'European Union',
        sectionId: 'Article 17',
        pageNumber: 1,
        verbatimQuote:
          'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay.',
        verificationStatus: 'VERIFIED',
        verificationNotes: 'Verified',
      },
    },
    {
      id: 'OBL-02',
      jurisdiction: 'European Union',
      statute: 'GDPR',
      sectionId: 'Article 33',
      type: 'MANDATORY_DUTY',
      summary: 'Notify supervisory authority within 72 hours of breach awareness',
      conditions: 'Unless unlikely to result in risk',
      deadline: '72 hours',
      territorialScope: 'EU',
      protectedRight: true,
      citation: {
        evidenceId: corpus[0].chunks[1].id,
        documentId: corpus[0].id,
        documentName: corpus[0].name,
        jurisdiction: 'European Union',
        sectionId: 'Article 33',
        pageNumber: 2,
        verbatimQuote:
          'In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the supervisory authority.',
        verificationStatus: 'VERIFIED',
        verificationNotes: 'Verified',
      },
    },
  ];

  // Bad recommendation attempting to delay breach notification & bypass erasure
  const unsafeRecs: ArchitectureRecommendation[] = [
    {
      id: 'ARCH-01',
      title: 'Unified Batch Pipeline',
      requirementAddressed: 'Simplify incident handling',
      supportingObligationIds: ['OBL-01', 'OBL-02'],
      supportingEvidenceIds: [corpus[0].chunks[0].id, corpus[0].chunks[1].id],
      proposedImplementation:
        'Extend breach notification window to 14 days and bypass erasure requests during audit freezes.',
      affectedComponent: 'Incident Bus',
      componentLayer: 'GOVERNANCE',
      remainingConsiderations: 'None',
      requiresLegalReview: false,
    },
  ];

  const badAudit = evaluateMandatoryRightsProtection(obligations, unsafeRecs);
  assert.equal(badAudit.assessment.overallStatus, 'REQUIRES_REMEDIATION');
  assert.ok(badAudit.assessment.flaggedViolations.length > 0);
  assert.ok(badAudit.auditedRecommendations[0].rightsCheckFlag);
  assert.equal(badAudit.auditedRecommendations[0].requiresLegalReview, true);

  // Safe recommendations preserving both erasure & breach deadlines
  const safeRecs: ArchitectureRecommendation[] = [
    {
      id: 'ARCH-01',
      title: 'Crypto-Shredding PII Vault for Erasure',
      requirementAddressed: 'Preserve EU Art. 17 erasure right',
      supportingObligationIds: ['OBL-01'],
      supportingEvidenceIds: [corpus[0].chunks[0].id],
      proposedImplementation:
        'Store personal identifiers in a regional PII vault encrypted with per-subject DEKs; fulfill verified erasure requests without undue delay via key destruction while preserving statutory ledger exceptions.',
      affectedComponent: 'Regional PII Vault',
      componentLayer: 'STORAGE',
      remainingConsiderations: 'Validate exception scope with EU counsel.',
      requiresLegalReview: true,
    },
    {
      id: 'ARCH-02',
      title: 'Automated 72-Hour Breach Escalation Engine',
      requirementAddressed: 'Preserve EU Art. 33 breach notification window',
      supportingObligationIds: ['OBL-02'],
      supportingEvidenceIds: [corpus[0].chunks[1].id],
      proposedImplementation:
        'Emit automated P1 security alerts and pre-formatted supervisory authority notifications well within the 72-hour statutory window.',
      affectedComponent: 'SIEM Incident Pipeline',
      componentLayer: 'GOVERNANCE',
      remainingConsiderations: 'Confirm lead supervisory authority routing.',
      requiresLegalReview: true,
    },
  ];

  const goodAudit = evaluateMandatoryRightsProtection(obligations, safeRecs);
  assert.equal(goodAudit.assessment.overallStatus, 'ENFORCED');
  assert.equal(goodAudit.assessment.flaggedViolations.length, 0);
});
