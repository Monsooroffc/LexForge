import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Table2,
} from 'lucide-react';
import {
  ComplianceAnalysis,
  ConflictClassification,
  NavSection,
} from '../types/lexforge';
import {
  classificationTextClass,
  evidenceStatusLabel,
  evidenceStatusTextClass,
  formatClassificationLabel,
  severityRank,
  severityTextClass,
} from '../utils/format';
import { EvidenceSelection } from './EvidenceDrawer';
import { EmptyWorkspaceState } from './ui/MotionPrimitives';

interface ConflictMatrixViewProps {
  analysis: ComplianceAnalysis | null;
  onNavigate: (section: NavSection) => void;
  onInspectEvidence: (sel: EvidenceSelection) => void;
}

const ALL_CLASSIFICATIONS: Array<{ value: ConflictClassification | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All Classifications' },
  { value: 'DIRECT_CONFLICT', label: 'Direct Conflict' },
  { value: 'CONDITIONAL_CONFLICT', label: 'Conditional Conflict' },
  { value: 'APPARENT_CONFLICT', label: 'Apparent Conflict' },
  { value: 'COMPATIBLE_OBLIGATIONS', label: 'Compatible Obligations' },
  { value: 'INSUFFICIENT_EVIDENCE', label: 'Insufficient Evidence' },
];

