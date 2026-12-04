import React from 'react';
import { Download, ExternalLink, FileCode2, ShieldAlert, FileCheck2 } from 'lucide-react';
import {
  ComplianceAnalysis,
  LEGAL_DISCLAIMER,
  NavSection,
} from '../types/lexforge';
import {
  evidenceStatusLabel,
  evidenceStatusTextClass,
  formatDateTime,
} from '../utils/format';
import { EvidenceSelection } from './EvidenceDrawer';
import { EmptyWorkspaceState } from './ui/MotionPrimitives';

interface PolicySpecViewProps {
  analysis: ComplianceAnalysis | null;
  onNavigate: (section: NavSection) => void;
  onInspectEvidence: (sel: EvidenceSelection) => void;
}

export function PolicySpecView({
  analysis,
  onNavigate,
  onInspectEvidence,
}: PolicySpecViewProps) {
  const spec = analysis?.policySpec ?? null;

  if (!analysis || !spec) {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E4E9F1]">
          <h1 className="text-2xl font-bold text-[#172033]">Policy Specifications</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Evidence-traced technical compliance policy specification ready for engineering and legal counsel review.
          </p>
        </div>
        <EmptyWorkspaceState
          icon={<FileCheck2 className="w-5 h-5" />}
          title="No Policy Specification Generated Yet"
          description="Complete a cross-jurisdictional analysis to generate a formal, exportable engineering and legal compliance specification."
          primaryAction={{
            label: 'Start New Analysis',
            onClick: () => onNavigate('new-analysis'),
          }}
        />
      </div>
    );
  }

  const sections: Array<{ title: string; items: string[] }> = [
    { title: 'Verified Statutory Obligations Summary', items: spec.obligationsSummary },
    { title: 'Required Technical Controls', items: spec.requiredTechnicalControls },
    { title: 'Data Storage & Residency Requirements', items: spec.dataStorageRequirements },
    { title: 'Data Access & Audit Conditions', items: spec.dataAccessConditions },
    { title: 'Retention Requirements', items: spec.retentionRequirements },
    { title: 'Deletion & Erasure Requirements', items: spec.deletionRequirements },
    { title: 'Breach & Incident Notification Requirements', items: spec.notificationRequirements },
    { title: 'Outstanding Uncertainties', items: spec.outstandingUncertainties },
    { title: 'Mandatory Human Legal Review Requirements', items: spec.humanReviewRequirements },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <div className="text-xs font-mono text-[#64748B]">
            SPEC-{analysis.id.toUpperCase()} · v{analysis.version} · Generated{' '}
            {formatDateTime(spec.generatedAt)}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-[#172033]">
            Policy Specification: {analysis.featureTitle}
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Jurisdictions covered: {spec.jurisdictions.join(', ')}
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <a
            href={`/api/analyses/${encodeURIComponent(analysis.id)}/export?format=markdown`}
            download
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-white text-xs font-medium transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export Markdown
          </a>
          <a
            href={`/api/analyses/${encodeURIComponent(analysis.id)}/export?format=json`}
            download
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-[#172033] text-xs font-medium transition-colors whitespace-nowrap"
          >
            <FileCode2 className="w-3.5 h-3.5 text-[#315EFB]" />
            Export JSON
          </a>
        </div>
      </div>

      {/* Report Legal Disclaimer */}
      <div className="p-4 rounded-lg bg-[#C68A20]/10 border border-[#C68A20]/30 flex items-start gap-3 text-xs text-[#172033]">
        <ShieldAlert className="w-4 h-4 text-[#C68A20] shrink-0 mt-0.5" />
        <span>{LEGAL_DISCLAIMER}</span>
      </div>

      {/* Feature Scope */}
      <section className="p-6 rounded-lg bg-white border border-[#E4E9F1]">
        <h2 className="text-sm font-semibold text-[#172033]">
          Product Feature Scope
        </h2>
        <p className="mt-2 text-sm text-[#172033] leading-relaxed">
          {spec.featureDescription}
        </p>
      </section>

      {/* Policy Clauses Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {sections.map((sec) => (
          <div
            key={sec.title}
            className="p-5 rounded-lg bg-white border border-[#E4E9F1] space-y-3"
          >
            <h2 className="text-sm font-semibold text-[#172033]">{sec.title}</h2>
            {sec.items.length === 0 ? (
              <p className="text-xs text-[#64748B]">
                No specific requirement established by the supplied corpus for this section.
              </p>
            ) : (
              <ul className="space-y-2 text-xs text-[#172033] leading-relaxed">
                {sec.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-mono text-[#64748B] tabular-nums shrink-0">
                      {String(i + 1).padStart(2, '0')}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </section>

      {/* Evidence Traceability Matrix */}
      <section className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#E4E9F1]">
          <h2 className="text-sm font-semibold text-[#172033]">
            Policy-to-Statute Evidence Traceability ({spec.evidenceTrace.length})
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            Every policy requirement maps to verified statutory evidence IDs. Click any ID to inspect the exact source excerpt.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E4E9F1] bg-[#F5F7FA] text-[#64748B]">
                <th className="py-3 px-4 font-medium">Policy Section</th>
                <th className="py-3 px-4 font-medium">Requirement</th>
                <th className="py-3 px-4 font-medium">Supporting Evidence IDs</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9F1]">
              {spec.evidenceTrace.map((trace, idx) => (
                <tr key={idx} className="hover:bg-[#F5F7FA]/75 align-top">
                  <td className="py-3 px-4 font-semibold text-[#172033] whitespace-nowrap">
                    {trace.policySection}
                  </td>
                  <td className="py-3 px-4 text-[#172033] leading-relaxed">
                    {trace.requirement}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-2">
                      {trace.evidenceIds.length > 0 ? (
                        trace.evidenceIds.map((evId) => (
                          <button
                            key={evId}
                            type="button"
                            onClick={() =>
                              onInspectEvidence({
                                evidenceId: evId,
                                verificationStatus: trace.verificationStatus,
                                relatedObligation: trace.requirement,
                              })
                            }
                            className="inline-flex items-center gap-1 font-mono text-[#315EFB] hover:underline"
                          >
                            {evId}
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        ))
                      ) : (
                        <span className="text-[#64748B] font-mono">None verified</span>
                      )}
                    </div>
                  </td>
                  <td
                    className={`py-3 px-4 whitespace-nowrap ${evidenceStatusTextClass(
                      trace.verificationStatus
                    )}`}
                  >
                    {evidenceStatusLabel(trace.verificationStatus)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
