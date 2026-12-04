import express from 'express';
import multer from 'multer';
import { z } from 'zod';
import {
  detectFileType,
  parseLegalDocument,
} from './engine/documentParser';
import { verifyCitationAgainstCorpus } from './engine/verifier';
import {
  executeAmendmentSimulation,
  getRunState,
  startMultiAgentAnalysis,
} from './engine/agents/orchestrator';
import { buildStandaloneSimulatorBaseline } from './engine/amendmentEngine';
import {
  deleteAnalysis,
  deleteDocument,
  getAnalysisById,
  getStorageMode,
  getStorageNotice,
  listAnalyses,
  listDocuments,
  mergeRestoredWorkspace,
  saveAnalysis,
  saveDocument,
} from './storage/store';
import {
  ILLUSTRATIVE_DEMO_AMENDMENT,
  ILLUSTRATIVE_DEMO_CORPUS,
  ILLUSTRATIVE_DEMO_FEATURE,
} from './data/demonstrationCorpus';
import {
  isGeminiConfigured,
  LEXFORGE_MODEL_CONFIG,
} from './config/modelConfig';
import { ComplianceAnalysis, LEGAL_DISCLAIMER } from '../src/types/lexforge';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 10,
  },
});

const TextIngestSchema = z.object({
  fileName: z.string().min(2).max(180),
  jurisdiction: z.string().min(2).max(100),
  statuteTitle: z.string().max(200).optional(),
  rawText: z.string().min(40, 'Legal text must be at least 40 characters long.').max(600000),
});

const RunAnalysisSchema = z.object({
  featureTitle: z.string().min(3, 'Feature title is required.').max(200),
  featureDescription: z.string().min(20, 'Please provide at least 20 characters describing the proposed product feature.').max(8000),
  jurisdictions: z.array(z.string().min(2)).min(2, 'Select at least two jurisdictions represented in the corpus.'),
  documentIds: z.array(z.string().min(2)).optional(),
});

const SimulateAmendmentSchema = z.object({
  simulatedJurisdiction: z.string().min(2, 'Simulated jurisdiction is required.').max(100),
  hypotheticalSectionLabel: z.string().max(180).optional().default('Hypothetical Draft Clause'),
  effectiveDate: z.string().max(60).optional().default('Unspecified'),
  clauseText: z.string().min(20, 'Hypothetical clause text must be at least 20 characters.').max(10000),
});

const VerifyCitationSchema = z.object({
  documentId: z.string().optional(),
  evidenceId: z.string().optional(),
  sectionId: z.string().min(1, 'Section identifier is required.'),
  verbatimQuote: z.string().min(1, 'Quotation text is required.'),
});

const WorkspaceRestoreSchema = z.object({
  documents: z
    .array(
      z
        .object({
          id: z.string().min(1).max(200),
          name: z.string().min(1).max(260),
          jurisdiction: z.string().min(1).max(120),
          chunks: z.array(z.record(z.string(), z.unknown())),
        })
        .passthrough()
    )
    .max(100)
    .optional()
    .default([]),
  analyses: z
    .array(
      z
        .object({
          id: z.string().min(1).max(200),
          featureTitle: z.string().min(1).max(260),
        })
        .passthrough()
    )
    .max(100)
    .optional()
    .default([]),
});

