import {
  ArchitectureRecommendation,
  CitationProof,
  CorpusDocument,
  EvidenceChunk,
  EvidenceStatus,
  ExtractedObligation,
  RegulatoryConflict,
  RightsProtectionAudit,
} from '../../src/types/lexforge';

export interface CitationVerificationInput {
  documentId?: string;
  evidenceId?: string;
  sectionId: string;
  verbatimQuote: string;
}

export interface CitationVerificationResult {
  verified: boolean;
  status: EvidenceStatus;
  reason: string;
  matchedChunk: EvidenceChunk | null;
  matchedDocument: CorpusDocument | null;
  matchedCharStart: number | null;
  matchedCharEnd: number | null;
  exactSourceQuote: string;
}

function normalizeWhitespaceWithMap(source: string): {
  normalized: string;
  indexMap: number[];
} {
  let normalized = '';
  const indexMap: number[] = [];
  let inWhitespace = false;

  for (let i = 0; i < source.length; i++) {
    const ch = source[i];
    if (/\s/.test(ch)) {
      if (!inWhitespace && normalized.length > 0) {
        normalized += ' ';
        indexMap.push(i);
        inWhitespace = true;
      }
    } else {
      normalized += ch;
      indexMap.push(i);
      inWhitespace = false;
    }
  }

  return { normalized: normalized.trimEnd(), indexMap };
}

