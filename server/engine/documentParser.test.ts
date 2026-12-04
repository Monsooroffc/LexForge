import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectFileType,
  parseLegalDocument,
  splitTextIntoPages,
} from './documentParser';

test('TEST 01 — Corpus ingestion preserves identity, page numbers, section headings, and exact text', async () => {
  const sampleText = `[Page 1]
Article 17 - Right to erasure
1. The data subject shall have the right to obtain from the controller the erasure of personal data concerning him or her without undue delay.

[Page 2]
Article 33 - Notification of a personal data breach
1. In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the supervisory authority.`;

  const doc = await parseLegalDocument({
    fileName: 'EU_GDPR_Excerpt.txt',
    fileType: 'TXT',
    jurisdiction: 'European Union',
    statuteTitle: 'GDPR Excerpt',
    rawText: sampleText,
  });

  assert.equal(doc.name, 'EU_GDPR_Excerpt.txt');
  assert.equal(doc.jurisdiction, 'European Union');
  assert.equal(doc.pageCount, 2);
  assert.ok(doc.chunks.length >= 2);
  assert.equal(doc.chunks[0].sectionId, 'Article 17');
  assert.equal(doc.chunks[0].pageNumber, 1);
  assert.equal(doc.chunks[1].sectionId, 'Article 33');
  assert.equal(doc.chunks[1].pageNumber, 2);
  assert.ok(doc.chunks[0].text.includes('without undue delay'));
});

test('Malformed / empty document reports clear extraction failure instead of silently discarding', async () => {
  await assert.rejects(
    async () =>
      parseLegalDocument({
        fileName: 'empty.txt',
        fileType: 'TXT',
        jurisdiction: 'India',
        rawText: '   \n\n  ',
      }),
    /contains no readable text/i
  );
});

test('detectFileType accepts PDF, DOCX, TXT and rejects unsupported executables', () => {
  assert.equal(detectFileType('statute.pdf'), 'PDF');
  assert.equal(detectFileType('act.docx'), 'DOCX');
  assert.equal(detectFileType('regulation.txt'), 'TXT');
  assert.equal(detectFileType('script.exe'), null);
});

test('splitTextIntoPages splits form-feed and [Page N] markers accurately', () => {
  const pages = splitTextIntoPages('[Page 1]\nSection 1\nText A\n[Page 2]\nSection 2\nText B');
  assert.equal(pages.length, 2);
  assert.equal(pages[0].pageNumber, 1);
  assert.equal(pages[1].pageNumber, 2);
});
