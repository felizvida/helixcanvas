import test from "node:test";
import assert from "node:assert/strict";

import {
  applyVisualQualityPreset,
  buildVisualAiBrief,
  buildVisualPolishActions,
  scoreVisualQuality,
  VISUAL_QUALITY_PRESETS,
} from "../src/lib/visualQuality.js";

const baseProject = {
  board: { width: 1400, height: 900, background: "#f7f2ea" },
  palette: {
    background: "#f7f2ea",
    accent: "#0f766e",
    accentSoft: "#d8f0ee",
    ink: "#12232e",
    coral: "#ea8060",
    olive: "#90a85f",
    gold: "#b9853e",
    violet: "#7c6eb0",
    muted: "#51606d",
  },
  nodes: [
    {
      id: "title",
      type: "text",
      text: "EGFR signaling",
      x: 96,
      y: 80,
      w: 360,
      fontSize: 34,
      fontWeight: 700,
      color: "#12232e",
    },
    {
      id: "cell",
      type: "asset",
      title: "Cell",
      sourceLabel: "Servier via Bioicons",
      citation: "CC BY source",
      x: 96,
      y: 160,
      w: 260,
      h: 220,
    },
    {
      id: "card",
      type: "shape",
      shape: "card",
      text: "MAPK relay",
      x: 448,
      y: 192,
      w: 200,
      h: 72,
      fill: "#d8f0ee",
      stroke: "#0f766e",
      color: "#12232e",
    },
  ],
  connectors: [
    {
      id: "connector",
      kind: "activation",
      route: "straight",
      stroke: "#0f766e",
      strokeWidth: 2,
      from: { x: 340, y: 240 },
      to: { x: 448, y: 228 },
    },
  ],
};

test("visual quality presets restyle board, palette, nodes, and connectors", () => {
  const preset = VISUAL_QUALITY_PRESETS.find((item) => item.id === "kinetic-signal");
  const polished = applyVisualQualityPreset(baseProject, preset);

  assert.equal(polished.board.background, preset.palette.background);
  assert.equal(polished.palette.visualPresetId, "kinetic-signal");
  assert.equal(polished.visualStyle.title, "Kinetic Signal");
  assert.equal(polished.nodes.find((node) => node.id === "title").fontFamily, preset.typography.headline);
  assert.equal(polished.nodes.find((node) => node.id === "card").effect, preset.shape.effect);
  assert.equal(polished.nodes.find((node) => node.id === "card").radius, preset.shape.radius);
  assert.equal(polished.connectors[0].strokeWidth, preset.connector.strokeWidth);
  assert.equal(polished.connectors[0].route, preset.connector.route);
});

test("visual quality selection polish only changes selected unlocked nodes", () => {
  const polished = applyVisualQualityPreset(baseProject, "clinical-glass", {
    nodeIds: ["card"],
  });

  assert.equal(polished.board.background, VISUAL_QUALITY_PRESETS.find((item) => item.id === "clinical-glass").palette.background);
  assert.equal(polished.nodes.find((node) => node.id === "title").fontFamily, undefined);
  assert.equal(polished.nodes.find((node) => node.id === "card").effect, "soft-shadow");
  assert.equal(polished.connectors[0].strokeWidth, 2);
});

test("scoreVisualQuality returns an actionable score and recommendation", () => {
  const score = scoreVisualQuality(baseProject);

  assert.ok(score.score > 0);
  assert.ok(score.grade);
  assert.equal(score.checks.length, 7);
  assert.ok(score.summary.includes("polish") || score.summary.includes("lever"));
  assert.ok(VISUAL_QUALITY_PRESETS.some((preset) => preset.id === score.recommendedPresetId));
});

test("buildVisualPolishActions suggests concrete editor moves", () => {
  const score = scoreVisualQuality(baseProject);
  const actions = buildVisualPolishActions(baseProject, score);

  assert.ok(actions.length > 0);
  assert.ok(actions.some((action) => action.id === "snap-rhythm" || action.id === "reroute-connectors"));
  assert.ok(actions.every((action) => action.title && action.description && action.impact));
});

test("buildVisualAiBrief produces a safe design-edit prompt", () => {
  const score = scoreVisualQuality(baseProject);
  const brief = buildVisualAiBrief(baseProject, score, {
    selectionLabel: "EGFR pathway module",
    recommendedPresetTitle: "Editorial Ivory",
  });

  assert.match(brief, /editorial scientific art director/);
  assert.match(brief, /preserve asset provenance/);
  assert.match(brief, /EGFR pathway module/);
  assert.match(brief, /Do not invent data/);
});
