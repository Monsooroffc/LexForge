import crypto from 'node:crypto';
import mammoth from 'mammoth';
import { CorpusDocument, EvidenceChunk } from '../../src/types/lexforge';

export interface ParsedDocumentInput {
  fileName: string;
  fileType: 'PDF' | 'DOCX' | 'TXT';
  jurisdiction: string;
  statuteTitle?: string;
  buffer?: Buffer;
  rawText?: string;
  isDemoSample?: boolean;
}

export interface ParsedPage {
  pageNumber: number | null;
  text: string;
}

const SECTION_HEADER_REGEX =
  /^(?:(?:ARTICLE|Article|ART\.?|Art\.?|SECTION|Section|SEC\.?|Sec\.?|CLAUSE|Clause|RULE|Rule|REGULATION|Regulation|CHAPTER|Chapter|PART|Part|PARAGRAPH|Paragraph|§)\s*[0-9A-Za-z.\-()]+(?:\s*[-–—:.]\s*[^\n]{0,120})?|[0-9]{1,3}\.[0-9A-Za-z.]+\s+[A-Z][^\n]{2,100})$/;

const INLINE_SECTION_ID_REGEX =
  /((?:Article|ARTICLE|Art\.?|Section|SECTION|Sec\.?|Clause|CLAUSE|Rule|RULE|Regulation|REGULATION|Chapter|CHAPTER|Paragraph|PARAGRAPH|§)\s*[0-9A-Za-z.\-()]+)/;

export function detectFileType(fileName: string, mimeType?: string): 'PDF' | 'DOCX' | 'TXT' | null {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf') || mimeType === 'application/pdf') return 'PDF';
  if (
    lower.endsWith('.docx') ||
    mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'DOCX';
  }
  if (lower.endsWith('.txt') || lower.endsWith('.md') || mimeType?.startsWith('text/')) {
    return 'TXT';
  }
  return null;
}

export function extractSectionIdentifier(line: string, fallbackIndex: number): {
  sectionId: string;
  sectionHeading: string;
} {
  const trimmed = line.trim();
  const match = trimmed.match(INLINE_SECTION_ID_REGEX);
  if (match) {
    return {
      sectionId: match[1].replace(/\s+/g, ' ').trim(),
      sectionHeading: trimmed.slice(0, 140),
    };
  }
  const numericMatch = trimmed.match(/^([0-9]{1,3}(?:\.[0-9A-Za-z]+)+)\s+(.+)$/);
  if (numericMatch) {
    return {
      sectionId: `Section ${numericMatch[1]}`,
      sectionHeading: trimmed.slice(0, 140),
    };
  }
  return {
    sectionId: `Excerpt ${fallbackIndex}`,
    sectionHeading: trimmed.slice(0, 90) || `Document Excerpt ${fallbackIndex}`,
  };
}

/**
 * Splits extracted legal text into statutory-aware searchable evidence chunks
 * while preserving exact original wording, page numbers, and character offsets.
 */
