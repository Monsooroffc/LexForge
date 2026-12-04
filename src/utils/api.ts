import {
  ActiveRunState,
  ComplianceAnalysis,
  CorpusDocument,
  EvidenceStatus,
} from '../types/lexforge';

export interface WorkspaceStateResponse {
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
  storageMode: 'local-file' | 'ephemeral-memory';
  storageNotice: string;
  modelName: string;
  fallbackModelName: string;
  geminiConfigured: boolean;
  demoPresets: {
    feature: { title: string; description: string };
    amendment: {
      simulatedJurisdiction: string;
      hypotheticalSectionLabel: string;
      effectiveDate: string;
      clauseText: string;
    };
  };
}

export interface LiveCitationCheckResponse {
  verified: boolean;
  status: EvidenceStatus;
  reason: string;
  matchedChunk: {
    id: string;
    documentId: string;
    documentName: string;
    jurisdiction: string;
    sectionId: string;
    sectionHeading: string;
    pageNumber: number | null;
    text: string;
  } | null;
  exactSourceQuote: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      typeof (data as { error?: string }).error === 'string'
        ? (data as { error: string }).error
        : `Request failed with status ${res.status}`;
    throw new Error(msg);
  }
  return data as T;
}

export async function fetchWorkspaceState(): Promise<WorkspaceStateResponse> {
  const res = await fetch('/api/state');
  return parseJsonOrThrow<WorkspaceStateResponse>(res);
}

export async function restoreWorkspaceSnapshot(payload: {
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
}): Promise<{
  ok: boolean;
  restoredDocuments: number;
  restoredAnalyses: number;
  documents: CorpusDocument[];
  analyses: ComplianceAnalysis[];
}> {
  const res = await fetch('/api/workspace/restore', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function uploadCorpusFiles(params: {
  files: File[];
  jurisdiction: string;
  statuteTitle?: string;
}): Promise<{ documents: CorpusDocument[]; warnings: string[] }> {
  const form = new FormData();
  form.append('jurisdiction', params.jurisdiction);
  if (params.statuteTitle) form.append('statuteTitle', params.statuteTitle);
  for (const file of params.files) {
    form.append('files', file);
  }
  const res = await fetch('/api/corpus/upload', {
    method: 'POST',
    body: form,
  });
  return parseJsonOrThrow<{ documents: CorpusDocument[]; warnings: string[] }>(res);
}

export async function ingestRawStatutoryText(payload: {
  fileName: string;
  jurisdiction: string;
  statuteTitle?: string;
  rawText: string;
}): Promise<{ document: CorpusDocument }> {
  const res = await fetch('/api/corpus/text', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ document: CorpusDocument }>(res);
}

export async function loadIllustrativeSampleCorpus(): Promise<{
  addedCount: number;
  documents: CorpusDocument[];
  demoFeature: { title: string; description: string };
}> {
  const res = await fetch('/api/corpus/load-sample', { method: 'POST' });
  return parseJsonOrThrow(res);
}

export async function removeCorpusDocument(id: string): Promise<void> {
  const res = await fetch(`/api/corpus/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}

export async function launchMultiAgentAnalysis(payload: {
  featureTitle: string;
  featureDescription: string;
  jurisdictions: string[];
  documentIds?: string[];
}): Promise<{ runId: string; analysisId: string }> {
  const res = await fetch('/api/analyses/run', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<{ runId: string; analysisId: string }>(res);
}

export async function pollRunStatus(
  runId: string
): Promise<{ run: ActiveRunState; analysis: ComplianceAnalysis | null }> {
  const res = await fetch(`/api/runs/${encodeURIComponent(runId)}`);
  return parseJsonOrThrow(res);
}

export async function loadSimulatorTestBaseline(): Promise<{
  analysis: ComplianceAnalysis;
  documents: CorpusDocument[];
}> {
  const res = await fetch('/api/simulator/load-test-baseline', {
    method: 'POST',
  });
  return parseJsonOrThrow(res);
}

export async function simulateAmendment(
  analysisId: string,
  payload: {
    simulatedJurisdiction: string;
    hypotheticalSectionLabel: string;
    effectiveDate: string;
    clauseText: string;
  }
): Promise<{ analysis: ComplianceAnalysis; simulationId: string }> {
  const res = await fetch(`/api/analyses/${encodeURIComponent(analysisId)}/simulate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow(res);
}

export async function verifyCitationLive(payload: {
  sectionId: string;
  verbatimQuote: string;
  documentId?: string;
}): Promise<LiveCitationCheckResponse> {
  const res = await fetch('/api/verify-citation', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return parseJsonOrThrow<LiveCitationCheckResponse>(res);
}

export async function deleteAnalysisById(id: string): Promise<void> {
  const res = await fetch(`/api/analyses/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  await parseJsonOrThrow<{ ok: boolean }>(res);
}
