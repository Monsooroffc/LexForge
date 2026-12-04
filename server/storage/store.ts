import fs from 'node:fs';
import path from 'node:path';
import { ComplianceAnalysis, CorpusDocument } from '../../src/types/lexforge';

interface PersistedData {
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
}

export type StorageMode = 'local-file' | 'ephemeral-memory';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'lexforge-store.json');

let memoryCache: PersistedData | null = null;
let detectedStorageMode: StorageMode = 'local-file';

function probeWritableFilesystem(): StorageMode {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const probePath = path.resolve(DATA_DIR, '.write-probe');
    fs.writeFileSync(probePath, 'ok', 'utf-8');
    fs.unlinkSync(probePath);
    return 'local-file';
  } catch {
    return 'ephemeral-memory';
  }
}

export function getStorageMode(): StorageMode {
  return detectedStorageMode;
}

export function getStorageNotice(): string {
  if (detectedStorageMode === 'ephemeral-memory') {
    return 'Demo Mode (ephemeral server memory): Read-only filesystem detected. Export or sync your browser snapshot to retain uploaded statutes and analyses across serverless restarts; attach PostgreSQL or Firestore for durable multi-instance production storage.';
  }
  return 'Local file persistence (data/lexforge-store.json) with browser snapshot backup. Durable on this server instance; ephemeral serverless runtimes (such as Vercel) require an external database for persistent multi-instance storage.';
}

function ensureLoaded(): PersistedData {
  if (memoryCache) return memoryCache;
  detectedStorageMode = probeWritableFilesystem();

  if (detectedStorageMode === 'local-file') {
    try {
      if (fs.existsSync(STORE_PATH)) {
        const raw = fs.readFileSync(STORE_PATH, 'utf-8');
        const parsed = JSON.parse(raw) as Partial<PersistedData>;
        memoryCache = {
          documents: Array.isArray(parsed.documents) ? parsed.documents : [],
          analyses: Array.isArray(parsed.analyses) ? parsed.analyses : [],
        };
        return memoryCache;
      }
    } catch {
      // Fall back to clean empty state if store file was corrupted
    }
  }

  memoryCache = { documents: [], analyses: [] };
  return memoryCache;
}

function flushToDisk(): void {
  const data = ensureLoaded();
  if (detectedStorageMode !== 'local-file') return;
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    const tempPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempPath, STORE_PATH);
  } catch {
    detectedStorageMode = 'ephemeral-memory';
  }
}

export function listDocuments(): CorpusDocument[] {
  return ensureLoaded().documents;
}

export function getDocumentById(id: string): CorpusDocument | undefined {
  return ensureLoaded().documents.find((d) => d.id === id);
}

export function saveDocument(doc: CorpusDocument): CorpusDocument {
  const store = ensureLoaded();
  const existingIdx = store.documents.findIndex((d) => d.id === doc.id);
  if (existingIdx >= 0) {
    store.documents[existingIdx] = doc;
  } else {
    store.documents.unshift(doc);
  }
  flushToDisk();
  return doc;
}

export function deleteDocument(id: string): boolean {
  const store = ensureLoaded();
  const prevLen = store.documents.length;
  store.documents = store.documents.filter((d) => d.id !== id);
  if (store.documents.length !== prevLen) {
    flushToDisk();
    return true;
  }
  return false;
}

export function listAnalyses(): ComplianceAnalysis[] {
  return ensureLoaded().analyses;
}

export function getAnalysisById(id: string): ComplianceAnalysis | undefined {
  return ensureLoaded().analyses.find((a) => a.id === id);
}

export function saveAnalysis(analysis: ComplianceAnalysis): ComplianceAnalysis {
  const store = ensureLoaded();
  const idx = store.analyses.findIndex((a) => a.id === analysis.id);
  if (idx >= 0) {
    store.analyses[idx] = analysis;
  } else {
    store.analyses.unshift(analysis);
  }
  flushToDisk();
  return analysis;
}

export function deleteAnalysis(id: string): boolean {
  const store = ensureLoaded();
  const prevLen = store.analyses.length;
  store.analyses = store.analyses.filter((a) => a.id !== id);
  if (store.analyses.length !== prevLen) {
    flushToDisk();
    return true;
  }
  return false;
}

/**
 * Restores documents & analyses from a client-side backup snapshot when an
 * ephemeral serverless runtime cold-starts with empty storage.
 */
export function mergeRestoredWorkspace(payload: {
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
}): { restoredDocuments: number; restoredAnalyses: number } {
  const store = ensureLoaded();
  const existingDocIds = new Set(store.documents.map((d) => d.id));
  const existingAnIds = new Set(store.analyses.map((a) => a.id));

  let restoredDocuments = 0;
  let restoredAnalyses = 0;

  for (const doc of payload.documents) {
    if (doc && typeof doc.id === 'string' && !existingDocIds.has(doc.id)) {
      store.documents.push(doc);
      existingDocIds.add(doc.id);
      restoredDocuments++;
    }
  }

  for (const an of payload.analyses) {
    if (an && typeof an.id === 'string' && !existingAnIds.has(an.id)) {
      store.analyses.push(an);
      existingAnIds.add(an.id);
      restoredAnalyses++;
    }
  }

  if (restoredDocuments > 0 || restoredAnalyses > 0) {
    flushToDisk();
  }
  return { restoredDocuments, restoredAnalyses };
}