export function buildEvidenceChunks(
  documentId: string,
  documentName: string,
  jurisdiction: string,
  statuteTitle: string,
  pages: ParsedPage[]
): { fullText: string; chunks: EvidenceChunk[] } {
  const chunks: EvidenceChunk[] = [];
  let fullTextParts: string[] = [];
  let globalOffset = 0;
  let chunkCounter = 1;

  for (const page of pages) {
    const normalizedPageText = page.text.replace(/\r\n/g, '\n');
    const pageStartOffset = globalOffset;
    fullTextParts.push(normalizedPageText);

    const lines = normalizedPageText.split('\n');
    let currentSectionId = `Section ${chunkCounter}`;
    let currentSectionHeading = page.pageNumber
      ? `Page ${page.pageNumber} Opening`
      : 'Document Opening';
    let bufferLines: string[] = [];
    let bufferStartOffset = pageStartOffset;
    let runningLineOffset = pageStartOffset;

    const flushBuffer = (endOffset: number) => {
      const rawChunkText = bufferLines.join('\n').trim();
      if (!rawChunkText) return;

      // Split oversized sections (> 1800 chars) on paragraph boundaries while keeping section ID
      if (rawChunkText.length <= 1800) {
        const localStart = normalizedPageText.indexOf(rawChunkText, Math.max(0, bufferStartOffset - pageStartOffset));
        const charStart = localStart >= 0 ? pageStartOffset + localStart : bufferStartOffset;
        const charEnd = charStart + rawChunkText.length;

        chunks.push({
          id: `EV-${documentId.slice(0, 6).toUpperCase()}-${String(chunkCounter).padStart(3, '0')}`,
          documentId,
          documentName,
          jurisdiction,
          statuteTitle,
          sectionId: currentSectionId,
          sectionHeading: currentSectionHeading,
          pageNumber: page.pageNumber,
          text: rawChunkText,
          charStart,
          charEnd,
        });
        chunkCounter++;
      } else {
        const paragraphs = rawChunkText.split(/\n{2,}/);
        let subBuffer = '';
        let subPart = 1;
        let searchCursor = Math.max(0, bufferStartOffset - pageStartOffset);

        for (const para of paragraphs) {
          const candidate = subBuffer ? `${subBuffer}\n\n${para}` : para;
          if (candidate.length > 1600 && subBuffer) {
            const trimmedSub = subBuffer.trim();
            const foundIdx = normalizedPageText.indexOf(trimmedSub, searchCursor);
            const charStart = foundIdx >= 0 ? pageStartOffset + foundIdx : pageStartOffset + searchCursor;
            const charEnd = charStart + trimmedSub.length;
            if (foundIdx >= 0) searchCursor = foundIdx + trimmedSub.length;

            chunks.push({
              id: `EV-${documentId.slice(0, 6).toUpperCase()}-${String(chunkCounter).padStart(3, '0')}`,
              documentId,
              documentName,
              jurisdiction,
              statuteTitle,
              sectionId: subPart > 1 ? `${currentSectionId} (Part ${subPart})` : currentSectionId,
              sectionHeading: currentSectionHeading,
              pageNumber: page.pageNumber,
              text: trimmedSub,
              charStart,
              charEnd,
            });
            chunkCounter++;
            subPart++;
            subBuffer = para;
          } else {
            subBuffer = candidate;
          }
        }
        if (subBuffer.trim()) {
          const trimmedSub = subBuffer.trim();
          const foundIdx = normalizedPageText.indexOf(trimmedSub, searchCursor);
          const charStart = foundIdx >= 0 ? pageStartOffset + foundIdx : pageStartOffset + searchCursor;
          const charEnd = charStart + trimmedSub.length;
          chunks.push({
            id: `EV-${documentId.slice(0, 6).toUpperCase()}-${String(chunkCounter).padStart(3, '0')}`,
            documentId,
            documentName,
            jurisdiction,
            statuteTitle,
            sectionId: subPart > 1 ? `${currentSectionId} (Part ${subPart})` : currentSectionId,
            sectionHeading: currentSectionHeading,
            pageNumber: page.pageNumber,
            text: trimmedSub,
            charStart,
            charEnd,
          });
          chunkCounter++;
        }
      }
      bufferLines = [];
      bufferStartOffset = endOffset;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const trimmed = line.trim();
      const isSectionHeader =
        trimmed.length >= 4 && trimmed.length <= 150 && SECTION_HEADER_REGEX.test(trimmed);

      if (isSectionHeader) {
        if (bufferLines.join('\n').trim().length > 0) {
          flushBuffer(runningLineOffset);
        }
        const extracted = extractSectionIdentifier(trimmed, chunkCounter);
        currentSectionId = extracted.sectionId;
        currentSectionHeading = extracted.sectionHeading;
        bufferStartOffset = runningLineOffset;
      }

      bufferLines.push(line);
      runningLineOffset += line.length + 1;
    }

    flushBuffer(runningLineOffset);
    globalOffset += normalizedPageText.length + 2;
  }

  return {
    fullText: fullTextParts.join('\n\n'),
    chunks,
  };
}

/**
 * Parses explicit [Page N] markers in TXT documents or splits PDF pages cleanly.
 */
export function splitTextIntoPages(rawText: string): ParsedPage[] {
  const normalized = rawText.replace(/\r\n/g, '\n');
  const pageMarkerRegex = /(?:^|\n)(?:---\s*Page\s+(\d+)\s*---|\[Page\s+(\d+)\]|===\s*Page\s+(\d+)\s*===)\s*\n/gi;
  const matches = [...normalized.matchAll(pageMarkerRegex)];

  if (matches.length === 0) {
    if (normalized.includes('\f')) {
      return normalized
        .split('\f')
        .map((pageText, idx) => ({ pageNumber: idx + 1, text: pageText }))
        .filter((p) => p.text.trim().length > 0);
    }
    return [{ pageNumber: 1, text: normalized }];
  }

  const pages: ParsedPage[] = [];
  if (matches[0].index && matches[0].index > 0) {
    const pre = normalized.slice(0, matches[0].index).trim();
    if (pre) {
      pages.push({ pageNumber: 1, text: pre });
    }
  }

  for (let i = 0; i < matches.length; i++) {
    const match = matches[i];
    const pageNum = Number(match[1] || match[2] || match[3]);
    const start = (match.index ?? 0) + match[0].length;
    const end = i + 1 < matches.length ? matches[i + 1].index ?? normalized.length : normalized.length;
    const content = normalized.slice(start, end).trim();
    if (content) {
      pages.push({ pageNumber: Number.isFinite(pageNum) ? pageNum : i + 1, text: content });
    }
  }

  return pages.length > 0 ? pages : [{ pageNumber: 1, text: normalized }];
}

