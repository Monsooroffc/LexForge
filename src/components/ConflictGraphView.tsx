import React, { useMemo, useState } from 'react';
import { ExternalLink, Layers } from 'lucide-react';
import { ComplianceAnalysis, NavSection } from '../types/lexforge';
import { formatClassificationLabel } from '../utils/format';
import { EvidenceSelection } from './EvidenceDrawer';
import { EmptyWorkspaceState } from './ui/MotionPrimitives';

interface ConflictGraphViewProps {
  analysis: ComplianceAnalysis | null;
  onNavigate: (section: NavSection) => void;
  onInspectEvidence: (sel: EvidenceSelection) => void;
}

type NodeKind =
  | 'JURISDICTION'
  | 'STATUTE'
  | 'OBLIGATION'
  | 'CONFLICT'
  | 'COMPONENT'
  | 'WORKAROUND';

interface GraphNode {
  id: string;
  kind: NodeKind;
  label: string;
  sublabel: string;
  col: number;
  x: number;
  y: number;
  accent: string;
  detail: string;
  evidenceSelection?: EvidenceSelection;
}

interface GraphEdge {
  from: string;
  to: string;
  highlight: boolean;
  dashed?: boolean;
}

const COLUMN_HEADERS = [
  'Jurisdictions',
  'Statutory Provisions',
  'Legal Obligations',
  'Conflict Matrix',
  'App Components',
  'Workarounds',
];

