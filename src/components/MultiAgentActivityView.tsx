import React, { useState } from 'react';
import {
  CheckCircle2,
  Loader2,
  XCircle,
  Clock,
  ArrowRight,
  ShieldCheck,
  Cpu,
  ChevronDown,
  ChevronRight,
  Download,
} from 'lucide-react';
import {
  ActiveRunState,
  ComplianceAnalysis,
  NavSection,
} from '../types/lexforge';
import {
  evidenceStatusLabel,
  evidenceStatusTextClass,
  formatDateTime,
  formatDuration,
} from '../utils/format';
import { EvidenceSelection } from './EvidenceDrawer';
import { EmptyWorkspaceState } from './ui/MotionPrimitives';

interface MultiAgentActivityViewProps {
  analysis: ComplianceAnalysis | null;
  activeRun: ActiveRunState | null;
  onNavigate: (section: NavSection) => void;
  onInspectEvidence: (sel: EvidenceSelection) => void;
}

export function MultiAgentActivityView({
  analysis,
  activeRun,
  onNavigate,
  onInspectEvidence,
}: MultiAgentActivityViewProps) {
  const [expandedAgentId, setExpandedAgentId] = useState<string | null>(null);
  const logs = activeRun?.agentLogs ?? analysis?.agentLogs ?? [];

  function getAgentPayload(agentId: string): unknown {
    if (!analysis) return null;
    switch (agentId) {
      case 'AGENT_01':
        return {
          agent: 'AGENT_01 Legal Researcher',
          retrievedCount: analysis.evidenceRecords.length,
          verifiedCount: analysis.evidenceRecords.filter(
            (e) => e.verificationStatus === 'VERIFIED'
          ).length,
          evidenceRecords: analysis.evidenceRecords,
        };
      case 'AGENT_02':
        return {
          agent: 'AGENT_02 Obligation Extractor',
          obligationsCount: analysis.obligations.length,
          obligations: analysis.obligations,
        };
      case 'AGENT_03':
        return {
          agent: 'AGENT_03 Regulatory Conflict Detector',
          conflictsCount: analysis.conflicts.length,
          conflicts: analysis.conflicts,
        };
      case 'AGENT_04':
        return {
          agent: 'AGENT_04 Compliance Architecture Engineer',
          architecture: analysis.architecture,
          policySpec: analysis.policySpec,
        };
      case 'AGENT_05':
        return {
          agent: 'AGENT_05 Regulatory Amendment Monitor',
          simulationsCount: analysis.amendments.length,
          amendments: analysis.amendments,
        };
      default:
        return null;
    }
  }

  if (!analysis && !activeRun) {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E4E9F1]">
          <h1 className="text-2xl font-bold text-[#172033]">Multi-Agent Activity</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Live orchestration trace for all five specialist compliance-engineering agents.
          </p>
        </div>
        <EmptyWorkspaceState
          icon={<Cpu className="w-5 h-5" />}
          title="No Multi-Agent Execution Initiated Yet"
          description="Start a new compliance analysis to watch Agent 01 (Legal Researcher) through Agent 04 (Compliance Architecture Engineer) execute sequentially with real timings and deterministic citation verification."
          primaryAction={{
            label: 'Start New Analysis',
            onClick: () => onNavigate('new-analysis'),
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <h1 className="text-2xl font-bold text-[#172033]">Multi-Agent Activity</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {analysis?.featureTitle || 'Active Orchestration Run'} ·{' '}
            <span className="font-mono text-xs text-[#172033]">
              {activeRun?.status === 'RUNNING'
                ? activeRun.currentStage
                : analysis?.status === 'COMPLETED'
                ? `Completed v${analysis.version}`
                : analysis?.errorMessage || 'Status recorded'}
            </span>
          </p>
        </div>
        {analysis?.status === 'COMPLETED' && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href={`/api/analyses/${encodeURIComponent(analysis.id)}/export?format=json`}
              download={`lexforge-${analysis.id}-v${analysis.version}.json`}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 text-[#315EFB]" />
              Export Provenance JSON
            </a>
            <button
              type="button"
              onClick={() => onNavigate('conflict-matrix')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-xs font-medium whitespace-nowrap"
            >
              Open Conflict Matrix
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {analysis?.status === 'FAILED' && analysis.errorMessage && (
        <div className="p-4 rounded-lg bg-[#D94848]/8 border border-[#D94848]/30 text-xs text-[#D94848]">
          Pipeline Error: {analysis.errorMessage}
        </div>
      )}

      {/* Five Specialist Agent Pipeline Table */}
      <section className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E9F1] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#172033]">
            Orchestrated Specialist Agent Stages
          </h2>
          <span className="text-xs text-[#64748B] font-mono">
            Sequential JSON-validated execution
          </span>
        </div>
        <div className="divide-y divide-[#E4E9F1]">
          {logs.map((agent) => {
            const isExpanded = expandedAgentId === agent.agentId;
            const payload = isExpanded ? getAgentPayload(agent.agentId) : null;
            return (
              <div key={agent.agentId} className="p-5 space-y-3">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
                  <div className="lg:col-span-4 flex items-start gap-3">
                    <div className="mt-0.5 shrink-0">
                      {agent.status === 'COMPLETED' ? (
                        <CheckCircle2 className="w-4 h-4 text-[#0F9F78]" />
                      ) : agent.status === 'RUNNING' ? (
                        <Loader2 className="w-4 h-4 text-[#315EFB] animate-spin" />
                      ) : agent.status === 'FAILED' ? (
                        <XCircle className="w-4 h-4 text-[#D94848]" />
                      ) : (
                        <Clock className="w-4 h-4 text-[#94A3B8]" />
                      )}
                    </div>
                    <div>
                      <div className="text-xs font-mono text-[#315EFB]">
                        {agent.agentId.replace('_', ' ')}
                      </div>
                      <div className="text-sm font-semibold text-[#172033]">
                        {agent.name}
                      </div>
                      <p className="mt-0.5 text-xs text-[#64748B] leading-relaxed">
                        {agent.role}
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-6 space-y-1.5 text-xs">
                    <div>
                      <span className="text-[#64748B]">Input: </span>
                      <span className="text-[#172033]">{agent.inputSummary}</span>
                    </div>
                    <div>
                      <span className="text-[#64748B]">Output: </span>
                      <span
                        className={
                          agent.status === 'FAILED'
                            ? 'text-[#D94848] font-medium'
                            : agent.status === 'RUNNING'
                            ? 'text-[#315EFB] font-medium'
                            : 'text-[#172033]'
                        }
                      >
                        {agent.outputSummary}
                      </span>
                    </div>
                    {analysis && agent.status === 'COMPLETED' && (
                      <div className="pt-1">
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() =>
                            setExpandedAgentId(isExpanded ? null : agent.agentId)
                          }
                          className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-[#315EFB] hover:underline"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                          {isExpanded
                            ? 'Hide Structured Agent Output'
                            : 'Inspect Structured Agent Output'}
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-2 lg:text-right text-xs font-mono tabular-nums space-y-1">
                    <div
                      className={
                        agent.status === 'COMPLETED'
                          ? 'text-[#0F9F78] font-semibold'
                          : agent.status === 'RUNNING'
                          ? 'text-[#315EFB] font-semibold'
                          : agent.status === 'FAILED'
                          ? 'text-[#D94848] font-semibold'
                          : 'text-[#64748B]'
                      }
                    >
                      {agent.status}
                    </div>
                    <div className="text-[#172033]">
                      {formatDuration(agent.durationMs)}
                    </div>
                    {agent.completedAt && (
                      <div className="text-[11px] text-[#64748B]">
                        {formatDateTime(agent.completedAt)}
                      </div>
                    )}
                  </div>
                </div>

                {isExpanded && payload !== null && (
                  <pre className="p-4 rounded-md bg-[#111827] text-slate-100 text-[11px] font-mono overflow-x-auto max-h-80 leading-relaxed">
                    {JSON.stringify(payload, null, 2)}
                  </pre>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Extracted Verified Obligations Feed (from Agent 02) */}
      {analysis && analysis.obligations.length > 0 && (
        <section className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E4E9F1] flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#172033]">
              Agent 02 Extracted Statutory Obligations ({analysis.obligations.length})
            </h2>
            <span className="text-xs text-[#64748B]">
              Click any citation ID to inspect the verbatim source passage
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#E4E9F1] text-[#64748B] bg-[#F5F7FA]">
                  <th className="py-3 px-4 font-medium">ID</th>
                  <th className="py-3 px-4 font-medium">Jurisdiction & Section</th>
                  <th className="py-3 px-4 font-medium">Classification</th>
                  <th className="py-3 px-4 font-medium">Obligation & Conditions</th>
                  <th className="py-3 px-4 font-medium">Deadline</th>
                  <th className="py-3 px-4 font-medium">Evidence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E4E9F1]">
                {analysis.obligations.map((ob) => (
                  <tr key={ob.id} className="hover:bg-[#F5F7FA]/70 transition-colors align-top">
                    <td className="py-3.5 px-4 font-mono font-medium text-[#315EFB] whitespace-nowrap">
                      {ob.id}
                    </td>
                    <td className="py-3.5 px-4 min-w-[180px]">
                      <div className="font-semibold text-[#172033]">{ob.jurisdiction}</div>
                      <div className="text-[#64748B] mt-0.5">
                        {ob.statute} · <span className="font-mono text-[#172033]">{ob.sectionId}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-mono text-[#172033]">{ob.type}</div>
                      {ob.protectedRight && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#0F9F78]">
                          <ShieldCheck className="w-3 h-3" />
                          Protected Right
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 max-w-md">
                      <div className="text-[#172033] leading-relaxed">{ob.summary}</div>
                      <div className="mt-1 text-[11px] text-[#64748B]">
                        Conditions: {ob.conditions} · Scope: {ob.territorialScope}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-[#172033] whitespace-nowrap">
                      {ob.deadline ?? 'None stated'}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectEvidence({
                            evidenceId: ob.citation.evidenceId,
                            documentId: ob.citation.documentId,
                            documentName: ob.citation.documentName,
                            sectionId: ob.citation.sectionId,
                            verbatimQuote: ob.citation.verbatimQuote,
                            verificationStatus: ob.citation.verificationStatus,
                            verificationNotes: ob.citation.verificationNotes,
                            relatedObligation: ob.summary,
                          })
                        }
                        className="font-mono text-[#315EFB] hover:text-[#254EDB] underline decoration-[#315EFB]/40 underline-offset-2"
                      >
                        {ob.citation.evidenceId}
                      </button>
                      <div
                        className={`mt-1 text-[11px] ${evidenceStatusTextClass(
                          ob.citation.verificationStatus
                        )}`}
                      >
                        {evidenceStatusLabel(ob.citation.verificationStatus)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