export async function parseLegalDocument(input: ParsedDocumentInput): Promise<CorpusDocument> {
  const parseWarnings: string[] = [];
  let pages: ParsedPage[] = [];
  let pageCount: number | null = null;
  let sizeBytes = 0;

  if (input.fileType === 'TXT') {
    const text = input.rawText ?? (input.buffer ? input.buffer.toString('utf-8') : '');
    sizeBytes = input.buffer ? input.buffer.byteLength : Buffer.byteLength(text, 'utf-8');
    if (!text.trim()) {
      throw new Error(`Document "${input.fileName}" contains no readable text.`);
    }
    pages = splitTextIntoPages(text);
    pageCount = pages.length;
  } else if (input.fileType === 'DOCX') {
    if (!input.buffer || input.buffer.byteLength === 0) {
      throw new Error(`DOCX file "${input.fileName}" is empty or unreadable.`);
    }
    sizeBytes = input.buffer.byteLength;
    try {
      const result = await mammoth.extractRawText({ buffer: input.buffer });
      if (result.messages && result.messages.length > 0) {
        for (const msg of result.messages) {
          parseWarnings.push(`DOCX parser notice: ${msg.message}`);
        }
      }
      if (!result.value || !result.value.trim()) {
        throw new Error(
          `DOCX file "${input.fileName}" extracted no readable text (it may contain only scanned images).`
        );
      }
      pages = splitTextIntoPages(result.value);
      pageCount = pages.length;
    } catch (err) {
      throw new Error(
        `Failed to parse DOCX "${input.fileName}": ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  } else if (input.fileType === 'PDF') {
    if (!input.buffer || input.buffer.byteLength === 0) {
      throw new Error(`PDF file "${input.fileName}" is empty or unreadable.`);
    }
    sizeBytes = input.buffer.byteLength;
    try {
      const pdfParseModule = await import('pdf-parse');
      const pdfParse = (pdfParseModule as unknown as { default?: Function; PDFParse?: new (opts: { data: Buffer }) => { getText: () => Promise<{ text: string; pages?: Array<{ num: number; text: string }> }> } }).default;

      if (typeof pdfParse === 'function') {
        const pageTexts: ParsedPage[] = [];
        const parsed = await pdfParse(input.buffer, {
          pagerender: (pageData: {
            pageIndex: number;
            getTextContent: () => Promise<{ items: Array<{ str?: string }> }>;
          }) =>
            pageData.getTextContent().then((textContent) => {
              const joined = textContent.items.map((item) => item.str ?? '').join(' ');
              pageTexts.push({ pageNumber: pageData.pageIndex + 1, text: joined });
              return joined;
            }),
        });
        pageCount = parsed.numpages ?? pageTexts.length ?? null;
        if (pageTexts.length > 0) {
          pages = pageTexts.filter((p) => p.text.trim().length > 0);
        } else if (parsed.text && parsed.text.trim()) {
          pages = splitTextIntoPages(parsed.text);
        }
      } else if ((pdfParseModule as unknown as { PDFParse?: unknown }).PDFParse) {
        const PDFParseCtor = (pdfParseModule as unknown as {
          PDFParse: new (opts: { data: Uint8Array }) => {
            getText: () => Promise<{
              text: string;
              pages?: Array<{ num: number; text: string }>;
              total?: number;
            }>;
          };
        }).PDFParse;
        const parser = new PDFParseCtor({ data: new Uint8Array(input.buffer) });
        const result = await parser.getText();
        pageCount = result.total ?? result.pages?.length ?? null;
        if (result.pages && result.pages.length > 0) {
          pages = result.pages
            .map((p) => ({ pageNumber: p.num, text: p.text }))
            .filter((p) => p.text.trim().length > 0);
        } else if (result.text && result.text.trim()) {
          pages = splitTextIntoPages(result.text);
        }
      } else {
        throw new Error('PDF extraction library could not be initialized.');
      }

      if (pages.length === 0) {
        throw new Error(
          `PDF "${input.fileName}" yielded no extractable text. Scanned image-only PDFs require OCR before ingestion.`
        );
      }
    } catch (err) {
      throw new Error(
        `Failed to extract text from PDF "${input.fileName}": ${
          err instanceof Error ? err.message : String(err)
        }`
      );
    }
  } else {
    throw new Error(`Unsupported file type for "${input.fileName}". Only PDF, DOCX, and TXT are supported.`);
  }

  const documentId = `doc_${crypto.randomBytes(6).toString('hex')}`;
  const jurisdiction = input.jurisdiction.trim() || 'Unspecified Jurisdiction';
  const statuteTitle =
    input.statuteTitle?.trim() ||
    input.fileName.replace(/\.(pdf|docx|txt|md)$/i, '').replace(/[_-]+/g, ' ').trim();

  const { fullText, chunks } = buildEvidenceChunks(
    documentId,
    input.fileName,
    jurisdiction,
    statuteTitle,
    pages
  );

  if (chunks.length === 0) {
    throw new Error(
      `Document "${input.fileName}" could not be segmented into searchable statutory evidence chunks.`
    );
  }

  return {
    id: documentId,
    name: input.fileName,
    fileType: input.fileType,
    jurisdiction,
    statuteTitle: statuteTitle || chunks[0]?.sectionHeading || input.fileName,
    uploadedAt: new Date().toISOString(),
    sizeBytes,
    pageCount,
    isDemoSample: Boolean(input.isDemoSample),
    parseWarnings,
    rawTextLength: fullText.length,
    chunks,
  };
}