export function ConflictGraphView({
  analysis,
  onNavigate,
  onInspectEvidence,
}: ConflictGraphViewProps) {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  const { nodes, edges, svgHeight } = useMemo(() => {
    if (!analysis || analysis.status !== 'COMPLETED') {
      return { nodes: [] as GraphNode[], edges: [] as GraphEdge[], svgHeight: 520 };
    }

    const colBuckets: GraphNode[][] = [[], [], [], [], [], []];
    const edgeList: GraphEdge[] = [];
    const nodeMap = new Map<string, GraphNode>();

    const addNode = (node: Omit<GraphNode, 'x' | 'y'>) => {
      if (nodeMap.has(node.id)) return nodeMap.get(node.id)!;
      const full: GraphNode = { ...node, x: 0, y: 0 };
      nodeMap.set(node.id, full);
      colBuckets[node.col].push(full);
      return full;
    };

    // Col 0: Jurisdictions
    for (const jur of analysis.jurisdictions) {
      addNode({
        id: `jur:${jur}`,
        kind: 'JURISDICTION',
        label: jur,
        sublabel: 'Selected Jurisdiction',
        col: 0,
        accent: '#315EFB',
        detail: `Jurisdiction evaluated under LexForge analysis "${analysis.featureTitle}".`,
      });
    }

    // Col 1 & 2: Statutes & Obligations
    const obs = analysis.obligations.slice(0, 10);
    for (const ob of obs) {
      const statId = `stat:${ob.jurisdiction}:${ob.sectionId}`;
      addNode({
        id: statId,
        kind: 'STATUTE',
        label: ob.sectionId,
        sublabel: ob.statute.slice(0, 26),
        col: 1,
        accent: '#4F46E5',
        detail: `${ob.statute} (${ob.sectionId}) — ${ob.citation.verbatimQuote}`,
        evidenceSelection: {
          evidenceId: ob.citation.evidenceId,
          documentId: ob.citation.documentId,
          documentName: ob.citation.documentName,
          sectionId: ob.citation.sectionId,
          verbatimQuote: ob.citation.verbatimQuote,
          verificationStatus: ob.citation.verificationStatus,
          verificationNotes: ob.citation.verificationNotes,
          relatedObligation: ob.summary,
        },
      });
      edgeList.push({ from: `jur:${ob.jurisdiction}`, to: statId, highlight: false });

      const obNodeId = `ob:${ob.id}`;
      addNode({
        id: obNodeId,
        kind: 'OBLIGATION',
        label: ob.id,
        sublabel: `${ob.type}${ob.deadline ? ` · ${ob.deadline}` : ''}`,
        col: 2,
        accent: ob.protectedRight ? '#0F9F78' : '#0284C7',
        detail: `${ob.summary}\n\nConditions: ${ob.conditions}`,
        evidenceSelection: {
          evidenceId: ob.citation.evidenceId,
          documentId: ob.citation.documentId,
          documentName: ob.citation.documentName,
          sectionId: ob.citation.sectionId,
          verbatimQuote: ob.citation.verbatimQuote,
          verificationStatus: ob.citation.verificationStatus,
          verificationNotes: ob.citation.verificationNotes,
          relatedObligation: ob.summary,
        },
      });
      edgeList.push({ from: statId, to: obNodeId, highlight: false });
    }

    // Col 3: Conflicts
    const conflicts = analysis.conflicts.slice(0, 8);
    for (const c of conflicts) {
      const cId = `cnf:${c.id}`;
      const isDirect =
        c.classification === 'DIRECT_CONFLICT' ||
        c.classification === 'CONDITIONAL_CONFLICT';
      addNode({
        id: cId,
        kind: 'CONFLICT',
        label: c.id,
        sublabel: formatClassificationLabel(c.classification),
        col: 3,
        accent: isDirect ? '#D94848' : '#0F9F78',
        detail: `${c.jurisdictionA} (${c.sectionA}) vs. ${c.jurisdictionB} (${c.sectionB})\n\n${c.incompatibilityExplanation}\n\nTrigger conditions: ${c.triggerConditions}`,
        evidenceSelection: {
          evidenceId: c.evidenceIdA,
          documentId: c.documentIdA,
          sectionId: c.sectionA,
          verbatimQuote: c.quoteA,
          verificationStatus: c.verificationStatus,
          verificationNotes: c.verificationNotes,
          relatedObligation: c.incompatibilityExplanation,
        },
      });

      for (const ob of obs) {
        if (
          (ob.jurisdiction === c.jurisdictionA && ob.sectionId === c.sectionA) ||
          (ob.jurisdiction === c.jurisdictionB && ob.sectionId === c.sectionB)
        ) {
          edgeList.push({ from: `ob:${ob.id}`, to: cId, highlight: isDirect });
        }
      }

      // Col 4: Affected Application Components
      for (const comp of c.affectedComponents.slice(0, 2)) {
        const compId = `comp:${comp}`;
        addNode({
          id: compId,
          kind: 'COMPONENT',
          label: comp.slice(0, 22),
          sublabel: 'App Component',
          col: 4,
          accent: '#C68A20',
          detail: `Application component impacted by ${c.id} (${formatClassificationLabel(c.classification)}).`,
        });
        edgeList.push({ from: cId, to: compId, highlight: isDirect });
      }
    }

    // Col 5: Proposed Technical Workarounds
    const recs = analysis.architecture?.recommendations.slice(0, 7) ?? [];
    for (const rec of recs) {
      const recId = `wk:${rec.id}`;
      addNode({
        id: recId,
        kind: 'WORKAROUND',
        label: rec.title.slice(0, 22),
        sublabel: rec.componentLayer,
        col: 5,
        accent: '#7C3AED',
        detail: `${rec.proposedImplementation}\n\nAddresses: ${rec.requirementAddressed}\n\nRemaining considerations: ${rec.remainingConsiderations}`,
        evidenceSelection: rec.supportingEvidenceIds[0]
          ? {
              evidenceId: rec.supportingEvidenceIds[0],
              verificationStatus: 'VERIFIED',
              relatedObligation: rec.requirementAddressed,
            }
          : undefined,
      });

      const compId = `comp:${rec.affectedComponent}`;
      if (!nodeMap.has(compId)) {
        addNode({
          id: compId,
          kind: 'COMPONENT',
          label: rec.affectedComponent.slice(0, 22),
          sublabel: rec.componentLayer,
          col: 4,
          accent: '#C68A20',
          detail: `System component governed by safeguard "${rec.title}".`,
        });
      }
      edgeList.push({ from: compId, to: recId, highlight: false, dashed: true });
    }

    const colXs = [84, 266, 448, 636, 824, 1012];
    const maxCount = Math.max(4, ...colBuckets.map((b) => b.length));
    const height = Math.max(540, maxCount * 76 + 90);

    colBuckets.forEach((bucket, colIdx) => {
      const spacing = (height - 90) / Math.max(1, bucket.length);
      bucket.forEach((node, idx) => {
        node.x = colXs[colIdx];
        node.y = 75 + idx * spacing + spacing / 2;
      });
    });

    return {
      nodes: Array.from(nodeMap.values()),
      edges: edgeList.filter((e) => nodeMap.has(e.from) && nodeMap.has(e.to)),
      svgHeight: height,
    };
  }, [analysis]);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) ?? nodes[0] ?? null;

  const connectedNodeIds = useMemo(() => {
    if (!selectedNode) return new Set<string>();
    const set = new Set<string>([selectedNode.id]);
    for (const e of edges) {
      if (e.from === selectedNode.id) set.add(e.to);
      if (e.to === selectedNode.id) set.add(e.from);
    }
    return set;
  }, [selectedNode, edges]);

  if (!analysis || analysis.status !== 'COMPLETED') {
    return (
      <div className="space-y-6">
        <div className="pb-5 border-b border-[#E4E9F1]">
          <h1 className="text-2xl font-bold text-[#172033]">Regulatory Conflict Graph</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Interactive evidence-chain topology from jurisdictions to technical workarounds.
          </p>
        </div>
        <EmptyWorkspaceState
          icon={<Layers className="w-5 h-5" />}
          title="No Regulatory Conflict Graph Available Yet"
          description="Run a compliance analysis to render the 6-column evidence-chain topology connecting jurisdictions, statutes, obligations, conflicts, components, and technical workarounds."
          primaryAction={{
            label: 'Start New Analysis',
            onClick: () => onNavigate('new-analysis'),
          }}
        />
      </div>
    );
  }

  const nodeById = new Map(nodes.map((n) => [n.id, n]));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E4E9F1]">
        <div>
          <h1 className="text-2xl font-bold text-[#172033]">Regulatory Conflict Graph</h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Click any node to highlight its direct dependency chain and inspect supporting statutory evidence.
          </p>
        </div>
        <div className="text-xs font-mono text-[#64748B] tabular-nums">
          {nodes.length} nodes · {edges.length} relationships
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Interactive SVG Graph Canvas (Crisp Light Institutional Surface) */}
        <div className="xl:col-span-9 rounded-lg bg-white border border-[#E4E9F1] overflow-x-auto">
          <svg
            viewBox={`0 0 1104 ${svgHeight}`}
            className="w-full min-w-[780px] h-auto select-none"
            role="img"
            aria-label="Interactive cross-jurisdictional regulatory conflict graph"
          >
            {/* Column Headers */}
            {COLUMN_HEADERS.map((title, idx) => {
              const colXs = [84, 266, 448, 636, 824, 1012];
              return (
                <text
                  key={title}
                  x={colXs[idx]}
                  y={34}
                  textAnchor="middle"
                  fill="#64748B"
                  fontSize="11"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                >
                  {title}
                </text>
              );
            })}

            {/* Edges */}
            {edges.map((edge, idx) => {
              const a = nodeById.get(edge.from);
              const b = nodeById.get(edge.to);
              if (!a || !b) return null;
              const isRelated =
                selectedNode &&
                (edge.from === selectedNode.id || edge.to === selectedNode.id);
              const midX = (a.x + b.x) / 2;
              const d = `M ${a.x + 70} ${a.y} C ${midX} ${a.y}, ${midX} ${b.y}, ${b.x - 70} ${b.y}`;
              return (
                <path
                  key={`${edge.from}-${edge.to}-${idx}`}
                  d={d}
                  fill="none"
                  stroke={
                    isRelated
                      ? '#315EFB'
                      : edge.highlight
                      ? 'rgba(217, 72, 72, 0.45)'
                      : '#CBD5E1'
                  }
                  strokeWidth={isRelated ? 2.2 : 1.25}
                  strokeDasharray={edge.dashed ? '4 4' : undefined}
                />
              );
            })}

            {/* Nodes */}
            {nodes.map((node) => {
              const isSelected = selectedNode?.id === node.id;
              const isConnected = connectedNodeIds.has(node.id);
              const opacity = !selectedNode || isConnected ? 1 : 0.35;
              return (
                <g
                  key={node.id}
                  transform={`translate(${node.x - 70}, ${node.y - 23})`}
                  onClick={() => setSelectedNodeId(node.id)}
                  className="cursor-pointer"
                  opacity={opacity}
                  role="button"
                  tabIndex={0}
                  aria-label={`${node.kind}: ${node.label}`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedNodeId(node.id);
                    }
                  }}
                >
                  <rect
                    width="140"
                    height="46"
                    rx="7"
                    fill={isSelected ? '#EEF2FF' : '#FFFFFF'}
                    stroke={isSelected ? '#315EFB' : node.accent}
                    strokeWidth={isSelected ? 2 : 1.25}
                    strokeOpacity={isSelected ? 1 : 0.75}
                  />
                  <text
                    x="9"
                    y="19"
                    fill="#172033"
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {node.label.length > 17 ? `${node.label.slice(0, 16)}…` : node.label}
                  </text>
                  <text
                    x="9"
                    y="35"
                    fill="#64748B"
                    fontSize="9"
                    fontFamily="DM Sans, sans-serif"
                  >
                    {node.sublabel.length > 21
                      ? `${node.sublabel.slice(0, 20)}…`
                      : node.sublabel}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Node Inspector Panel */}
        <div className="xl:col-span-3 p-5 rounded-lg bg-white border border-[#E4E9F1] flex flex-col justify-between gap-4">
          {selectedNode ? (
            <div className="space-y-4">
              <div>
                <div className="text-[11px] font-mono font-semibold text-[#315EFB]">
                  {selectedNode.kind}
                </div>
                <h2 className="mt-1 text-base font-semibold text-[#172033]">
                  {selectedNode.label}
                </h2>
                <div className="text-xs text-[#64748B] mt-0.5">
                  {selectedNode.sublabel}
                </div>
              </div>
              <p className="text-xs text-[#172033] whitespace-pre-wrap leading-relaxed">
                {selectedNode.detail}
              </p>
              {selectedNode.evidenceSelection && (
                <button
                  type="button"
                  onClick={() => onInspectEvidence(selectedNode.evidenceSelection!)}
                  className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md bg-[#315EFB] hover:bg-[#254EDB] text-xs font-medium text-white transition-colors"
                >
                  Inspect Supporting Statute
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ) : null}

          <div className="pt-4 border-t border-[#E4E9F1] text-[11px] text-[#64748B]">
            Graph nodes trace directly to Agent 01–04 structured records. Dashed links indicate proposed technical workarounds requiring legal counsel validation.
          </div>
        </div>
      </div>
    </div>
  );
}