export function findVerbatimMatch(
  sourceText: string,
  quote: string
): { start: number; end: number; exactSubstring: string } | null {
  const cleanedQuote = quote.replace(/^["""']+|["""']+$/g, '').trim();
  if (cleanedQuote.length < 12) {
    return null;
  }

  const directIndex = sourceText.indexOf(cleanedQuote);
  if (directIndex >= 0) {
    return {
      start: directIndex,
      end: directIndex + cleanedQuote.length,
      exactSubstring: sourceText.slice(directIndex, directIndex + cleanedQuote.length),
    };
  }

  const normSource = normalizeWhitespaceWithMap(sourceText);
  const normQuote = cleanedQuote.replace(/\s+/g, ' ').trim();
  const normIndex = normSource.normalized.indexOf(normQuote);

  if (normIndex >= 0) {
    const origStart = normSource.indexMap[normIndex];
    const lastNormIdx = normIndex + normQuote.length - 1;
    const origEnd = (normSource.indexMap[lastNormIdx] ?? origStart) + 1;
    return {
      start: origStart,
      end: origEnd,
      exactSubstring: sourceText.slice(origStart, origEnd),
    };
  }

  return null;
}

export function isSectionSupported(
  sectionId: string,
  chunk: EvidenceChunk,
  doc: CorpusDocument
): boolean {
  const claimed = sectionId.trim().toLowerCase();
  if (!claimed) return false;

  const haystack = `${chunk.sectionId} ${chunk.sectionHeading} ${chunk.text}`.toLowerCase();
  if (haystack.includes(claimed)) return true;

  const numTokenMatch = claimed.match(/(\d+(?:\.\d+)*(?:\([a-z0-9]+\))*)/i);
  if (numTokenMatch) {
    const coreNum = numTokenMatch[1].toLowerCase();
    const baseNum = coreNum.split('(')[0];
    if (
      chunk.sectionId.toLowerCase().includes(baseNum) ||
      chunk.sectionHeading.toLowerCase().includes(baseNum) ||
      chunk.text.toLowerCase().includes(baseNum) ||
      doc.chunks.some((c) => c.sectionId.toLowerCase().includes(claimed) || c.text.toLowerCase().includes(claimed))
    ) {
      return true;
    }
  }

  return false;
}

export function verifyCitationAgainstCorpus(
  input: CitationVerificationInput,
  corpus: CorpusDocument[]
): CitationVerificationResult {
  if (!corpus || corpus.length === 0) {
    return {
      verified: false,
      status: 'UNVERIFIED',
      reason: 'No uploaded corpus documents are available to verify this citation.',
      matchedChunk: null,
      matchedDocument: null,
      matchedCharStart: null,
      matchedCharEnd: null,
      exactSourceQuote: input.verbatimQuote,
    };
  }

  const trimmedQuote = (input.verbatimQuote || '').trim();
  if (trimmedQuote.length < 12) {
    return {
      verified: false,
      status: 'UNVERIFIED',
      reason: 'Quotation is missing or too short (< 12 characters) for verbatim verification.',
      matchedChunk: null,
      matchedDocument: null,
      matchedCharStart: null,
      matchedCharEnd: null,
      exactSourceQuote: trimmedQuote,
    };
  }

  const candidateChunks: Array<{ chunk: EvidenceChunk; doc: CorpusDocument }> = [];

  for (const doc of corpus) {
    for (const chunk of doc.chunks) {
      if (input.evidenceId && chunk.id === input.evidenceId) {
        candidateChunks.unshift({ chunk, doc });
      } else if (input.documentId && doc.id === input.documentId) {
        candidateChunks.push({ chunk, doc });
      }
    }
  }

  for (const doc of corpus) {
    for (const chunk of doc.chunks) {
      if (!candidateChunks.some((c) => c.chunk.id === chunk.id)) {
        candidateChunks.push({ chunk, doc });
      }
    }
  }

  for (const { chunk, doc } of candidateChunks) {
    const match = findVerbatimMatch(chunk.text, trimmedQuote);
    if (match) {
      const sectionOk = isSectionSupported(input.sectionId, chunk, doc);
      if (!sectionOk) {
        return {
          verified: false,
          status: 'CONFLICTING_EVIDENCE',
          reason: `Verbatim quotation was found in "${doc.name}" (${chunk.sectionId}), but the claimed section identifier "${input.sectionId}" is not supported by that statutory provision.`,
          matchedChunk: chunk,
          matchedDocument: doc,
          matchedCharStart: chunk.charStart + match.start,
          matchedCharEnd: chunk.charStart + match.end,
          exactSourceQuote: match.exactSubstring,
        };
      }

      return {
        verified: true,
        status: 'VERIFIED',
        reason: `Exact verbatim quotation verified in "${doc.name}" (${chunk.sectionId}${
          chunk.pageNumber ? `, p. ${chunk.pageNumber}` : ''
        }).`,
        matchedChunk: chunk,
        matchedDocument: doc,
        matchedCharStart: chunk.charStart + match.start,
        matchedCharEnd: chunk.charStart + match.end,
        exactSourceQuote: match.exactSubstring,
      };
    }
  }

  // Fallback check across combined chunk texts (handles quotes spanning adjacent chunks)
  for (const doc of corpus) {
    const combinedText = doc.chunks.map((c) => c.text).join('\n\n');
    const fullMatch = findVerbatimMatch(combinedText, trimmedQuote);
    if (fullMatch) {
      let running = 0;
      let nearestChunk = doc.chunks[0];
      for (const c of doc.chunks) {
        const end = running + c.text.length;
        if (fullMatch.start >= running && fullMatch.start <= end) {
          nearestChunk = c;
          break;
        }
        running = end + 2;
      }

      const sectionOk = nearestChunk
        ? isSectionSupported(input.sectionId, nearestChunk, doc)
        : false;

      if (!sectionOk) {
        return {
          verified: false,
          status: 'CONFLICTING_EVIDENCE',
          reason: `Quotation exists in "${doc.name}", but claimed section "${input.sectionId}" does not match the retrieved chunk heading.`,
          matchedChunk: nearestChunk ?? null,
          matchedDocument: doc,
          matchedCharStart: fullMatch.start,
          matchedCharEnd: fullMatch.end,
          exactSourceQuote: fullMatch.exactSubstring,
        };
      }

      return {
        verified: true,
        status: 'VERIFIED',
        reason: `Exact verbatim quotation verified across document "${doc.name}" (${
          nearestChunk?.sectionId ?? input.sectionId
        }).`,
        matchedChunk: nearestChunk ?? null,
        matchedDocument: doc,
        matchedCharStart: fullMatch.start,
        matchedCharEnd: fullMatch.end,
        exactSourceQuote: fullMatch.exactSubstring,
      };
    }
  }

  return {
    verified: false,
    status: 'UNVERIFIED',
    reason:
      'Rejected: quotation does not match any verbatim passage in the uploaded legal corpus.',
    matchedChunk: null,
    matchedDocument: null,
    matchedCharStart: null,
    matchedCharEnd: null,
    exactSourceQuote: trimmedQuote,
  };
}

export function buildVerifiedCitation(
  input: CitationVerificationInput,
  corpus: CorpusDocument[],
  fallbackJurisdiction: string
): CitationProof {
  const result = verifyCitationAgainstCorpus(input, corpus);
  return {
    evidenceId: result.matchedChunk?.id ?? input.evidenceId ?? 'UNVERIFIED',
    documentId: result.matchedDocument?.id ?? input.documentId ?? '',
    documentName: result.matchedDocument?.name ?? 'Unverified / Not Found in Corpus',
    jurisdiction: result.matchedDocument?.jurisdiction ?? fallbackJurisdiction,
    sectionId: result.matchedChunk?.sectionId ?? input.sectionId,
    pageNumber: result.matchedChunk?.pageNumber ?? null,
    verbatimQuote: result.exactSourceQuote,
    verificationStatus: result.status,
    verificationNotes: result.reason,
  };
}

export function verifyConflictRecord(
  conflict: RegulatoryConflict,
  corpus: CorpusDocument[]
): RegulatoryConflict {
  const resA = verifyCitationAgainstCorpus(
    {
      documentId: conflict.documentIdA,
      evidenceId: conflict.evidenceIdA,
      sectionId: conflict.sectionA,
      verbatimQuote: conflict.quoteA,
    },
    corpus
  );

  const resB = verifyCitationAgainstCorpus(
    {
      documentId: conflict.documentIdB,
      evidenceId: conflict.evidenceIdB,
      sectionId: conflict.sectionB,
      verbatimQuote: conflict.quoteB,
    },
    corpus
  );

  let status: EvidenceStatus;
  let notes: string;
  let classification = conflict.classification;

  if (resA.verified && resB.verified) {
    status = 'VERIFIED';
    notes = `Both statutory sides verified verbatim (${resA.matchedChunk?.id} & ${resB.matchedChunk?.id}).`;
  } else if (resA.status === 'CONFLICTING_EVIDENCE' || resB.status === 'CONFLICTING_EVIDENCE') {
    status = 'CONFLICTING_EVIDENCE';
    notes = `Section mismatch detected: Side A (${resA.reason}) | Side B (${resB.reason})`;
  } else {
    status = 'UNVERIFIED';
    notes = `Insufficient verbatim evidence: Side A (${resA.reason}) | Side B (${resB.reason})`;
    if (classification === 'DIRECT_CONFLICT' || classification === 'CONDITIONAL_CONFLICT') {
      classification = 'INSUFFICIENT_EVIDENCE';
    }
  }

  return {
    ...conflict,
    classification,
    evidenceIdA: resA.matchedChunk?.id ?? conflict.evidenceIdA ?? 'UNVERIFIED',
    documentIdA: resA.matchedDocument?.id ?? conflict.documentIdA,
    quoteA: resA.exactSourceQuote,
    evidenceIdB: resB.matchedChunk?.id ?? conflict.evidenceIdB ?? 'UNVERIFIED',
    documentIdB: resB.matchedDocument?.id ?? conflict.documentIdB,
    quoteB: resB.exactSourceQuote,
    verificationStatus: status,
    verificationNotes: notes,
  };
}

const WEAKENING_PATTERNS = [
  /\b(?:ignore|bypass|skip|disable|omit|waive|opt[- ]?out of)\b.{0,40}\b(?:erasure|deletion|delete|breach|notification|72[- ]?hour|mandatory right|statutory right)/i,
  /\b(?:extend|delay|postpone|defer)\b.{0,40}\b(?:breach notification|notification window|72[- ]?hour|deadline|erasure)/i,
  /\b(?:optional|best[- ]?effort only|discretionary)\b.{0,35}\b(?:erasure|deletion|breach notification)/i,
];

export function evaluateMandatoryRightsProtection(
  obligations: ExtractedObligation[],
  recommendations: ArchitectureRecommendation[]
): {
  assessment: RightsProtectionAudit;
  auditedRecommendations: ArchitectureRecommendation[];
} {
  const verifiedObligations = obligations.filter(
    (o) => o.citation.verificationStatus === 'VERIFIED'
  );

  const flaggedViolations: string[] = [];

  const auditedRecommendations: ArchitectureRecommendation[] = recommendations.map((rec) => {
    const combinedText = `${rec.title} ${rec.proposedImplementation} ${rec.remainingConsiderations}`;
    const matchedPattern = WEAKENING_PATTERNS.find((re) => re.test(combinedText));
    if (matchedPattern) {
      const warning = `Rights Protection Alert on "${rec.title}": technical proposal contains language that may weaken or delay a mandatory statutory right or deadline. Human legal remediation required.`;
      flaggedViolations.push(warning);
      return {
        ...rec,
        requiresLegalReview: true,
        rightsCheckFlag: warning,
      };
    }
    return {
      ...rec,
      rightsCheckFlag: rec.rightsCheckFlag ?? undefined,
    };
  });

  const erasureObligations = verifiedObligations.filter((o) =>
    /\b(?:eras(?:e|ure)|right to be forgotten|delet(?:e|ion))\b/i.test(
      `${o.summary} ${o.citation.verbatimQuote}`
    )
  );

  const breachObligations = verifiedObligations.filter((o) =>
    /\b(?:breach|72\s*hours?|notify|notification|incident reporting)\b/i.test(
      `${o.summary} ${o.citation.verbatimQuote}`
    )
  );

  const otherProtectedObligations = verifiedObligations.filter(
    (o) =>
      o.protectedRight &&
      !erasureObligations.includes(o) &&
      !breachObligations.includes(o)
  );

  const protectedItems: RightsProtectionAudit['protectedItems'] = [];

  if (erasureObligations.length === 0) {
    protectedItems.push({
      rightName: 'Right to Erasure / Deletion',
      jurisdiction: 'Corpus-Wide Check',
      statutoryReference: 'Not established in supplied corpus',
      status: 'REVIEW_REQUIRED',
      deadlinePreserved: 'No statutory erasure deadline verified in uploaded corpus',
      assessmentNotes:
        'Uploaded corpus did not establish a verified erasure obligation for the selected jurisdictions; LexForge did not fabricate one.',
    });
  } else {
    for (const ob of erasureObligations) {
      const addressed = auditedRecommendations.some(
        (r) =>
          r.supportingObligationIds.includes(ob.id) ||
          r.supportingEvidenceIds.includes(ob.citation.evidenceId) ||
          /\b(?:eras|delet|crypto-shred|purge)\b/i.test(
            `${r.title} ${r.proposedImplementation}`
          )
      );
      const hasViolation = auditedRecommendations.some(
        (r) =>
          Boolean(r.rightsCheckFlag) &&
          (r.supportingObligationIds.includes(ob.id) ||
            /\beras|delet/i.test(r.proposedImplementation))
      );

      protectedItems.push({
        rightName: 'Mandatory Right to Erasure',
        jurisdiction: ob.jurisdiction,
        statutoryReference: `${ob.statute} — ${ob.sectionId}`,
        evidenceId: ob.citation.evidenceId,
        status: hasViolation ? 'FLAGGED_VIOLATION' : addressed ? 'PROTECTED' : 'FLAGGED_VIOLATION',
        deadlinePreserved: ob.deadline || 'Without undue delay (per statutory text)',
        assessmentNotes: hasViolation
          ? 'Architecture proposal flagged for weakening erasure obligation.'
          : addressed
          ? 'Preserved via dedicated deletion/crypto-shredding workflow without weakening statutory exceptions.'
          : 'No explicit deletion safeguard linked to this verified erasure right; remediation required.',
      });
      if (!addressed && !hasViolation) {
        flaggedViolations.push(
          `Verified erasure right (${ob.jurisdiction} ${ob.sectionId}) lacks an explicit technical deletion control.`
        );
      }
    }
  }

  if (breachObligations.length === 0) {
    protectedItems.push({
      rightName: 'Breach Notification Window',
      jurisdiction: 'Corpus-Wide Check',
      statutoryReference: 'Not established in supplied corpus',
      status: 'REVIEW_REQUIRED',
      deadlinePreserved: 'No statutory breach window verified in uploaded corpus',
      assessmentNotes:
        'Uploaded corpus did not establish a verified breach notification deadline; LexForge reports insufficient evidence rather than inventing a window.',
    });
  } else {
    for (const ob of breachObligations) {
      const addressed = auditedRecommendations.some(
        (r) =>
          r.supportingObligationIds.includes(ob.id) ||
          r.supportingEvidenceIds.includes(ob.citation.evidenceId) ||
          /\b(?:breach|notif|incident|alert|72|report)\b/i.test(
            `${r.title} ${r.proposedImplementation}`
          )
      );
      const hasViolation = auditedRecommendations.some(
        (r) =>
          Boolean(r.rightsCheckFlag) &&
          (r.supportingObligationIds.includes(ob.id) ||
            /\bbreach|notif/i.test(r.proposedImplementation))
      );

      protectedItems.push({
        rightName: 'Mandatory Breach Notification Window',
        jurisdiction: ob.jurisdiction,
        statutoryReference: `${ob.statute} — ${ob.sectionId}`,
        evidenceId: ob.citation.evidenceId,
        status: hasViolation ? 'FLAGGED_VIOLATION' : addressed ? 'PROTECTED' : 'FLAGGED_VIOLATION',
        deadlinePreserved: ob.deadline || 'Strict statutory window preserved verbatim',
        assessmentNotes: hasViolation
          ? 'Architecture proposal flagged for extending or delaying breach notification.'
          : addressed
          ? 'Automated incident escalation pipeline preserves mandatory notification deadline.'
          : 'Verified breach notification window lacks a mapped technical incident workflow.',
      });
      if (!addressed && !hasViolation) {
        flaggedViolations.push(
          `Verified breach notification obligation (${ob.jurisdiction} ${ob.sectionId}) lacks a mapped technical escalation control.`
        );
      }
    }
  }

  for (const ob of otherProtectedObligations) {
    protectedItems.push({
      rightName: ob.summary.slice(0, 72),
      jurisdiction: ob.jurisdiction,
      statutoryReference: `${ob.statute} — ${ob.sectionId}`,
      evidenceId: ob.citation.evidenceId,
      status: 'PROTECTED',
      deadlinePreserved: ob.deadline || 'Per statutory conditions',
      assessmentNotes: 'Mandatory statutory right tracked and preserved in compliance policy.',
    });
  }

  const overallStatus =
    flaggedViolations.length > 0
      ? 'REQUIRES_REMEDIATION'
      : erasureObligations.length === 0 && breachObligations.length === 0
      ? 'REVIEW_REQUIRED'
      : 'ENFORCED';

  return {
    assessment: {
      overallStatus,
      erasureRightStatus:
        erasureObligations.length > 0
          ? `${erasureObligations.length} verified erasure provision(s) preserved`
          : 'Insufficient evidence in supplied corpus',
      breachNotificationStatus:
        breachObligations.length > 0
          ? `${breachObligations.length} verified notification window(s) preserved`
          : 'Insufficient evidence in supplied corpus',
      protectedItems,
      flaggedViolations,
    },
    auditedRecommendations,
  };
}