function buildMarkdownReport(analysis: ComplianceAnalysis): string {
  const lines: string[] = [];
  lines.push(`# LexForge Compliance Specification & Conflict Report`);
  lines.push('');
  lines.push(`> **Legal Disclaimer:** ${LEGAL_DISCLAIMER}`);
  lines.push('');
  lines.push(`- **Feature:** ${analysis.featureTitle}`);
  lines.push(`- **Analysis ID:** ${analysis.id} (v${analysis.version})`);
  lines.push(`- **Jurisdictions:** ${analysis.jurisdictions.join(', ')}`);
  lines.push(`- **Generated:** ${analysis.createdAt}`);
  lines.push(
    `- **Verification Integrity:** ${analysis.verificationSummary.verifiedCount} Verified / ${analysis.verificationSummary.unverifiedCount} Unverified / ${analysis.verificationSummary.conflictingEvidenceCount} Conflicting Evidence / ${analysis.verificationSummary.simulatedCount} Simulated`
  );
  lines.push('');
  lines.push(`## Proposed Product Feature`);
  lines.push(analysis.featureDescription);
  lines.push('');

  lines.push(`## Verified Statutory Obligations (${analysis.obligations.length})`);
  for (const ob of analysis.obligations) {
    lines.push(
      `- **${ob.id} [${ob.jurisdiction} — ${ob.statute} ${ob.sectionId}]** (${ob.type} · ${ob.citation.verificationStatus}): ${ob.summary}`
    );
    lines.push(`  - Evidence ID: \`${ob.citation.evidenceId}\` (${ob.citation.documentName}${ob.citation.pageNumber ? `, p. ${ob.citation.pageNumber}` : ''})`);
    lines.push(`  - Verbatim Quote: "${ob.citation.verbatimQuote}"`);
    if (ob.deadline) lines.push(`  - Statutory Deadline: ${ob.deadline}`);
  }
  lines.push('');

  lines.push(`## Formal Regulatory Conflict Matrix (${analysis.conflicts.length})`);
  for (const c of analysis.conflicts) {
    lines.push(`### ${c.id}: ${c.classification} (${c.severity} · ${c.verificationStatus})`);
    lines.push(`- **Side A (${c.jurisdictionA} — ${c.statuteA} ${c.sectionA}, \`${c.evidenceIdA}\`):** ${c.obligationA}`);
    lines.push(`  - Quote A: "${c.quoteA}"`);
    lines.push(`- **Side B (${c.jurisdictionB} — ${c.statuteB} ${c.sectionB}, \`${c.evidenceIdB}\`):** ${c.obligationB}`);
    lines.push(`  - Quote B: "${c.quoteB}"`);
    lines.push(`- **Incompatibility:** ${c.incompatibilityExplanation}`);
    lines.push(`- **Trigger Conditions:** ${c.triggerConditions}`);
    lines.push(`- **Recommended Technical Workaround:** ${c.recommendedWorkaround}`);
    lines.push(`- **Remaining Uncertainty:** ${c.remainingUncertainty}`);
    lines.push('');
  }

  if (analysis.architecture) {
    lines.push(`## Compliant Technical Architecture & Rights Protection`);
    lines.push(analysis.architecture.overview);
    lines.push('');
    lines.push(`### Mandatory Rights Protection Status: ${analysis.architecture.rightsProtection.overallStatus}`);
    lines.push(`- Erasure Right: ${analysis.architecture.rightsProtection.erasureRightStatus}`);
    lines.push(`- Breach Notification: ${analysis.architecture.rightsProtection.breachNotificationStatus}`);
    for (const r of analysis.architecture.recommendations) {
      lines.push(`- **${r.id} — ${r.title}** (${r.componentLayer} · ${r.affectedComponent})`);
      lines.push(`  - Requirement Addressed: ${r.requirementAddressed}`);
      lines.push(`  - Implementation: ${r.proposedImplementation}`);
      lines.push(`  - Supporting Evidence: ${r.supportingEvidenceIds.join(', ') || 'None'}`);
      lines.push(`  - Remaining Considerations: ${r.remainingConsiderations}`);
    }
    lines.push('');
  }

  if (analysis.policySpec) {
    const p = analysis.policySpec;
    lines.push(`## Policy Specification`);
    const renderList = (title: string, items: string[]) => {
      lines.push(`### ${title}`);
      items.forEach((i) => lines.push(`- ${i}`));
      lines.push('');
    };
    renderList('Required Technical Controls', p.requiredTechnicalControls);
    renderList('Data Storage Requirements', p.dataStorageRequirements);
    renderList('Data Access Conditions', p.dataAccessConditions);
    renderList('Retention Requirements', p.retentionRequirements);
    renderList('Deletion Requirements', p.deletionRequirements);
    renderList('Notification Requirements', p.notificationRequirements);
    renderList('Outstanding Uncertainties', p.outstandingUncertainties);
    renderList('Human Legal Review Requirements', p.humanReviewRequirements);
  }

  if (analysis.amendments.length > 0) {
    lines.push(`## Simulated Regulatory Amendments (SIMULATED — NOT VERIFIED LAW)`);
    for (const sim of analysis.amendments) {
      lines.push(`### v${sim.versionNumber} — ${sim.simulatedJurisdiction}: ${sim.hypotheticalSectionLabel} [${sim.label}]`);
      lines.push(`- Effective Date (Simulated): ${sim.effectiveDate}`);
      lines.push(`- Clause: "${sim.clauseText}"`);
      lines.push(`- Impact Summary: ${sim.summary}`);
      lines.push(`- Protected Rights Reassessment: ${sim.protectedRightsReassessment}`);
      lines.push('');
    }
  }

  return lines.join('\n');
}

