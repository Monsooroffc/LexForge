import {
  ConflictClassification,
  EvidenceStatus,
  Severity,
} from '../types/lexforge';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDuration(ms: number | null): string {
  if (ms === null || ms === undefined) return '—';
  if (ms < 1000) return `${ms} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function formatClassificationLabel(c: ConflictClassification | 'NONE'): string {
  switch (c) {
    case 'DIRECT_CONFLICT':
      return 'Direct Conflict';
    case 'CONDITIONAL_CONFLICT':
      return 'Conditional Conflict';
    case 'APPARENT_CONFLICT':
      return 'Apparent Conflict';
    case 'COMPATIBLE_OBLIGATIONS':
      return 'Compatible Obligations';
    case 'INSUFFICIENT_EVIDENCE':
      return 'Insufficient Evidence';
    case 'NONE':
      return 'New Conflict';
  }
}

export function classificationTextClass(c: ConflictClassification | 'NONE'): string {
  switch (c) {
    case 'DIRECT_CONFLICT':
      return 'text-[#D94848] font-semibold';
    case 'CONDITIONAL_CONFLICT':
      return 'text-[#C68A20] font-semibold';
    case 'APPARENT_CONFLICT':
      return 'text-[#315EFB] font-medium';
    case 'COMPATIBLE_OBLIGATIONS':
      return 'text-[#0F9F78] font-medium';
    case 'INSUFFICIENT_EVIDENCE':
      return 'text-[#64748B] font-medium';
    case 'NONE':
      return 'text-[#64748B]';
  }
}

export function severityTextClass(s: Severity | 'NONE'): string {
  switch (s) {
    case 'CRITICAL':
      return 'text-[#D94848] font-semibold';
    case 'HIGH':
      return 'text-[#C68A20] font-semibold';
    case 'MEDIUM':
      return 'text-[#315EFB] font-medium';
    case 'LOW':
      return 'text-[#64748B]';
    case 'NONE':
      return 'text-[#64748B]';
  }
}

export function severityRank(s: Severity): number {
  switch (s) {
    case 'CRITICAL':
      return 4;
    case 'HIGH':
      return 3;
    case 'MEDIUM':
      return 2;
    case 'LOW':
      return 1;
  }
}

export function evidenceStatusLabel(status: EvidenceStatus): string {
  switch (status) {
    case 'VERIFIED':
      return 'Verified';
    case 'UNVERIFIED':
      return 'Unverified';
    case 'CONFLICTING_EVIDENCE':
      return 'Conflicting Evidence';
    case 'SIMULATED':
      return 'Simulated — Not Verified Law';
  }
}

export function evidenceStatusTextClass(status: EvidenceStatus): string {
  switch (status) {
    case 'VERIFIED':
      return 'text-[#0F9F78] font-medium';
    case 'UNVERIFIED':
      return 'text-[#D94848] font-medium';
    case 'CONFLICTING_EVIDENCE':
      return 'text-[#C68A20] font-medium';
    case 'SIMULATED':
      return 'text-[#C68A20] font-semibold';
  }
}

export function impactTagLabel(
  tag:
    | 'NEWLY_AFFECTED'
    | 'PREVIOUSLY_AFFECTED'
    | 'NEWLY_UNRESOLVED'
    | 'NO_LONGER_AFFECTED'
    | 'REQUIRES_HUMAN_REVIEW'
): string {
  switch (tag) {
    case 'NEWLY_AFFECTED':
      return 'Newly Affected';
    case 'PREVIOUSLY_AFFECTED':
      return 'Previously Affected';
    case 'NEWLY_UNRESOLVED':
      return 'Newly Unresolved';
    case 'NO_LONGER_AFFECTED':
      return 'No Longer Affected';
    case 'REQUIRES_HUMAN_REVIEW':
      return 'Requires Human Review';
  }
}

export function impactTagClass(
  tag:
    | 'NEWLY_AFFECTED'
    | 'PREVIOUSLY_AFFECTED'
    | 'NEWLY_UNRESOLVED'
    | 'NO_LONGER_AFFECTED'
    | 'REQUIRES_HUMAN_REVIEW'
): string {
  switch (tag) {
    case 'NEWLY_AFFECTED':
      return 'text-[#C68A20] font-medium';
    case 'PREVIOUSLY_AFFECTED':
      return 'text-[#315EFB] font-medium';
    case 'NEWLY_UNRESOLVED':
      return 'text-[#D94848] font-semibold';
    case 'NO_LONGER_AFFECTED':
      return 'text-[#0F9F78] font-medium';
    case 'REQUIRES_HUMAN_REVIEW':
      return 'text-[#C68A20] font-semibold';
  }
}
