import test from "node:test";
import assert from "node:assert/strict";
import {
  buildBiomedicalImagePrompt,
  buildImageWorkflowPrompt,
  draftImagePrompt,
  scoreImagePrompt,
} from "../src/lib/aiImagePrompts.js";

test("biomedical image prompt adds style and scientific guardrails", () => {
  const prompt = buildBiomedicalImagePrompt({
    prompt: "EGFR receptor dimers activating MAPK in lung cancer cells",
    stylePreset: "mechanism-panel",
    context: "selected layer: EGFR membrane pathway",
  });

  assert.match(prompt, /Create a biomedical research illustration asset/);
  assert.match(prompt, /mechanistic pathway panel/i);
  assert.match(prompt, /Current figure context: selected layer/);
  assert.match(prompt, /Do not invent unsupported claims/);
});

test("draft image prompt turns rough biology into a workflow-ready request", () => {
  const prompt = draftImagePrompt({
    prompt: "macrophage NF-kB activation",
    stylePreset: "graphical-abstract",
    figureBrief: "RELA CRISPR perturbation workflow",
    selectedLayer: "Outcome callout",
    canvasSummary: "cytokine signaling figure",
  });

  assert.match(prompt, /Create one reusable biomedical illustration asset/);
  assert.match(prompt, /selected layer: Outcome callout/);
  assert.match(prompt, /avoid tiny embedded labels/i);
  assert.ok(scoreImagePrompt(prompt).score >= 80);
});

test("workflow prompt formats Image API parameters without credentials", () => {
  const workflow = buildImageWorkflowPrompt({
    prompt: "retinal complement deposition inset",
    stylePreset: "microscopy-inspired",
    size: "1536x1024",
    quality: "low",
    outputFormat: "webp",
  });
  const payload = JSON.parse(workflow);

  assert.equal(payload.endpoint, "POST /v1/images/generations");
  assert.equal(payload.model, "gpt-image-2");
  assert.equal(payload.size, "1536x1024");
  assert.equal(payload.quality, "low");
  assert.equal(payload.output_format, "webp");
  assert.equal(Object.hasOwn(payload, "apiKey"), false);
});
