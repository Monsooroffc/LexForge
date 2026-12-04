import React from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Database,
  ArrowRight,
  Lock,
  ExternalLink,
  Ban,
  CheckCircle2,
  Boxes,
} from 'lucide-react';
import { ComplianceAnalysis, NavSection } from '../types/lexforge';
import { EvidenceSelection } from './EvidenceDrawer';
import { EmptyWorkspaceState } from './ui/MotionPrimitives';

interface ArchitectureDesignerViewProps {
  analysis: ComplianceAnalysis | null;
  onNavigate: (section: NavSection) => void;
  onInspectEvidence: (sel: EvidenceSelection) => void;
}

export function ArchitectureDesignerView({
  analysis,
  onNavigate,
  onInspectEvidence,
}: ArchitectureDesignerViewProps) {
  const arch = analysis?.architecture ?? null;

  if (!analysis || !arch) {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E4E9F1]">
          <h1 className="text-2xl font-bold text-[#172033]">
            Compliant Architecture Designer
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Regional storage strategy, cross-border data-flow controls, Architecture Proof traceability, and Mandatory Rights Protection Engine.
          </p>
        </div>
        <EmptyWorkspaceState
          icon={<Boxes className="w-5 h-5" />}
          title="No Generated Technical Architecture Available Yet"
          description="Execute a multi-jurisdictional compliance analysis to synthesize regional hosting strategies, cross-border transfer guards, and mandatory rights controls."
          primaryAction={{
            label: 'Run Compliance Analysis',
            onClick: () => onNavigate('new-analysis'),
          }}
        />
      </div>
    );
  }

  const rp = arch.rightsProtection;

  return (
    <div className="space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <h1 className="text-2xl font-bold text-[#172033]">
            Compliant Technical Architecture Designer
          </h1>
          <p className="mt-1 text-sm text-[#64748B] max-w-3xl leading-relaxed">
            {arch.overview}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('policy-spec')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-white hover:bg-[#F5F7FA] border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap shrink-0"
        >
          View Policy Specification
          <ArrowRight className="w-3.5 h-3.5 text-[#315EFB]" />
        </button>
      </div>

      {/* Mandatory Rights Protection Engine Status */}
      <section className="p-6 rounded-lg bg-white border border-[#E4E9F1] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {rp.overallStatus === 'ENFORCED' ? (
              <ShieldCheck className="w-5 h-5 text-[#0F9F78] shrink-0" />
            ) : (
              <AlertTriangle className="w-5 h-5 text-[#C68A20] shrink-0" />
            )}
            <div>
              <h2 className="text-base font-semibold text-[#172033]">
                Mandatory Rights Protection Engine
              </h2>
              <p className="text-xs text-[#64748B]">
                Deterministic audit verifying non-negotiable statutory erasure rights and breach notification deadlines are never weakened.
              </p>
            </div>
          </div>
          <div
            className={`text-xs font-mono font-semibold whitespace-nowrap ${
              rp.overallStatus === 'ENFORCED'
                ? 'text-[#0F9F78]'
                : rp.overallStatus === 'REQUIRES_REMEDIATION'
                ? 'text-[#D94848]'
                : 'text-[#C68A20]'
            }`}
          >
            Rights Protection: {rp.overallStatus.replace(/_/g, ' ')}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs">
            <div className="text-[#64748B]">Right to Erasure Protection</div>
            <div className="mt-1 text-sm font-semibold text-[#172033]">
              {rp.erasureRightStatus}
            </div>
          </div>
          <div className="p-4 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs">
            <div className="text-[#64748B]">Breach Notification Window Protection</div>
            <div className="mt-1 text-sm font-semibold text-[#172033]">
              {rp.breachNotificationStatus}
            </div>
          </div>
        </div>

        {rp.flaggedViolations.length > 0 && (
          <div className="p-4 rounded-md bg-[#D94848]/8 border border-[#D94848]/30 space-y-1.5 text-xs text-[#D94848]">
            <div className="font-semibold">
              Flagged Mandatory Rights Remediation Items:
            </div>
            {rp.flaggedViolations.map((flag, i) => (
              <div key={i}>• {flag}</div>
            ))}
          </div>
        )}

        <div className="divide-y divide-[#E4E9F1] border-t border-[#E4E9F1] pt-2">
          {rp.protectedItems.map((item, idx) => (
            <div
              key={`${item.rightName}-${idx}`}
              className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
            >
              <div>
                <div className="font-semibold text-[#172033]">
                  {item.rightName} · <span className="text-[#315EFB]">{item.jurisdiction}</span>
                </div>
                <div className="text-[#64748B] mt-0.5">
                  {item.statutoryReference} · Deadline: {item.deadlinePreserved}
                </div>
                <div className="text-[#64748B] mt-0.5">{item.assessmentNotes}</div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`font-mono font-semibold ${
                    item.status === 'PROTECTED'
                      ? 'text-[#0F9F78]'
                      : item.status === 'FLAGGED_VIOLATION'
                      ? 'text-[#D94848]'
                      : 'text-[#C68A20]'
                  }`}
                >
                  {item.status}
                </span>
                {item.evidenceId && (
                  <button
                    type="button"
                    onClick={() =>
                      onInspectEvidence({
                        evidenceId: item.evidenceId!,
                        verificationStatus: 'VERIFIED',
                        relatedObligation: item.rightName,
                      })
                    }
                    className="font-mono text-[#315EFB] hover:underline"
                  >
                    {item.evidenceId}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Visual Regional Storage & Data-Flow Topology */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-lg bg-white border border-[#E4E9F1] space-y-4">
          <h2 className="text-base font-semibold text-[#172033] flex items-center gap-2">
            <Database className="w-4 h-4 text-[#315EFB]" />
            Regional Data-Residency Topology ({arch.regions.length})
          </h2>
          <div className="space-y-3">
            {arch.regions.map((region) => (
              <div
                key={region.id}
                className="p-4 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-semibold text-[#172033]">
                    {region.regionName}
                  </div>
                  <span className="text-xs font-mono font-medium text-[#315EFB]">
                    {region.jurisdiction}
                  </span>
                </div>
                <div className="text-xs text-[#172033] leading-relaxed">
                  {region.residencyConstraint}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#64748B]">
                  <Lock className="w-3.5 h-3.5 text-[#7C3AED] shrink-0" />
                  <span>{region.encryptionControl}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#64748B]">
                  <span>Data classes: {region.dataClasses.join(', ')}</span>
                  <div className="flex items-center gap-2">
                    {region.supportingEvidenceIds.map((evId) => (
                      <button
                        key={evId}
                        type="button"
                        onClick={() =>
                          onInspectEvidence({
                            evidenceId: evId,
                            verificationStatus: 'VERIFIED',
                            relatedObligation: region.residencyConstraint,
                          })
                        }
                        className="font-mono text-[#315EFB] hover:underline"
                      >
                        {evId}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6 p-6 rounded-lg bg-white border border-[#E4E9F1] space-y-4">
          <h2 className="text-base font-semibold text-[#172033]">
            Cross-Border & Audit Data-Flow Controls ({arch.dataFlows.length})
          </h2>
          <div className="space-y-3">
            {arch.dataFlows.map((flow) => (
              <div
                key={flow.id}
                className="p-4 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="font-semibold text-[#172033] flex items-center gap-1.5 flex-wrap">
                    <span>{flow.from}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#315EFB] shrink-0" />
                    <span>{flow.to}</span>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 font-mono font-semibold shrink-0 ${
                      flow.allowed ? 'text-[#0F9F78]' : 'text-[#D94848]'
                    }`}
                  >
                    {flow.allowed ? (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    ) : (
                      <Ban className="w-3.5 h-3.5" />
                    )}
                    {flow.allowed ? 'Permitted w/ Control' : 'Prohibited'}
                  </span>
                </div>
                <div className="text-xs text-[#64748B]">
                  Payload: <span className="text-[#172033] font-medium">{flow.dataType}</span>
                  {flow.crossBorder ? ' · Cross-Border Flow' : ' · Domestic Flow'}
                </div>
                <div className="text-xs text-[#172033] leading-relaxed">
                  Control: {flow.controlMechanism}
                </div>
                {flow.supportingEvidenceIds.length > 0 && (
                  <div className="flex items-center gap-2 pt-1 text-[11px]">
                    <span className="text-[#64748B]">Evidence:</span>
                    {flow.supportingEvidenceIds.map((evId) => (
                      <button
                        key={evId}
                        type="button"
                        onClick={() =>
                          onInspectEvidence({
                            evidenceId: evId,
                            verificationStatus: 'VERIFIED',
                            relatedObligation: flow.controlMechanism,
                          })
                        }
                        className="font-mono text-[#315EFB] hover:underline"
                      >
                        {evId}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture Proof — Every Safeguard Mapped to Verified Obligations */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              Architecture Proof — Evidence-Linked Technical Safeguards ({arch.recommendations.length})
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Every technical implementation traces directly to verified statutory obligations and flags open legal counsel review points.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {arch.recommendations.map((rec) => (
            <div
              key={rec.id}
              className="p-5 rounded-lg bg-white border border-[#E4E9F1] flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-[#315EFB]">
                    {rec.id} · {rec.componentLayer}
                  </span>
                  <span className="text-[#64748B]">{rec.affectedComponent}</span>
                </div>
                <h3 className="text-sm font-semibold text-[#172033]">{rec.title}</h3>
                <div className="text-xs text-[#64748B]">
                  <span className="text-[#172033] font-medium">Requirement Addressed: </span>
                  {rec.requirementAddressed}
                </div>
                <p className="text-xs text-[#172033] leading-relaxed">
                  {rec.proposedImplementation}
                </p>
                {rec.rightsCheckFlag && (
                  <div className="p-2.5 rounded-md bg-[#D94848]/8 border border-[#D94848]/30 text-xs text-[#D94848]">
                    {rec.rightsCheckFlag}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-[#E4E9F1] space-y-2 text-xs">
                <div className="text-[#C68A20]">
                  <span className="font-semibold">Remaining Compliance Considerations: </span>
                  <span className="text-[#172033]">{rec.remainingConsiderations}</span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[#64748B]">Obligations:</span>
                    <span className="font-mono text-[#172033]">
                      {rec.supportingObligationIds.join(', ') || 'None'}
                    </span>
                    <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                    {rec.supportingEvidenceIds.map((evId) => (
                      <button
                        key={evId}
                        type="button"
                        onClick={() =>
                          onInspectEvidence({
                            evidenceId: evId,
                            verificationStatus: 'VERIFIED',
                            relatedObligation: rec.requirementAddressed,
                          })
                        }
                        className="inline-flex items-center gap-1 font-mono text-[#315EFB] hover:underline"
                      >
                        {evId}
                        <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    ))}
                  </div>
                  {rec.requiresLegalReview && (
                    <span className="text-[#C68A20] font-semibold">
                      Requires Qualified Legal Review
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
