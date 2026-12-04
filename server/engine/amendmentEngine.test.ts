import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLegalDocument } from './documentParser';
import {
  buildSimulationDiffDeterministically,
  buildStandaloneSimulatorBaseline,
  computeDeterministicBlastRadius,
  extractClauseSignals,
  finalizeAmendmentSimulation,
} from './amendmentEngine';
import { ILLUSTRATIVE_DEMO_AMENDMENT, ILLUSTRATIVE_DEMO_CORPUS } from '../data/demonstrationCorpus';

async function buildParsedDemoCorpus() {
  return Promise.all(ILLUSTRATIVE_DEMO_CORPUS.map((sample) => parseLegalDocument(sample)));
}

test('TEST 09 — Standalone simulator baseline is 100% verbatim verified against corpus with zero fabrications', async () => {
  const docs = await buildParsedDemoCorpus();
  const baseline = buildStandaloneSimulatorBaseline(docs);

  assert.equal(baseline.status, 'COMPLETED');
  assert.equal(baseline.version, 1);
  assert.ok(baseline.obligations.length >= 4);
  assert.ok(baseline.conflicts.length >= 1);
  assert.equal(baseline.verificationSummary.unverifiedCount, 0);
  assert.ok(baseline.verificationSummary.verifiedCount >= baseline.obligations.length);
  for (const ob of baseline.obligations) {
    assert.equal(ob.citation.verificationStatus, 'VERIFIED');
  }
  for (const cnf of baseline.conflicts) {
    assert.equal(cnf.verificationStatus, 'VERIFIED');
  }
});

test('TEST 10 — Independent amendment engine extracts deadline & cross-border signals and computes blast-radius', async () => {
  const docs = await buildParsedDemoCorpus();
  const baseline = buildStandaloneSimulatorBaseline(docs);

  const signals = extractClauseSignals(ILLUSTRATIVE_DEMO_AMENDMENT.clauseText);
  assert.equal(signals.strictestHoursDetected, 4);
  assert.equal(signals.mentionsBreachNotification, true);
  assert.equal(signals.mentionsCrossBorderRestriction, true);

  const blastRadius = computeDeterministicBlastRadius(baseline, ILLUSTRATIVE_DEMO_AMENDMENT);
  assert.ok(blastRadius.affectedDatabaseRegions.length >= 1);
  assert.ok(blastRadius.affectedDataFlows.length >= 1);
  assert.ok(blastRadius.affectedServices.length >= 1);
  assert.ok(blastRadius.affectedPolicies.length >= 2);
});

test('TEST 11 — Deterministic amendment simulation preserves simulation isolation and baseline immutability', async () => {
  const docs = await buildParsedDemoCorpus();
  const baseline = buildStandaloneSimulatorBaseline(docs);
  const originalVersion = baseline.version;
  const originalConflictCount = baseline.conflicts.length;
  const originalDocsCount = docs.length;

  const sim = buildSimulationDiffDeterministically(baseline, ILLUSTRATIVE_DEMO_AMENDMENT);

  assert.equal(sim.label, 'SIMULATED — NOT VERIFIED LAW');
  assert.equal(sim.versionNumber, 2);
  assert.equal(baseline.version, originalVersion);
  assert.equal(baseline.conflicts.length, originalConflictCount);
  assert.equal(docs.length, originalDocsCount);
  assert.ok(sim.conflictChanges.length >= 1);
  assert.ok(sim.humanReviewRequired.length >= 1);
  assert.match(sim.protectedRightsReassessment, /Breach Notification Window/i);
});

test('TEST 12 — finalizeAmendmentSimulation merges AI draft with deterministic blast-radius without dropping affected components', async () => {
  const docs = await buildParsedDemoCorpus();
  const baseline = buildStandaloneSimulatorBaseline(docs);

  const finalized = finalizeAmendmentSimulation(baseline, ILLUSTRATIVE_DEMO_AMENDMENT, {
    summary: 'Simulated EU 4-hour breach and transfer ban assessment.',
    blastRadius: {
      affectedServices: ['EU Payment Gateway'],
      affectedDatabaseRegions: [],
      affectedDataFlows: [],
      affectedAccessPermissions: [],
      affectedPolicies: [],
      affectedConflictIds: [],
    },
    affectedObligations: [],
    conflictChanges: [],
    architectureImpacts: [],
    policyUpdates: ['Enforce 4-hour supervisory alert SLA'],
    protectedRightsReassessment: 'Maintains EU breach reporting protections.',
    remainingUnresolved: ['Awaits draft enactment confirmation.'],
    humanReviewRequired: [],
  });

  assert.equal(finalized.label, 'SIMULATED — NOT VERIFIED LAW');
  assert.ok(finalized.blastRadius.affectedServices.includes('EU Payment Gateway'));
  assert.ok(finalized.blastRadius.affectedDatabaseRegions.length >= 1);
  assert.ok(finalized.blastRadius.affectedPolicies.length >= 1);
  assert.ok(finalized.humanReviewRequired.length >= 1);
});