export function ConflictMatrixView({
  analysis,
  onNavigate,
  onInspectEvidence,
}: ConflictMatrixViewProps) {
  const [jurisdictionFilter, setJurisdictionFilter] = useState<string>('ALL');
  const [classificationFilter, setClassificationFilter] = useState<
    ConflictClassification | 'ALL'
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortDesc, setSortDesc] = useState(true);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const conflicts = analysis?.conflicts ?? [];

  const jurisdictions = useMemo(() => {
    const set = new Set<string>();
    for (const c of conflicts) {
      set.add(c.jurisdictionA);
      set.add(c.jurisdictionB);
    }
    return Array.from(set);
  }, [conflicts]);

  const filteredConflicts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conflicts
      .filter((c) => {
        if (
          jurisdictionFilter !== 'ALL' &&
          c.jurisdictionA !== jurisdictionFilter &&
          c.jurisdictionB !== jurisdictionFilter
        ) {
          return false;
        }
        if (
          classificationFilter !== 'ALL' &&
          c.classification !== classificationFilter
        ) {
          return false;
        }
        if (q) {
          const hay = [
            c.id,
            c.jurisdictionA,
            c.statuteA,
            c.sectionA,
            c.quoteA,
            c.jurisdictionB,
            c.statuteB,
            c.sectionB,
            c.quoteB,
            c.incompatibilityExplanation,
            c.recommendedWorkaround,
          ]
            .join(' ')
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        sortDesc
          ? severityRank(b.severity) - severityRank(a.severity)
          : severityRank(a.severity) - severityRank(b.severity)
      );
  }, [conflicts, jurisdictionFilter, classificationFilter, searchQuery, sortDesc]);

  if (!analysis || analysis.status !== 'COMPLETED') {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E4E9F1]">
          <h1 className="text-2xl font-bold text-[#172033]">Formal Regulatory Conflict Matrix</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            18-column evidence-backed matrix distinguishing direct conflicts, conditional conflicts, apparent conflicts, and compatible obligations.
          </p>
        </div>
        <EmptyWorkspaceState
          icon={<Table2 className="w-5 h-5" />}
          title="No Completed Compliance Analysis Selected"
          description="Run a multi-agent analysis on at least two jurisdictions to populate the formal 18-column conflict matrix."
          primaryAction={{
            label: 'Configure New Analysis',
            onClick: () => onNavigate('new-analysis'),
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <h1 className="text-2xl font-bold text-[#172033]">
            Formal Regulatory Conflict Matrix
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            {analysis.featureTitle} ·{' '}
            <span className="font-mono tabular-nums text-[#172033]">
              {filteredConflicts.length} of {conflicts.length} pairs shown
            </span>
          </p>
        </div>
        <div className="text-xs text-[#64748B]">
          Click any verbatim quotation to open the exact source statute in the Evidence Inspector.
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="p-4 rounded-lg bg-white border border-[#E4E9F1] flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by statute section, ID, obligation, or quote..."
            aria-label="Search conflict matrix by statute section"
            className="w-full pl-9 pr-3 py-2 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs text-[#172033] placeholder:text-[#94A3B8]"
          />
        </div>

        <select
          aria-label="Filter by jurisdiction"
          value={jurisdictionFilter}
          onChange={(e) => setJurisdictionFilter(e.target.value)}
          className="px-3 py-2 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs text-[#172033]"
        >
          <option value="ALL">All Jurisdictions</option>
          {jurisdictions.map((j) => (
            <option key={j} value={j}>
              {j}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by conflict classification"
          value={classificationFilter}
          onChange={(e) =>
            setClassificationFilter(e.target.value as ConflictClassification | 'ALL')
          }
          className="px-3 py-2 rounded-md bg-[#F5F7FA] border border-[#E4E9F1] text-xs text-[#172033]"
        >
          {ALL_CLASSIFICATIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => setSortDesc((prev) => !prev)}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#F5F7FA] hover:bg-[#E4E9F1]/60 border border-[#E4E9F1] text-xs font-medium text-[#172033] whitespace-nowrap"
        >
          <ArrowUpDown className="w-3.5 h-3.5 text-[#315EFB]" />
          Severity: {sortDesc ? 'Highest First' : 'Lowest First'}
        </button>
      </div>

      {/* Full 18-Column Scrollable Matrix Table */}
      <div className="rounded-lg bg-white border border-[#E4E9F1] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse min-w-[1920px]">
            <thead>
              <tr className="border-b border-[#E4E9F1] bg-[#F5F7FA] text-[#64748B]">
                <th className="py-3 px-3 font-medium w-8" aria-label="Expand row" />
                <th className="py-3 px-3 font-medium">1. Conflict ID</th>
                <th className="py-3 px-3 font-medium">2. Classification</th>
                <th className="py-3 px-3 font-medium">3. Jurisdiction A</th>
                <th className="py-3 px-3 font-medium">4. Statute A</th>
                <th className="py-3 px-3 font-medium">5. Exact Section A</th>
                <th className="py-3 px-3 font-medium">6. Verbatim Quotation A</th>
                <th className="py-3 px-3 font-medium">7. Obligation A</th>
                <th className="py-3 px-3 font-medium">8. Jurisdiction B</th>
                <th className="py-3 px-3 font-medium">9. Statute B</th>
                <th className="py-3 px-3 font-medium">10. Exact Section B</th>
                <th className="py-3 px-3 font-medium">11. Verbatim Quotation B</th>
                <th className="py-3 px-3 font-medium">12. Obligation B</th>
                <th className="py-3 px-3 font-medium">13. Incompatibility Explanation</th>
                <th className="py-3 px-3 font-medium">14. Trigger Conditions</th>
                <th className="py-3 px-3 font-medium">15. Severity</th>
                <th className="py-3 px-3 font-medium">16. Recommended Workaround</th>
                <th className="py-3 px-3 font-medium">17. Remaining Uncertainty</th>
                <th className="py-3 px-3 font-medium">18. Verification Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E4E9F1]">
              {filteredConflicts.map((c) => {
                const isExpanded = expandedId === c.id;
                return (
                  <React.Fragment key={c.id}>
                    <tr className="hover:bg-[#F5F7FA]/75 transition-colors align-top">
                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => setExpandedId(isExpanded ? null : c.id)}
                          aria-label={isExpanded ? `Collapse ${c.id}` : `Expand ${c.id}`}
                          className="p-1 rounded text-[#64748B] hover:text-[#172033]"
                        >
                          {isExpanded ? (
                            <ChevronDown className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronRight className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 font-mono font-semibold text-[#315EFB] whitespace-nowrap">
                        {c.id}
                      </td>
                      <td
                        className={`py-3.5 px-3 whitespace-nowrap ${classificationTextClass(
                          c.classification
                        )}`}
                      >
                        {formatClassificationLabel(c.classification)}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#172033] whitespace-nowrap">
                        {c.jurisdictionA}
                      </td>
                      <td className="py-3.5 px-3 text-[#64748B] max-w-[160px]">
                        {c.statuteA}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[#172033] whitespace-nowrap">
                        {c.sectionA}
                      </td>
                      <td className="py-3.5 px-3 max-w-[220px]">
                        <button
                          type="button"
                          onClick={() =>
                            onInspectEvidence({
                              evidenceId: c.evidenceIdA,
                              documentId: c.documentIdA,
                              sectionId: c.sectionA,
                              verbatimQuote: c.quoteA,
                              verificationStatus: c.verificationStatus,
                              verificationNotes: c.verificationNotes,
                              relatedObligation: c.obligationA,
                            })
                          }
                          className="text-left text-[#172033] hover:text-[#315EFB] group"
                        >
                          <span className="line-clamp-3 italic">&ldquo;{c.quoteA}&rdquo;</span>
                          <span className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[#315EFB] group-hover:underline">
                            {c.evidenceIdA}
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-[#172033] max-w-[200px]">
                        {c.obligationA}
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[#172033] whitespace-nowrap">
                        {c.jurisdictionB}
                      </td>
                      <td className="py-3.5 px-3 text-[#64748B] max-w-[160px]">
                        {c.statuteB}
                      </td>
                      <td className="py-3.5 px-3 font-mono text-[#172033] whitespace-nowrap">
                        {c.sectionB}
                      </td>
                      <td className="py-3.5 px-3 max-w-[220px]">
                        <button
                          type="button"
                          onClick={() =>
                            onInspectEvidence({
                              evidenceId: c.evidenceIdB,
                              documentId: c.documentIdB,
                              sectionId: c.sectionB,
                              verbatimQuote: c.quoteB,
                              verificationStatus: c.verificationStatus,
                              verificationNotes: c.verificationNotes,
                              relatedObligation: c.obligationB,
                            })
                          }
                          className="text-left text-[#172033] hover:text-[#315EFB] group"
                        >
                          <span className="line-clamp-3 italic">&ldquo;{c.quoteB}&rdquo;</span>
                          <span className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-[#315EFB] group-hover:underline">
                            {c.evidenceIdB}
                            <ExternalLink className="w-3 h-3" />
                          </span>
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-[#172033] max-w-[200px]">
                        {c.obligationB}
                      </td>
                      <td className="py-3.5 px-3 text-[#172033] max-w-[240px] leading-relaxed">
                        {c.incompatibilityExplanation}
                      </td>
                      <td className="py-3.5 px-3 text-[#64748B] max-w-[200px]">
                        {c.triggerConditions}
                      </td>
                      <td className={`py-3.5 px-3 whitespace-nowrap ${severityTextClass(c.severity)}`}>
                        {c.severity}
                      </td>
                      <td className="py-3.5 px-3 text-[#172033] max-w-[240px] leading-relaxed">
                        {c.recommendedWorkaround}
                      </td>
                      <td className="py-3.5 px-3 text-[#C68A20] max-w-[200px]">
                        {c.remainingUncertainty}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className={evidenceStatusTextClass(c.verificationStatus)}>
                          {evidenceStatusLabel(c.verificationStatus)}
                        </div>
                        {c.requiresLegalReview && (
                          <div className="mt-1 text-[11px] font-medium text-[#C68A20]">
                            Counsel Review Required
                          </div>
                        )}
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[#F5F7FA]">
                        <td colSpan={19} className="p-5">
                          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-6xl">
                            <div className="space-y-2">
                              <div className="text-xs font-semibold text-[#315EFB]">
                                Side A: {c.jurisdictionA} — {c.statuteA} ({c.sectionA})
                              </div>
                              <p className="text-xs text-[#172033] leading-relaxed">
                                {c.obligationA}
                              </p>
                              <blockquote className="p-3 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] italic">
                                &ldquo;{c.quoteA}&rdquo;
                              </blockquote>
                            </div>
                            <div className="space-y-2">
                              <div className="text-xs font-semibold text-[#7C3AED]">
                                Side B: {c.jurisdictionB} — {c.statuteB} ({c.sectionB})
                              </div>
                              <p className="text-xs text-[#172033] leading-relaxed">
                                {c.obligationB}
                              </p>
                              <blockquote className="p-3 rounded-md bg-white border border-[#E4E9F1] text-xs text-[#172033] italic">
                                &ldquo;{c.quoteB}&rdquo;
                              </blockquote>
                            </div>
                            <div className="space-y-2">
                              <div className="text-xs font-semibold text-[#172033]">
                                Engineering Workaround & Verification Audit
                              </div>
                              <p className="text-xs text-[#172033] leading-relaxed">
                                {c.recommendedWorkaround}
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                Affected components: {c.affectedComponents.join(', ') || 'General platform'}
                              </p>
                              <p className="text-[11px] text-[#64748B]">
                                Verification note: {c.verificationNotes}
                              </p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {filteredConflicts.length === 0 && (
                <tr>
                  <td colSpan={19} className="py-8 text-center text-xs text-[#64748B]">
                    No conflict records match the active filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