/**
 * Reusable Express application mounting all LexForge REST API endpoints.
 * Used both by the standalone Node/Vite server (`server.ts`) and Vercel
 * Serverless Functions (`api/index.ts`).
 */
export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      model: LEXFORGE_MODEL_CONFIG.modelId,
      fallbackModel: LEXFORGE_MODEL_CONFIG.fallbackModelId,
      geminiConfigured: isGeminiConfigured(),
      storageMode: getStorageMode(),
    });
  });

  app.get('/api/state', (_req, res) => {
    res.json({
      documents: listDocuments(),
      analyses: listAnalyses(),
      storageMode: getStorageMode(),
      storageNotice: getStorageNotice(),
      modelName: LEXFORGE_MODEL_CONFIG.modelId,
      fallbackModelName: LEXFORGE_MODEL_CONFIG.fallbackModelId,
      geminiConfigured: isGeminiConfigured(),
      demoPresets: {
        feature: ILLUSTRATIVE_DEMO_FEATURE,
        amendment: ILLUSTRATIVE_DEMO_AMENDMENT,
      },
    });
  });

  app.post('/api/workspace/restore', (req, res) => {
    const parsed = WorkspaceRestoreSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Invalid workspace backup snapshot format.',
      });
      return;
    }
    const result = mergeRestoredWorkspace({
      documents: parsed.data.documents as unknown as Parameters<
        typeof mergeRestoredWorkspace
      >[0]['documents'],
      analyses: parsed.data.analyses as unknown as Parameters<
        typeof mergeRestoredWorkspace
      >[0]['analyses'],
    });
    res.json({
      ok: true,
      ...result,
      documents: listDocuments(),
      analyses: listAnalyses(),
    });
  });

  // Upload one or more official legal corpus files (PDF, DOCX, TXT)
  app.post('/api/corpus/upload', (req, res) => {
    upload.array('files', 10)(req, res, async (multerErr) => {
      if (multerErr) {
        res.status(400).json({
          error:
            multerErr instanceof Error
              ? `File upload rejected: ${multerErr.message}`
              : 'File upload failed validation.',
        });
        return;
      }

      const files = (req.files as Express.Multer.File[]) ?? [];
      if (files.length === 0) {
        res.status(400).json({ error: 'Please attach at least one PDF, DOCX, or TXT legal document.' });
        return;
      }

      const jurisdiction = String(req.body.jurisdiction ?? '').trim();
      const statuteTitle = String(req.body.statuteTitle ?? '').trim();
      if (!jurisdiction || jurisdiction.length < 2) {
        res.status(400).json({
          error: 'Jurisdiction is required when uploading a legal document (e.g., European Union, India, United States).',
        });
        return;
      }

      const ingested = [];
      const errors: string[] = [];

      for (const file of files) {
        const fileType = detectFileType(file.originalname, file.mimetype);
        if (!fileType) {
          errors.push(
            `"${file.originalname}": unsupported file type. Only PDF, DOCX, and TXT are accepted.`
          );
          continue;
        }
        try {
          const doc = await parseLegalDocument({
            fileName: file.originalname,
            fileType,
            jurisdiction,
            statuteTitle: files.length === 1 ? statuteTitle : undefined,
            buffer: file.buffer,
            isDemoSample: false,
          });
          saveDocument(doc);
          ingested.push(doc);
        } catch (err) {
          errors.push(err instanceof Error ? err.message : String(err));
        }
      }

      if (ingested.length === 0) {
        res.status(422).json({
          error: errors.join(' | ') || 'Could not extract text from uploaded file(s).',
        });
        return;
      }

      res.status(201).json({
        documents: ingested,
        warnings: errors,
      });
    });
  });

  // Ingest pasted raw statutory text
  app.post('/api/corpus/text', async (req, res) => {
    const parsed = TextIngestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map((i) => i.message).join(' '),
      });
      return;
    }

    try {
      const safeName = parsed.data.fileName.endsWith('.txt')
        ? parsed.data.fileName
        : `${parsed.data.fileName}.txt`;
      const doc = await parseLegalDocument({
        fileName: safeName,
        fileType: 'TXT',
        jurisdiction: parsed.data.jurisdiction,
        statuteTitle: parsed.data.statuteTitle,
        rawText: parsed.data.rawText,
        isDemoSample: false,
      });
      saveDocument(doc);
      res.status(201).json({ document: doc });
    } catch (err) {
      res.status(422).json({
        error: err instanceof Error ? err.message : 'Failed to parse pasted statutory text.',
      });
    }
  });

  // Load clearly labeled illustrative demonstration excerpts
  app.post('/api/corpus/load-sample', async (_req, res) => {
    try {
      const existingNames = new Set(listDocuments().map((d) => d.name));
      const added = [];
      for (const sample of ILLUSTRATIVE_DEMO_CORPUS) {
        if (!existingNames.has(sample.fileName)) {
          const doc = await parseLegalDocument(sample);
          saveDocument(doc);
          added.push(doc);
        }
      }
      res.status(201).json({
        addedCount: added.length,
        documents: listDocuments(),
        demoFeature: ILLUSTRATIVE_DEMO_FEATURE,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Failed to load illustrative sample corpus.',
      });
    }
  });

  app.delete('/api/corpus/:id', (req, res) => {
    const removed = deleteDocument(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Corpus document not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Live deterministic citation verifier endpoint
  app.post('/api/verify-citation', (req, res) => {
    const parsed = VerifyCitationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map((i) => i.message).join(' '),
      });
      return;
    }
    const result = verifyCitationAgainstCorpus(parsed.data, listDocuments());
    res.json(result);
  });

  // Launch 5-agent multi-agent analysis pipeline
  app.post('/api/analyses/run', (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in your environment variables to run multi-agent analysis.',
      });
      return;
    }

    const parsed = RunAnalysisSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map((i) => i.message).join(' '),
      });
      return;
    }

    const allDocs = listDocuments();
    if (allDocs.length === 0) {
      res.status(400).json({
        error: 'Upload at least one official legal corpus document before starting a compliance analysis.',
      });
      return;
    }

    const targetDocs =
      parsed.data.documentIds && parsed.data.documentIds.length > 0
        ? allDocs.filter((d) => parsed.data.documentIds!.includes(d.id))
        : allDocs.filter((d) =>
            parsed.data.jurisdictions.some(
              (j) => j.toLowerCase() === d.jurisdiction.toLowerCase()
            )
          );

    if (targetDocs.length === 0) {
      res.status(400).json({
        error: 'None of the selected jurisdictions match uploaded corpus documents.',
      });
      return;
    }

    const representedJurisdictions = new Set(
      targetDocs.map((d) => d.jurisdiction.toLowerCase())
    );
    const missingJurs = parsed.data.jurisdictions.filter(
      (j) => !representedJurisdictions.has(j.toLowerCase())
    );
    if (missingJurs.length > 0) {
      res.status(400).json({
        error: `No uploaded corpus documents found for jurisdiction(s): ${missingJurs.join(', ')}. Upload documents for each selected jurisdiction first.`,
      });
      return;
    }

    const { runId, analysisId } = startMultiAgentAnalysis({
      featureTitle: parsed.data.featureTitle,
      featureDescription: parsed.data.featureDescription,
      jurisdictions: parsed.data.jurisdictions,
      documents: targetDocs,
    });

    res.status(202).json({ runId, analysisId });
  });

  app.get('/api/runs/:runId', (req, res) => {
    const run = getRunState(req.params.runId);
    if (!run) {
      res.status(404).json({ error: 'Run not found.' });
      return;
    }
    const analysis = getAnalysisById(run.analysisId) ?? null;
    res.json({ run, analysis });
  });

  app.get('/api/analyses/:id', (req, res) => {
    const analysis = getAnalysisById(req.params.id);
    if (!analysis) {
      res.status(404).json({ error: 'Analysis not found.' });
      return;
    }
    res.json({ analysis });
  });

  app.delete('/api/analyses/:id', (req, res) => {
    const removed = deleteAnalysis(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Analysis not found.' });
      return;
    }
    res.json({ ok: true });
  });

  // Independent test fixture builder for Amendment Simulator (Agent 05)
  app.post('/api/simulator/load-test-baseline', async (_req, res) => {
    try {
      let docs = listDocuments();
      if (docs.length < 2) {
        const existingNames = new Set(docs.map((d) => d.name));
        for (const sample of ILLUSTRATIVE_DEMO_CORPUS) {
          if (!existingNames.has(sample.fileName)) {
            const parsedDoc = await parseLegalDocument(sample);
            saveDocument(parsedDoc);
          }
        }
        docs = listDocuments();
      }
      const baseline = buildStandaloneSimulatorBaseline(
        docs,
        ILLUSTRATIVE_DEMO_FEATURE.title,
        ILLUSTRATIVE_DEMO_FEATURE.description
      );
      saveAnalysis(baseline);
      res.status(201).json({
        analysis: baseline,
        documents: listDocuments(),
      });
    } catch (err) {
      res.status(422).json({
        error:
          err instanceof Error
            ? err.message
            : 'Failed to prepare pre-verified simulator baseline.',
      });
    }
  });

  // Agent 05 — Simulate hypothetical regulatory amendment
  app.post('/api/analyses/:id/simulate', async (req, res) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY is not configured on the server. Add GEMINI_API_KEY in your environment variables to run amendment simulation.',
      });
      return;
    }

    const parsed = SimulateAmendmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues.map((i) => i.message).join(' '),
      });
      return;
    }

    try {
      const result = await executeAmendmentSimulation(req.params.id, parsed.data);
      res.status(201).json(result);
    } catch (err) {
      res.status(422).json({
        error: err instanceof Error ? err.message : 'Amendment simulation failed.',
      });
    }
  });

  // Export Markdown or JSON policy & conflict report
  app.get('/api/analyses/:id/export', (req, res) => {
    const analysis = getAnalysisById(req.params.id);
    if (!analysis) {
      res.status(404).json({ error: 'Analysis not found.' });
      return;
    }
    const format = String(req.query.format ?? 'markdown').toLowerCase();
    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="lexforge-${analysis.id}-v${analysis.version}.json"`
      );
      res.send(JSON.stringify({ disclaimer: LEGAL_DISCLAIMER, analysis }, null, 2));
      return;
    }

    const md = buildMarkdownReport(analysis);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="lexforge-${analysis.id}-v${analysis.version}.md"`
    );
    res.send(md);
  });

  return app;
}
