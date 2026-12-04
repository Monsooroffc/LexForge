import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { AddressInfo } from 'node:net';
import { createApiApp } from './app';
import { LEGAL_DISCLAIMER } from '../src/types/lexforge';

async function withServer(run: (baseUrl: string) => Promise<void>): Promise<void> {
  const app = createApiApp();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await run(baseUrl);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('API Integration: health, corpus text ingestion, live citation verification, validation guards, and simulator baseline', async () => {
  await withServer(async (baseUrl) => {
    // 1. Health check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const health = (await healthRes.json()) as {
      ok: boolean;
      model: string;
      storageMode: string;
    };
    assert.equal(health.ok, true);
    assert.ok(health.model.startsWith('gemini-'));

    // 2. Reject invalid pasted corpus (too short)
    const badTextRes = await fetch(`${baseUrl}/api/corpus/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fileName: 'short.txt',
        jurisdiction: 'EU',
        rawText: 'Too short',
      }),
    });
    assert.equal(badTextRes.status, 400);

    // 3. Ingest two real test statutes across two jurisdictions
    const docIds: string[] = [];
    let baselineId: string | null = null;
    try {
      const euIngest = await fetch(`${baseUrl}/api/corpus/text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: 'Test_EU_GDPR_Integration.txt',
          jurisdiction: 'European Union',
          statuteTitle: 'EU GDPR Test Excerpt',
          rawText: `[Page 1]
Article 17 - Right to erasure
The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay.`,
        }),
      });
      assert.equal(euIngest.status, 201);
      const euJson = (await euIngest.json()) as { document: { id: string } };
      docIds.push(euJson.document.id);

      const usIngest = await fetch(`${baseUrl}/api/corpus/text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: 'Test_US_SEC_Integration.txt',
          jurisdiction: 'United States',
          statuteTitle: 'SEC Rule 17a-4 Test Excerpt',
          rawText: `[Page 1]
Rule 17a-4(b) - Financial Preservation
Every member, broker and dealer must preserve for a period of not less than six years all account ledgers and customer financial records.`,
        }),
      });
      assert.equal(usIngest.status, 201);
      const usJson = (await usIngest.json()) as { document: { id: string } };
      docIds.push(usJson.document.id);

      // 4. Live citation verification: real verbatim quote -> VERIFIED
      const verifyOkRes = await fetch(`${baseUrl}/api/verify-citation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: euJson.document.id,
          sectionId: 'Article 17',
          verbatimQuote:
            'The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay.',
        }),
      });
      assert.equal(verifyOkRes.status, 200);
      const verifyOk = (await verifyOkRes.json()) as { verified: boolean; status: string };
      assert.equal(verifyOk.verified, true);
      assert.equal(verifyOk.status, 'VERIFIED');

      // 5. Live citation verification: fabricated quote -> UNVERIFIED
      const verifyBadRes = await fetch(`${baseUrl}/api/verify-citation`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sectionId: 'Article 99',
          verbatimQuote:
            'Controllers may skip erasure whenever distributed analytics clusters are active.',
        }),
      });
      assert.equal(verifyBadRes.status, 200);
      const verifyBad = (await verifyBadRes.json()) as { verified: boolean; status: string };
      assert.equal(verifyBad.verified, false);
      assert.equal(verifyBad.status, 'UNVERIFIED');

      // 6. Reject single-jurisdiction analysis launch (400 or 503 if no key)
      const singleJurRes = await fetch(`${baseUrl}/api/analyses/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          featureTitle: 'Test Feature',
          featureDescription: 'A cross-border telemetry analytics service across one jurisdiction.',
          jurisdictions: ['European Union'],
        }),
      });
      assert.ok(singleJurRes.status === 400 || singleJurRes.status === 503);

      // 7. Standalone simulator test baseline loads and exports Markdown & JSON cleanly
      const fixtureRes = await fetch(`${baseUrl}/api/simulator/load-test-baseline`, {
        method: 'POST',
      });
      assert.equal(fixtureRes.status, 201);
      const fixtureJson = (await fixtureRes.json()) as {
        analysis: { id: string; status: string; verificationSummary: { unverifiedCount: number } };
      };
      baselineId = fixtureJson.analysis.id;
      assert.equal(fixtureJson.analysis.status, 'COMPLETED');
      assert.equal(fixtureJson.analysis.verificationSummary.unverifiedCount, 0);

      const mdRes = await fetch(
        `${baseUrl}/api/analyses/${encodeURIComponent(baselineId)}/export?format=markdown`
      );
      assert.equal(mdRes.status, 200);
      const mdText = await mdRes.text();
      assert.ok(mdText.includes(LEGAL_DISCLAIMER));
      assert.ok(mdText.includes('Formal Regulatory Conflict Matrix'));

      const jsonRes = await fetch(
        `${baseUrl}/api/analyses/${encodeURIComponent(baselineId)}/export?format=json`
      );
      assert.equal(jsonRes.status, 200);
      const exportedJson = (await jsonRes.json()) as { disclaimer: string; analysis: { id: string } };
      assert.equal(exportedJson.disclaimer, LEGAL_DISCLAIMER);
      assert.equal(exportedJson.analysis.id, baselineId);
    } finally {
      if (baselineId) {
        await fetch(`${baseUrl}/api/analyses/${encodeURIComponent(baselineId)}`, {
          method: 'DELETE',
        });
      }
      for (const id of docIds) {
        await fetch(`${baseUrl}/api/corpus/${encodeURIComponent(id)}`, {
          method: 'DELETE',
        });
      }
    }
  });
});
