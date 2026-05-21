import { startTransition, useDeferredValue, useEffect, useRef, useState } from "react";
import { SERVIER_ATTRIBUTION, SERVIER_KITS, SERVIER_LICENSE, SERVIER_ORIGINALS, SOURCE_POLICIES } from "./data/servier.js";
import { EXAMPLE_PROJECTS } from "./data/exampleProjects.js";
import { DOMAIN_STARTER_KITS } from "./data/domainStarterKits.js";
import { STARTER_TEMPLATES } from "./data/starterTemplates.js";
import { TEMPLATES } from "./data/templates.js";
import {
  fetchAiHealth,
  requestFigureCritique,
  requestFigureEdit,
  requestFigurePlan,
  requestGeneratedImage,
} from "./lib/ai.js";
import { applyAppBaseToPacks, resolveAppUrl } from "./lib/appPaths.js";
import {
  createBioiconsCommunityPack,
  createServierOriginalPack,
  describePackLicenseStrategy,
  flattenAssetPacks,
  parseLibraryPackManifest,
  summarizeLibraryPacks,
} from "./lib/assetPacks.js";
import {
  buildAiSuggestions,
  buildRelatedSearchQueries,
  isDuplicateImportedAsset,
  matchesAssetSearchQuery,
  pushRecentAsset,
  sortLibraryAssets,
  toggleFavoriteAssetId,
} from "./lib/assets.js";
import { createDomainPresetProject, DOMAIN_PRESETS } from "./lib/domainPresets.js";
import {
  buildReviewBundleText,
  buildExportFilename,
  collectProjectCitations,
  createProjectPdfBlob,
  createProjectPngBlob,
  downloadBlob,
  downloadText,
  projectToSvg,
} from "./lib/exporters.js";
import { applyExportPreset, EXPORT_PRESETS, getExportPreset } from "./lib/exportPresets.js";
import {
  createHistoryState,
  pushHistoryState,
  redoHistoryState,
  undoHistoryState,
} from "./lib/history.js";
import {
  alignSelectedNodes,
  arrangeSelectedNodes,
  createConnectorTransformSnapshot,
  createTransformOriginSnapshot,
  createNodeSelection,
  distributeSelectedNodes,
  findAlignmentGuides,
  fitConnectorsToBounds,
  fitSelectedNodesToBounds,
  flipConnectors,
  flipSelectedNodes,
  getNodeBounds,
  getCombinedNodeBounds,
  getMarqueeRect,
  getMarqueeSelectionIds,
  getSelectedNodes,
  isNodeSelected,
  isNodeSelection,
  matchSelectedNodeSize,
  resizeConnectors,
  resizeSelectedNodes,
  reorderSelectedNodes,
  rotateConnectors,
  rotateConnectorsBy,
  rotateSelectedNodes,
  rotateSelectedNodesBy,
  translateConnectorsBy,
} from "./lib/editorSelection.js";
import {
  buildConnectorArrowHead,
  buildConnectorGeometry,
  buildConnectorInhibitionBar,
  createConnectorDraftBetweenNodes,
  createConnectorDraftFromNode,
  findNearestNodeAnchor,
  getConnectorCurveBendFromPoint,
  getConnectorStrokeDasharray,
  resolveConnectorAnchors,
} from "./lib/connectors.js";
import { FONT_FAMILIES, getFontFamilyStack } from "./lib/figureStyles.js";
import {
  composeFigureFlowBrief,
  createFigureFlowDefaultAnswers,
  createFigureFlowProject,
  FIGURE_FLOWS,
} from "./lib/figureFlows.js";
import { applyFigureTheme, FIGURE_THEMES } from "./lib/figureThemes.js";
import {
  applyVisualQualityPreset,
  buildVisualAiBrief,
  buildVisualPolishActions,
  scoreVisualQuality,
  VISUAL_QUALITY_PRESETS,
} from "./lib/visualQuality.js";
import {
  buildImageWorkflowPrompt,
  draftImagePrompt,
  scoreImagePrompt,
} from "./lib/aiImagePrompts.js";
import {
  createScientificBuilderScene,
  getScientificBuilderDefaultOptions,
  getScientificBuilderVariant,
  SCIENTIFIC_BUILDER_STYLES,
  SCIENTIFIC_BUILDERS,
} from "./lib/scientificBuilders.js";
import {
  createProjectDocument,
  parseProjectDocument,
  suggestProjectFilename,
} from "./lib/projectFiles.js";
import {
  readStoredJson,
  readStoredJsonEntry,
  safeRemoveStoredValue,
  safeWriteStoredJson,
} from "./lib/persistence.js";
import {
  createProjectSnapshot,
  pushProjectSnapshot,
  removeProjectSnapshot,
} from "./lib/projectSnapshots.js";
import {
  applyConnectorStyleSnapshot,
  applyNodeStyleSnapshot,
  createConnectorStyleSnapshot,
  createNodeStyleSnapshot,
} from "./lib/styleClipboard.js";
import {
  createSceneClipboard,
  instantiateSceneClipboard,
  removeSelectionFromProject,
} from "./lib/sceneClipboard.js";
import { compareProjects } from "./lib/projectCompare.js";
import {
  buildPanelLayout,
  getPanelCellCount,
  PANEL_LAYOUT_PRESETS,
  placeNodesIntoPanelLayout,
} from "./lib/layoutPresets.js";
import {
  createReusableComponent,
  instantiateReusableComponent,
  pushReusableComponent,
  removeReusableComponent,
} from "./lib/reusableComponents.js";
import {
  countOpenReviewComments,
  createReviewComment,
  normalizeReviewComment,
  resolveReviewCommentPosition,
} from "./lib/reviewComments.js";
import {
  deleteWorkspaceState,
  loadWorkspaceState,
  saveWorkspaceState,
  workspaceStoreAvailable,
} from "./lib/workspaceStore.js";

const STORAGE_KEYS = {
  project: "helixcanvas-project-v1",
  projectMeta: "helixcanvas-project-meta-v1",
  importedAssets: "helixcanvas-imported-assets-v1",
  favoriteAssets: "helixcanvas-favorite-assets-v1",
  recentAssets: "helixcanvas-recent-assets-v1",
  recoveryDraft: "helixcanvas-recovery-draft-v1",
  projectSnapshots: "helixcanvas-project-snapshots-v1",
  reusableComponents: "helixcanvas-reusable-components-v1",
};

const WORKSPACE_STATE_KEYS = {
  project: "project",
  importedAssets: "importedAssets",
  recoveryDraft: "recoveryDraft",
  projectSnapshots: "projectSnapshots",
  reusableComponents: "reusableComponents",
};

const SESSION_KEYS = {
  openAiApiKey: "helixcanvas-openai-api-key-session-v1",
};

const APP_BASE_URL = import.meta.env.BASE_URL || "/";

const SOURCE_FILTERS = [
  { id: "all", label: "All sources" },
  { id: "bioicons", label: "Bioicons" },
  { id: "community", label: "Community packs" },
  { id: "servier-vector", label: "Servier vectors" },
  { id: "servier-original", label: "Servier originals" },
  { id: "figurelabs-import", label: "FigureLabs imports" },
  { id: "ai-generated", label: "AI generated" },
];

const SORT_OPTIONS = [
  { id: "relevance", label: "Relevance" },
  { id: "favorites", label: "Saved first" },
  { id: "recent", label: "Recent first" },
  { id: "alphabetical", label: "A-Z" },
];

const BOARD_PRESETS = {
  width: 1400,
  height: 900,
  background: "#f7f2ea",
};

const GRID_SIZE = 32;
const DESIGN_RHYTHM = 8;

const TEXT_ALIGN_OPTIONS = [
  { id: "left", label: "Left" },
  { id: "center", label: "Center" },
  { id: "right", label: "Right" },
];

const CONNECTOR_KIND_OPTIONS = [
  { id: "activation", label: "Activation" },
  { id: "inhibition", label: "Inhibition" },
  { id: "neutral", label: "Neutral" },
];

const CONNECTOR_ROUTE_OPTIONS = [
  { id: "straight", label: "Straight" },
  { id: "elbow", label: "Elbow" },
  { id: "curve", label: "Curve" },
];

const CONNECTOR_LINE_STYLE_OPTIONS = [
  { id: "solid", label: "Solid" },
  { id: "dashed", label: "Dashed" },
  { id: "dotted", label: "Dotted" },
];

const ASSET_FIT_OPTIONS = [
  { id: "contain", label: "Fit inside" },
  { id: "cover", label: "Crop to fill" },
  { id: "fill", label: "Stretch" },
];

const ASSET_MASK_OPTIONS = [
  { id: "none", label: "None" },
  { id: "rounded", label: "Rounded card" },
  { id: "circle", label: "Circle" },
  { id: "hex", label: "Hexagon" },
];

const NODE_EFFECT_OPTIONS = [
  { id: "none", label: "None" },
  { id: "soft-shadow", label: "Soft shadow" },
  { id: "lifted", label: "Lifted paper" },
  { id: "glow", label: "Signal glow" },
  { id: "halo", label: "White halo" },
];

const HERO_KPIS = [
  { label: "Open assets", value: "2.8K+" },
  { label: "Servier vectors", value: "1.3K+" },
  { label: "Official PPT kits", value: "50" },
  { label: "Guided examples", value: `${EXAMPLE_PROJECTS.length}` },
];

const IMAGE_GENERATION_STYLES = [
  { id: "publication-vector", label: "Publication vector" },
  { id: "graphical-abstract", label: "Graphical abstract" },
  { id: "mechanism-panel", label: "Mechanism panel" },
  { id: "microscopy-inspired", label: "Microscopy inspired" },
];

const IMAGE_GENERATION_SIZES = [
  { id: "1024x1024", label: "Square 1024" },
  { id: "1536x1024", label: "Landscape 1536" },
  { id: "1024x1536", label: "Portrait 1536" },
  { id: "2048x1152", label: "2K wide" },
  { id: "auto", label: "Auto" },
];

const IMAGE_GENERATION_QUALITIES = [
  { id: "medium", label: "Medium" },
  { id: "low", label: "Low draft" },
  { id: "high", label: "High" },
  { id: "auto", label: "Auto" },
];

const IMAGE_GENERATION_FORMATS = [
  { id: "png", label: "PNG" },
  { id: "jpeg", label: "JPEG" },
  { id: "webp", label: "WebP" },
];

const TRANSFORM_HANDLES = [
  { id: "nw", label: "Resize top left" },
  { id: "n", label: "Resize top" },
  { id: "ne", label: "Resize top right" },
  { id: "e", label: "Resize right" },
  { id: "se", label: "Resize bottom right" },
  { id: "s", label: "Resize bottom" },
  { id: "sw", label: "Resize bottom left" },
  { id: "w", label: "Resize left" },
];

const CORNER_TRANSFORM_HANDLES = new Set(["nw", "ne", "se", "sw"]);
const CONNECTOR_TRANSFORM_PADDING = 32;

function createId(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function readSessionString(key) {
  if (typeof window === "undefined") {
    return "";
  }

  try {
    return window.sessionStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeSessionString(key, value) {
  if (typeof window === "undefined") {
    return;
  }

  try {
    if (value) {
      window.sessionStorage.setItem(key, value);
    } else {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore unavailable session storage; the in-memory key still works this session.
  }
}

function maskApiKey(apiKey) {
  const trimmed = String(apiKey ?? "").trim();

  if (trimmed.length < 12) {
    return "User key active";
  }

  return `${trimmed.slice(0, 7)}...${trimmed.slice(-4)}`;
}

function createScientificBuilderOptionState() {
  return Object.fromEntries(
    SCIENTIFIC_BUILDERS.map((builder) => [builder.id, getScientificBuilderDefaultOptions(builder)]),
  );
}

function withNodeState(node) {
  return {
    ...node,
    rotation: node.rotation ?? 0,
    opacity: node.opacity ?? 1,
    strokeWidth: node.strokeWidth ?? 2,
    fontFamily: node.fontFamily ?? "sans",
    textAlign: node.textAlign ?? "left",
    lineHeight: node.lineHeight ?? 1.3,
    groupId: node.groupId ?? null,
    hidden: Boolean(node.hidden),
    locked: Boolean(node.locked),
    flipX: Boolean(node.flipX),
    flipY: Boolean(node.flipY),
    assetFit: node.assetFit ?? "contain",
    assetMask: node.assetMask ?? "none",
    cropX: Number.isFinite(node.cropX) ? node.cropX : 50,
    cropY: Number.isFinite(node.cropY) ? node.cropY : 50,
    cropZoom: Number.isFinite(node.cropZoom) ? node.cropZoom : 1,
    effect: node.effect ?? "none",
  };
}

function normalizeConnectorAnchor(anchor) {
  if (!anchor?.nodeId) {
    return null;
  }

  return {
    nodeId: anchor.nodeId,
    side: anchor.side ?? "auto",
  };
}

function withConnectorState(connector, strokeFallback = "#155e75") {
  return {
    id: connector.id ?? createId("connector"),
    stroke: connector.stroke ?? strokeFallback,
    strokeWidth: connector.strokeWidth ?? 4,
    kind: connector.kind ?? "activation",
    route: connector.route ?? "straight",
    lineStyle: connector.lineStyle ?? "solid",
    curveBend: Number.isFinite(connector.curveBend) ? connector.curveBend : 0,
    label: connector.label ?? "",
    from: { ...connector.from },
    to: { ...connector.to },
    fromAnchor: normalizeConnectorAnchor(connector.fromAnchor),
    toAnchor: normalizeConnectorAnchor(connector.toAnchor),
  };
}

function normalizeTemplate(template) {
  const nodeIds = new Map();

  const nodes = template.nodes.map((node) => {
    const id = createId("node");
    nodeIds.set(node, id);
    return withNodeState({
      id,
      ...node,
    });
  });

  const connectors = template.connectors.map((connector) =>
    withConnectorState({ id: createId("connector"), ...connector }, template.palette.accent),
  );

  return {
    id: createId("project"),
    name: template.name,
    brief: template.summary,
    board: {
      ...BOARD_PRESETS,
      background: template.palette.background,
    },
    palette: template.palette,
    nodes,
    connectors,
    comments: [],
    updatedAt: new Date().toISOString(),
  };
}

function createStarterProject() {
  return normalizeTemplate(TEMPLATES[0]);
}

function prepareLoadedProject(project) {
  const fallbackTemplate = inferTemplateFromBrief(`${project.name ?? ""} ${project.brief ?? ""}`) ?? TEMPLATES[0];

  return {
    id: project.id ?? createId("project"),
    name: project.name ?? "Recovered HelixCanvas project",
    brief: project.brief ?? "",
    board: {
      ...BOARD_PRESETS,
      ...project.board,
    },
    palette: {
      ...fallbackTemplate.palette,
      ...(project.palette ?? {}),
    },
    nodes: (project.nodes ?? []).map((node) =>
      withNodeState({
        id: node.id ?? createId("node"),
        ...node,
      }),
    ),
    connectors: (project.connectors ?? []).map((connector) =>
      withConnectorState(connector, project.palette?.accent ?? fallbackTemplate.palette.accent),
    ),
    comments: (project.comments ?? []).map((comment) => normalizeReviewComment(comment)),
    updatedAt: project.updatedAt ?? new Date().toISOString(),
  };
}

function describeSourcePolicy(sourceId) {
  return SOURCE_POLICIES.find((policy) => policy.id === sourceId);
}

function getNodeTransformStyle(node) {
  const scaleX = node.flipX ? -1 : 1;
  const scaleY = node.flipY ? -1 : 1;
  return `rotate(${node.rotation ?? 0}deg) scale(${scaleX}, ${scaleY})`;
}

function getAssetMaskStyle(node) {
  const mask = node.assetMask ?? "none";
  const cropActive =
    mask !== "none" ||
    (node.assetFit ?? "contain") !== "contain" ||
    (Number(node.cropZoom) || 1) > 1;
  const baseStyle = {
    overflow: cropActive ? "hidden" : "visible",
  };

  if (mask === "rounded") {
    return {
      ...baseStyle,
      borderRadius: 24,
    };
  }

  if (mask === "circle") {
    return {
      ...baseStyle,
      borderRadius: "999px",
    };
  }

  if (mask === "hex") {
    return {
      ...baseStyle,
      clipPath: "polygon(25% 4%, 75% 4%, 100% 50%, 75% 96%, 25% 96%, 0 50%)",
    };
  }

  return baseStyle;
}

function getAssetImageStyle(node) {
  const cropX = Number.isFinite(node.cropX) ? node.cropX : 50;
  const cropY = Number.isFinite(node.cropY) ? node.cropY : 50;
  const cropZoom = Math.max(1, Number(node.cropZoom) || 1);

  return {
    objectFit: node.assetFit ?? "contain",
    objectPosition: `${cropX}% ${cropY}%`,
    transform: `scale(${cropZoom})`,
    transformOrigin: `${cropX}% ${cropY}%`,
  };
}

function getNodeEffectStyle(node) {
  if (node.effect === "soft-shadow") {
    return "drop-shadow(0 18px 24px rgba(21, 23, 19, 0.18))";
  }

  if (node.effect === "lifted") {
    return "drop-shadow(0 26px 36px rgba(21, 23, 19, 0.2)) drop-shadow(0 2px 0 rgba(255, 255, 255, 0.72))";
  }

  if (node.effect === "glow") {
    return "drop-shadow(0 0 18px rgba(0, 143, 134, 0.38))";
  }

  if (node.effect === "halo") {
    return "drop-shadow(0 0 0.75rem rgba(255, 255, 255, 0.98)) drop-shadow(0 0 2px rgba(255, 255, 255, 0.98))";
  }

  return undefined;
}

function inferTemplateFromBrief(brief) {
  const lower = brief.toLowerCase();

  if (lower.includes("workflow") || lower.includes("assay") || lower.includes("protocol")) {
    return TEMPLATES.find((template) => template.id === "workflow-board");
  }

  if (
    lower.includes("brain") ||
    lower.includes("anatomy") ||
    lower.includes("organ") ||
    lower.includes("neuro")
  ) {
    return TEMPLATES.find((template) => template.id === "anatomy-focus");
  }

  return TEMPLATES.find((template) => template.id === "signal-cascade");
}

function summarizeCounts(items) {
  return {
    totalAssets: items.length,
    bioiconsAssets: items.filter((item) => item.sourceBucket === "bioicons").length,
    servierVectorAssets: items.filter((item) => item.sourceBucket === "servier-vector").length,
    servierOriginalAssets: items.filter((item) => item.sourceBucket === "servier-original").length,
    figurelabsImports: items.filter((item) => item.sourceBucket === "figurelabs-import").length,
  };
}

function createBuiltInPacksFromLegacyLibrary(items) {
  return [
    createBioiconsCommunityPack(items),
    createServierOriginalPack(SERVIER_ORIGINALS, {
      licenseLabel: SERVIER_LICENSE.label,
      licenseUrl: SERVIER_LICENSE.url,
      defaultCitation: SERVIER_ATTRIBUTION,
    }),
  ];
}

function getHandleDistance(from, to) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function formatDisplayCategory(category) {
  if (!category) {
    return "All categories";
  }

  return category;
}

function titleFromPrompt(prompt) {
  const normalized = String(prompt ?? "")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return "Generated biomedical asset";
  }

  return normalized.length > 54 ? `${normalized.slice(0, 51)}...` : normalized;
}

function createGeneratedImageAsset(image) {
  const title = titleFromPrompt(image.prompt);
  const createdTime = Number(image.created);
  const createdLabel = Number.isFinite(createdTime)
    ? new Date(createdTime * 1000).toISOString()
    : new Date().toISOString();

  return {
    id: createId("generated"),
    title,
    searchText: `${title} ${image.prompt ?? ""} generated ai openai image biomedical illustration`,
    category: "AI generated",
    categoryLabel: "AI generated",
    sourceBucket: "ai-generated",
    sourceLabel: "OpenAI Image 2",
    originLabel: image.model ?? "gpt-image-2",
    assetType: "png",
    assetFormat: image.outputFormat ?? "png",
    assetUrl: image.dataUrl,
    previewUrl: image.dataUrl,
    sourcePage: "https://developers.openai.com/api/docs/guides/image-generation",
    licenseLabel: "User generated",
    licenseUrl: "",
    citation: `Generated with ${image.model ?? "gpt-image-2"} via the OpenAI Image API on ${createdLabel}. Prompt: ${image.prompt ?? "No prompt recorded"}`,
    generation: {
      provider: "OpenAI",
      model: image.model ?? "gpt-image-2",
      prompt: image.prompt ?? "",
      size: image.size ?? "",
      quality: image.quality ?? "",
      outputFormat: image.outputFormat ?? "png",
      createdAt: createdLabel,
    },
  };
}

function makeAssetNode(asset, position = { x: 160, y: 180 }) {
  const defaultWidth = asset.assetType === "png" ? 220 : 180;
  const defaultHeight = asset.assetType === "png" ? 160 : 180;

  return withNodeState({
    id: createId("node"),
    assetId: asset.id,
    type: "asset",
    title: asset.title,
    assetUrl: asset.assetUrl,
    previewUrl: asset.previewUrl,
    sourceBucket: asset.sourceBucket,
    sourceLabel: asset.sourceLabel,
    originLabel: asset.originLabel,
    citation: asset.citation,
    sourcePage: asset.sourcePage,
    licenseLabel: asset.licenseLabel,
    packId: asset.packId,
    packTitle: asset.packTitle,
    assetType: asset.assetType,
    x: position.x,
    y: position.y,
    w: defaultWidth,
    h: defaultHeight,
  });
}

function makeShapeNode(shape, text, position) {
  return withNodeState({
    id: createId("node"),
    type: "shape",
    shape,
    text,
    fill: "#ffffff",
    stroke: "#d7d3cb",
    color: "#12232e",
    strokeWidth: 2,
    x: position.x,
    y: position.y,
    w: shape === "circle" ? 160 : 220,
    h: shape === "circle" ? 160 : 86,
  });
}

function makeTextNode(position) {
  return withNodeState({
    id: createId("node"),
    type: "text",
    text: "Add annotation\nwith a second line",
    fontSize: 24,
    fontWeight: 700,
    color: "#12232e",
    x: position.x,
    y: position.y,
    w: 260,
  });
}

function createCalloutAnnotation(position, options = {}) {
  const groupId = createId("group");
  return [
    withNodeState({
      id: createId("node"),
      groupId,
      role: "annotation-callout",
      type: "shape",
      shape: "card",
      title: "Callout panel",
      text: "",
      fill: "#fffaf3",
      stroke: "#d6b587",
      color: "#12232e",
      strokeWidth: 2,
      x: position.x,
      y: position.y,
      w: 320,
      h: 152,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      role: "annotation-title",
      type: "text",
      title: "Callout title",
      text: options.title ?? "Key finding",
      fontSize: 22,
      fontWeight: 800,
      color: "#8f4b2d",
      x: position.x + 22,
      y: position.y + 42,
      w: 240,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      role: "annotation-body",
      type: "text",
      title: "Callout body",
      text: options.body ?? "Add a concise interpretation or methodological note here.",
      fontSize: 16,
      fontWeight: 500,
      color: "#51606d",
      x: position.x + 22,
      y: position.y + 88,
      w: 272,
    }),
  ];
}

function createLegendAnnotation(position) {
  const groupId = createId("group");
  return [
    withNodeState({
      id: createId("node"),
      groupId,
      role: "annotation-legend",
      type: "shape",
      shape: "card",
      title: "Legend block",
      text: "",
      fill: "#ffffff",
      stroke: "#d7d3cb",
      color: "#12232e",
      strokeWidth: 2,
      x: position.x,
      y: position.y,
      w: 300,
      h: 196,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      type: "text",
      title: "Legend title",
      text: "Legend",
      fontSize: 22,
      fontWeight: 800,
      color: "#12232e",
      x: position.x + 22,
      y: position.y + 38,
      w: 180,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      type: "shape",
      shape: "card",
      title: "Legend swatch one",
      text: "",
      fill: "#0f766e",
      stroke: "#0f766e",
      strokeWidth: 2,
      x: position.x + 24,
      y: position.y + 72,
      w: 28,
      h: 18,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      type: "text",
      title: "Legend label one",
      text: "Condition A",
      fontSize: 16,
      fontWeight: 600,
      color: "#51606d",
      x: position.x + 66,
      y: position.y + 88,
      w: 180,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      type: "shape",
      shape: "card",
      title: "Legend swatch two",
      text: "",
      fill: "#ea8060",
      stroke: "#ea8060",
      strokeWidth: 2,
      x: position.x + 24,
      y: position.y + 118,
      w: 28,
      h: 18,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      type: "text",
      title: "Legend label two",
      text: "Condition B",
      fontSize: 16,
      fontWeight: 600,
      color: "#51606d",
      x: position.x + 66,
      y: position.y + 134,
      w: 180,
    }),
  ];
}

function createScaleBarAnnotation(position) {
  const groupId = createId("group");
  return [
    withNodeState({
      id: createId("node"),
      groupId,
      role: "annotation-scale-bar",
      type: "shape",
      shape: "card",
      title: "Scale bar",
      text: "",
      fill: "#12232e",
      stroke: "#12232e",
      color: "#12232e",
      strokeWidth: 1,
      x: position.x,
      y: position.y,
      w: 140,
      h: 10,
    }),
    withNodeState({
      id: createId("node"),
      groupId,
      role: "annotation-scale-label",
      type: "text",
      title: "Scale label",
      text: "100 um",
      fontSize: 16,
      fontWeight: 700,
      color: "#12232e",
      x: position.x + 28,
      y: position.y + 34,
      w: 120,
    }),
  ];
}

function snapValue(value, enabled) {
  return enabled ? Math.round(value / GRID_SIZE) * GRID_SIZE : value;
}

function isTypingTarget(target) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.tagName === "SELECT" ||
    target.isContentEditable
  );
}

function openExternalLink(href) {
  window.open(href, "_blank", "noopener,noreferrer");
}

function describeGroup(groupId, count) {
  if (!groupId || count <= 0) {
    return "";
  }

  return count === 1 ? "Grouped layer" : `Group · ${count} layers`;
}

function buildProjectSummaryForAi(project) {
  const visibleNodes = project.nodes.filter((node) => !node.hidden);
  const citations = collectProjectCitations(project);

  return {
    name: project.name,
    brief: project.brief,
    board: project.board,
    counts: {
      nodes: visibleNodes.length,
      connectors: project.connectors.length,
      assets: visibleNodes.filter((node) => node.type === "asset").length,
      text: visibleNodes.filter((node) => node.type === "text").length,
      shapes: visibleNodes.filter((node) => node.type === "shape").length,
    },
    nodes: visibleNodes.slice(0, 8).map((node) => ({
      type: node.type,
      title: node.title ?? "",
      text: node.text ?? "",
      x: Math.round(node.x ?? 0),
      y: Math.round(node.y ?? 0),
      w: Math.round(node.w ?? 0),
      h: Math.round(node.h ?? 0),
      sourceLabel: node.sourceLabel ?? "",
    })),
    citationsCount: citations ? citations.split("\n").filter(Boolean).length : 0,
  };
}

function summarizeNodeForAi(node) {
  return {
    id: node.id,
    type: node.type,
    role: node.role ?? "",
    title: node.title ?? "",
    text: node.text ?? "",
    groupId: node.groupId ?? null,
    sourceLabel: node.sourceLabel ?? "",
    x: Math.round(node.x ?? 0),
    y: Math.round(node.y ?? 0),
    w: Math.round(node.w ?? 0),
    h: Math.round(node.h ?? 0),
    fontSize: node.fontSize ?? null,
    fontWeight: node.fontWeight ?? null,
    fontFamily: node.fontFamily ?? "",
    textAlign: node.textAlign ?? "",
    lineHeight: node.lineHeight ?? null,
    hidden: Boolean(node.hidden),
    locked: Boolean(node.locked),
  };
}

function summarizeConnectorForAi(connector) {
  return {
    id: connector.id,
    kind: connector.kind ?? "activation",
    route: connector.route ?? "straight",
    label: connector.label ?? "",
    stroke: connector.stroke ?? "#155e75",
    strokeWidth: connector.strokeWidth ?? 4,
    from: {
      x: Math.round(connector.from.x ?? 0),
      y: Math.round(connector.from.y ?? 0),
    },
    to: {
      x: Math.round(connector.to.x ?? 0),
      y: Math.round(connector.to.y ?? 0),
    },
  };
}

function buildProjectEditContext(project, options = {}) {
  const visibleNodes = project.nodes.filter((node) => !node.hidden);
  const selectedNodeIds = options.selectedNodeIds ?? [];
  const selectedNodes = project.nodes.filter((node) => selectedNodeIds.includes(node.id));

  return {
    name: project.name,
    brief: project.brief,
    board: project.board,
    counts: {
      nodes: visibleNodes.length,
      connectors: project.connectors.length,
      comments: (project.comments ?? []).length,
    },
    nodes: visibleNodes.slice(0, 24).map(summarizeNodeForAi),
    connectors: project.connectors.slice(0, 12).map(summarizeConnectorForAi),
    comments: (project.comments ?? []).slice(0, 8).map((comment) => ({
      id: comment.id,
      nodeId: comment.nodeId ?? null,
      status: comment.status,
      body: comment.body,
      author: comment.author,
      x: Math.round(comment.x ?? 0),
      y: Math.round(comment.y ?? 0),
    })),
    selection: {
      nodeIds: selectedNodeIds,
      nodes: selectedNodes.slice(0, 8).map(summarizeNodeForAi),
      connector: options.selectedConnector ? summarizeConnectorForAi(options.selectedConnector) : null,
      comment: options.selectedComment
        ? {
            id: options.selectedComment.id,
            nodeId: options.selectedComment.nodeId ?? null,
            status: options.selectedComment.status,
            body: options.selectedComment.body,
            author: options.selectedComment.author,
          }
        : null,
    },
  };
}

function getEmphasisTheme(palette, emphasis) {
  if (emphasis === "olive") {
    return {
      fill: "#eef4dc",
      stroke: palette.olive ?? "#88a166",
    };
  }

  if (emphasis === "coral") {
    return {
      fill: "#f9dfd2",
      stroke: palette.coral ?? "#ef8354",
    };
  }

  if (emphasis === "neutral") {
    return {
      fill: "#ffffff",
      stroke: "#d7d3cb",
    };
  }

  return {
    fill: palette.accentSoft ?? "#d7ecec",
    stroke: palette.accent ?? "#0d7b83",
  };
}

function createPlanProject(plan) {
  const template =
    TEMPLATES.find((item) => item.id === plan.templateId) ??
    inferTemplateFromBrief(`${plan.title} ${plan.summary}`) ??
    TEMPLATES[0];
  const baseProject = normalizeTemplate(template);
  const assetNodes = baseProject.nodes.filter((node) => node.type === "asset");
  const templateShapeNodes = baseProject.nodes.filter((node) => node.type === "shape");
  const panelCount = plan.panelSequence.length;
  const panelNodes = [];
  const detailNodes = [];
  const noteNodes = [];

  let fallbackX = template.id === "workflow-board" ? 92 : 720;
  let fallbackY = template.id === "workflow-board" ? 220 : 178;

  plan.panelSequence.forEach((panel, index) => {
    const referenceNode = templateShapeNodes[index];
    const horizontalWorkflow = template.id === "workflow-board";
    const shapeX = referenceNode
      ? referenceNode.x
      : horizontalWorkflow
        ? fallbackX + index * 294
        : fallbackX;
    const shapeY = referenceNode
      ? referenceNode.y
      : horizontalWorkflow
        ? fallbackY
        : fallbackY + index * 122;
    const shapeW = referenceNode?.w ?? 220;
    const shapeH = referenceNode?.h ?? 74;
    const theme = getEmphasisTheme(baseProject.palette, panel.emphasis);

    panelNodes.push(withNodeState({
      id: createId("node"),
      type: "shape",
      shape: "card",
      text: `${index + 1}. ${panel.heading}`,
      fill: theme.fill,
      stroke: theme.stroke,
      color: baseProject.palette.ink,
      strokeWidth: 2,
      x: shapeX,
      y: shapeY,
      w: shapeW,
      h: shapeH,
    }));

    detailNodes.push(withNodeState({
      id: createId("node"),
      type: "text",
      text: panel.body,
      fontSize: 15,
      fontWeight: 500,
      color: "#4d5d68",
      x: shapeX,
      y: shapeY + shapeH + 28,
      w: horizontalWorkflow ? shapeW : Math.min(shapeW + 48, 320),
    }));
  });

  const notesStartY =
    template.id === "workflow-board"
      ? 676
      : template.id === "anatomy-focus"
        ? 600
        : 610;

  plan.callouts.forEach((callout, index) => {
    noteNodes.push(withNodeState({
      id: createId("node"),
      type: "text",
      text: `- ${callout}`,
      fontSize: 16,
      fontWeight: 500,
      color: "#51606d",
      x: 94,
      y: notesStartY + index * 28,
      w: 760,
    }));
  });

  const titleNode = withNodeState({
    id: createId("node"),
    type: "text",
    text: plan.title,
    fontSize: 34,
    fontWeight: 700,
    color: baseProject.palette.ink,
    x: 94,
    y: 72,
    w: 820,
  });

  const summaryNode = withNodeState({
    id: createId("node"),
    type: "text",
    text: plan.figureGoal,
    fontSize: 16,
    fontWeight: 500,
    color: "#51606d",
    x: 94,
    y: 102,
    w: 860,
  });

  return {
    ...baseProject,
    name: plan.title,
    brief: plan.summary,
    nodes: [titleNode, summaryNode, ...assetNodes, ...panelNodes, ...detailNodes, ...noteNodes],
    comments: [],
    updatedAt: new Date().toISOString(),
  };
}

function AssetCard({
  asset,
  onAdd,
  active,
  onSelectSource,
  onSelectPack,
  onToggleFavorite,
  favorite,
  used,
}) {
  return (
    <article className={`asset-card ${active ? "is-active" : ""}`}>
      <div className="asset-card__preview">
        <img src={asset.previewUrl ?? asset.assetUrl} alt={asset.title} />
      </div>
      <div className="asset-card__body">
        <div className="asset-card__head">
          <h4>{asset.title}</h4>
          <button
            className="ghost-button"
            type="button"
            onClick={() => onSelectSource(asset.sourceBucket)}
          >
            {asset.sourceLabel}
          </button>
        </div>
        <p>{asset.categoryLabel}</p>
        <div className="asset-card__meta">
          <span>{asset.licenseLabel}</span>
          {asset.packTitle ? <span>{asset.packTitle}</span> : null}
          {asset.originLabel ? <span>{asset.originLabel}</span> : null}
          {used ? <span>On canvas</span> : null}
        </div>
      </div>
      <div className="asset-card__actions">
        <button className="secondary-button" type="button" onClick={() => onAdd(asset)}>
          Add
        </button>
        <button className="ghost-button" type="button" onClick={() => onToggleFavorite(asset.id)}>
          {favorite ? "Unsave" : "Save"}
        </button>
        {asset.packId ? (
          <button className="ghost-button" type="button" onClick={() => onSelectPack(asset.packId)}>
            Pack
          </button>
        ) : null}
        {asset.sourcePage ? (
          <button
            className="ghost-button"
            type="button"
            onClick={() => openExternalLink(asset.sourcePage)}
          >
            Source
          </button>
        ) : null}
      </div>
    </article>
  );
}

function PackCard({ pack, active, onFocusPack }) {
  return (
    <article className={`pack-card ${active ? "is-active" : ""}`}>
      <div className="pack-card__head">
        <div>
          <h4>{pack.title}</h4>
          <p>{pack.description}</p>
        </div>
        <span className={`pack-status pack-status--${pack.status}`}>{pack.status}</span>
      </div>
      <div className="pack-card__meta">
        <span>{pack.assetCount} assets</span>
        <span>{pack.categoriesCount} categories</span>
        <span>{describePackLicenseStrategy(pack)}</span>
      </div>
      <div className="ai-pill-row">
        {pack.tags.map((tag) => (
          <span key={tag} className="ai-pill">
            {tag}
          </span>
        ))}
      </div>
      <div className="pack-card__actions">
        <button type="button" className="secondary-button" onClick={() => onFocusPack(active ? "all" : pack.id)}>
          {active ? "Show all" : "Focus pack"}
        </button>
        {pack.homepage ? (
          <button type="button" className="ghost-button" onClick={() => openExternalLink(pack.homepage)}>
            Homepage
          </button>
        ) : null}
      </div>
    </article>
  );
}

function ExampleProjectCard({ example, onLoad, onUseBrief }) {
  return (
    <article className="example-card">
      <div className="example-card__head">
        <div>
          <h4>{example.title}</h4>
          <p>{example.problem}</p>
        </div>
      </div>
      <div className="ai-pill-row">
        {example.tags.map((tag) => (
          <span key={tag} className="ai-pill">
            {tag}
          </span>
        ))}
      </div>
      <p className="helper-copy">{example.summary}</p>
      <div className="example-card__actions">
        <button type="button" className="secondary-button" onClick={() => onLoad(example)}>
          Load figure
        </button>
        <button type="button" className="ghost-button" onClick={() => onUseBrief(example)}>
          Use brief
        </button>
      </div>
    </article>
  );
}

function StarterKitCard({ starterKit, example, onApply, onFocusLibrary, onLoadExample }) {
  return (
    <article className="example-card starter-kit-card">
      <div className="example-card__head">
        <div>
          <h4>{starterKit.title}</h4>
          <p>{starterKit.description}</p>
        </div>
      </div>
      <div className="ai-pill-row">
        {starterKit.tags.map((tag) => (
          <span key={tag} className="ai-pill">
            {tag}
          </span>
        ))}
      </div>
      <p className="helper-copy">{starterKit.brief}</p>
      <div className="library-summary">
        <span>{starterKit.focusQuery}</span>
        <span>{starterKit.preferredSourceBucket}</span>
        {example ? <span>{example.title}</span> : null}
      </div>
      <div className="example-card__actions">
        <button type="button" className="secondary-button" onClick={() => onApply(starterKit)}>
          Load starter kit
        </button>
        <button type="button" className="ghost-button" onClick={() => onFocusLibrary(starterKit)}>
          Focus library
        </button>
        {example ? (
          <button type="button" className="ghost-button" onClick={() => onLoadExample(starterKit)}>
            Open example
          </button>
        ) : null}
      </div>
    </article>
  );
}

function FigureFlowCard({ flow, active, onSelect, onLoadExample }) {
  return (
    <article className={`example-card figure-flow-card ${active ? "is-active" : ""}`}>
      <div className="example-card__head">
        <div>
          <h4>{flow.title}</h4>
          <p>{flow.description}</p>
        </div>
        <span className="pack-status">{flow.domain}</span>
      </div>
      <div className="ai-pill-row">
        <span className="ai-pill">{flow.templateId}</span>
        <span className="ai-pill">{flow.questions.length} prompts</span>
      </div>
      <p className="helper-copy">{flow.starterPrompt}</p>
      <div className="library-summary">
        <span>{flow.focusQuery}</span>
        <span>{flow.preferredSourceBucket}</span>
      </div>
      <div className="example-card__actions">
        <button type="button" className={active ? "secondary-button" : "ghost-button"} onClick={() => onSelect(flow)}>
          {active ? "Selected" : "Use builder"}
        </button>
        {flow.exampleId ? (
          <button type="button" className="ghost-button" onClick={() => onLoadExample(flow)}>
            Open real example
          </button>
        ) : null}
      </div>
    </article>
  );
}

function StarterTemplateCard({ starterTemplate, example, onLoad, onLoadExample }) {
  return (
    <article className="example-card starter-template-card">
      <div className="example-card__head">
        <div>
          <h4>{starterTemplate.title}</h4>
          <p>{starterTemplate.description}</p>
        </div>
        <span className="pack-status">{starterTemplate.domain}</span>
      </div>
      <div className="ai-pill-row">
        {starterTemplate.tags.map((tag) => (
          <span key={tag} className="ai-pill">
            {tag}
          </span>
        ))}
      </div>
      <p className="helper-copy">{starterTemplate.bestFor}</p>
      <div className="library-summary">
        <span>{starterTemplate.focusQuery}</span>
        {example ? <span>{example.title}</span> : null}
      </div>
      <div className="example-card__actions">
        <button type="button" className="secondary-button" onClick={() => onLoad(starterTemplate)}>
          Load starter
        </button>
        {example ? (
          <button type="button" className="ghost-button" onClick={() => onLoadExample(starterTemplate)}>
            Open example
          </button>
        ) : null}
      </div>
    </article>
  );
}

function ScientificBuilderCard({
  builder,
  styleOptions,
  selectedStyleId,
  selectedVariantId,
  onChangeStyle,
  onChangeVariant,
  onInsert,
  onFocusLibrary,
}) {
  const activeVariant =
    builder.variants.find((variant) => variant.id === selectedVariantId) ?? builder.variants[0];

  return (
    <article className="example-card scientific-builder-card">
      <div className="example-card__head">
        <div>
          <h4>{builder.title}</h4>
          <p>{builder.description}</p>
        </div>
      </div>
      <div className="ai-pill-row">
        {builder.tags.map((tag) => (
          <span key={tag} className="ai-pill">
            {tag}
          </span>
        ))}
      </div>
      <p className="helper-copy">{activeVariant?.description ?? builder.summary}</p>
      <div className="library-summary">
        <span>{activeVariant?.focusQuery ?? builder.focusQuery}</span>
        <span>{builder.preferredSourceBucket}</span>
      </div>
      <div className="builder-control-grid">
        <label className="figure-flow-field">
          Variant
          <select
            className="text-input"
            value={selectedVariantId}
            onChange={(event) => onChangeVariant(builder.id, event.target.value)}
          >
            {builder.variants.map((variant) => (
              <option key={variant.id} value={variant.id}>
                {variant.title}
              </option>
            ))}
          </select>
        </label>
        <label className="figure-flow-field">
          Style
          <select
            className="text-input"
            value={selectedStyleId}
            onChange={(event) => onChangeStyle(builder.id, event.target.value)}
          >
            {styleOptions.map((styleOption) => (
              <option key={styleOption.id} value={styleOption.id}>
                {styleOption.title}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="example-card__actions">
        <button type="button" className="secondary-button" onClick={() => onInsert(builder)}>
          Insert scaffold
        </button>
        <button type="button" className="ghost-button" onClick={() => onFocusLibrary(builder)}>
          Focus library
        </button>
      </div>
    </article>
  );
}

function DomainPresetCard({ preset, onApply }) {
  return (
    <article className="example-card domain-preset-card">
      <div className="example-card__head">
        <div>
          <h4>{preset.title}</h4>
          <p>{preset.description}</p>
        </div>
      </div>
      <div className="library-summary">
        <span>{preset.flowId}</span>
        <span>{preset.themeId}</span>
        <span>{preset.builderPlacements.length} scaffolds</span>
      </div>
      <div className="example-card__actions">
        <button type="button" className="secondary-button" onClick={() => onApply(preset)}>
          Load preset
        </button>
      </div>
    </article>
  );
}

function FigureThemeCard({ theme, active, onApply }) {
  return (
    <article className={`example-card theme-card ${active ? "is-active" : ""}`}>
      <div className="example-card__head">
        <div>
          <h4>{theme.title}</h4>
          <p>{theme.description}</p>
        </div>
      </div>
      <div className="theme-preview-row">
        <span style={{ background: theme.palette.background }} />
        <span style={{ background: theme.palette.accent }} />
        <span style={{ background: theme.palette.coral }} />
        <span style={{ background: theme.palette.olive }} />
      </div>
      <div className="example-card__actions">
        <button type="button" className={active ? "secondary-button" : "ghost-button"} onClick={() => onApply(theme)}>
          {active ? "Applied" : "Apply theme"}
        </button>
      </div>
    </article>
  );
}

function VisualPresetCard({ preset, active, recommended, onApply }) {
  return (
    <article className={`visual-preset-card ${active ? "is-active" : ""}`}>
      <div className="visual-preset-card__head">
        <div>
          <h4>{preset.title}</h4>
          <p>{preset.description}</p>
        </div>
        {recommended ? <span className="status-pill">Recommended</span> : null}
      </div>
      <div className="theme-preview-row">
        <span style={{ background: preset.palette.background }} />
        <span style={{ background: preset.palette.accent }} />
        <span style={{ background: preset.palette.coral }} />
        <span style={{ background: preset.palette.olive }} />
        <span style={{ background: preset.palette.violet }} />
      </div>
      <div className="library-summary">
        <span>{preset.bestFor}</span>
      </div>
      <button type="button" className={active ? "secondary-button" : "ghost-button"} onClick={() => onApply(preset)}>
        {active ? "Applied system" : "Apply system"}
      </button>
    </article>
  );
}

function KitCard({ kit }) {
  return (
    <article className="kit-card">
      <div>
        <h4>{kit.title}</h4>
        <p>{kit.section}</p>
      </div>
      <div className="kit-card__actions">
        <span>{kit.size}</span>
        <button type="button" className="ghost-button" onClick={() => openExternalLink(kit.downloadUrl)}>
          Download
        </button>
      </div>
    </article>
  );
}

function AssetShelf({ title, assets, onAdd }) {
  if (!assets.length) {
    return null;
  }

  return (
    <div className="asset-shelf">
      <div className="asset-shelf__head">
        <strong>{title}</strong>
        <span>{assets.length}</span>
      </div>
      <div className="asset-shelf__grid">
        {assets.map((asset) => (
          <button
            key={asset.id}
            type="button"
            className="asset-shelf__item"
            onClick={() => onAdd(asset)}
          >
            <img src={asset.previewUrl ?? asset.assetUrl} alt={asset.title} />
            <span>{asset.title}</span>
            <small>{asset.sourceLabel}</small>
          </button>
        ))}
      </div>
    </div>
  );
}

function PolicyCard({ policy }) {
  return (
    <article className="policy-card">
      <div className="policy-card__head">
        <h4>{policy.title}</h4>
        <button type="button" className="ghost-button" onClick={() => openExternalLink(policy.href)}>
          Visit
        </button>
      </div>
      <p>{policy.summary}</p>
      <ul>
        {policy.notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </article>
  );
}

function App() {
  const [libraryStatus, setLibraryStatus] = useState("loading");
  const [libraryPacks, setLibraryPacks] = useState([]);
  const [library, setLibrary] = useState([]);
  const [libraryStats, setLibraryStats] = useState({
    packCount: 0,
    readyPackCount: 0,
    totalAssets: 0,
    bioiconsAssets: 0,
    servierVectorAssets: 0,
    servierOriginalAssets: 0,
    categories: 0,
  });
  const [project, setProject] = useState(() =>
    typeof window === "undefined"
      ? createStarterProject()
      : prepareLoadedProject(readStoredJson(window.localStorage, STORAGE_KEYS.project, createStarterProject())),
  );
  const [projectFileName, setProjectFileName] = useState(() =>
    typeof window === "undefined"
      ? ""
      : readStoredJson(window.localStorage, STORAGE_KEYS.projectMeta, {}).fileName ?? "",
  );
  const [savedProjectUpdatedAt, setSavedProjectUpdatedAt] = useState(() =>
    typeof window === "undefined"
      ? null
      : readStoredJson(window.localStorage, STORAGE_KEYS.projectMeta, {}).savedUpdatedAt ?? null,
  );
  const [importedAssets, setImportedAssets] = useState(() =>
    typeof window === "undefined" ? [] : readStoredJson(window.localStorage, STORAGE_KEYS.importedAssets, []),
  );
  const [selection, setSelection] = useState(null);
  const [libraryQuery, setLibraryQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState("all");
  const [packFilter, setPackFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortMode, setSortMode] = useState("relevance");
  const [brief, setBrief] = useState(() =>
    typeof window === "undefined"
      ? ""
      : prepareLoadedProject(
          readStoredJson(window.localStorage, STORAGE_KEYS.project, createStarterProject()),
        ).brief ?? "",
  );
  const [importUrl, setImportUrl] = useState("");
  const [notice, setNotice] = useState("");
  const [zoom, setZoom] = useState(0.78);
  const [canvasFocusMode, setCanvasFocusMode] = useState(false);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [transformAspectLocked, setTransformAspectLocked] = useState(true);
  const [selectedVisualPresetId, setSelectedVisualPresetId] = useState("editorial-ivory");
  const [styleClipboard, setStyleClipboard] = useState(null);
  const [sceneClipboard, setSceneClipboard] = useState(null);
  const [dragState, setDragState] = useState(null);
  const [favoriteAssetIds, setFavoriteAssetIds] = useState(() =>
    typeof window === "undefined" ? [] : readStoredJson(window.localStorage, STORAGE_KEYS.favoriteAssets, []),
  );
  const [recentAssetIds, setRecentAssetIds] = useState(() =>
    typeof window === "undefined" ? [] : readStoredJson(window.localStorage, STORAGE_KEYS.recentAssets, []),
  );
  const [historyVersion, setHistoryVersion] = useState(0);
  const [aiStatus, setAiStatus] = useState({
    checking: true,
    configured: false,
    model: "",
    imageModel: "",
    error: "",
  });
  const [aiPlan, setAiPlan] = useState(null);
  const [aiCritique, setAiCritique] = useState(null);
  const [aiSuggestions, setAiSuggestions] = useState([]);
  const [recoveryDraft, setRecoveryDraft] = useState(() =>
    typeof window === "undefined" ? null : readStoredJson(window.localStorage, STORAGE_KEYS.recoveryDraft, null),
  );
  const [projectSnapshots, setProjectSnapshots] = useState(() =>
    typeof window === "undefined" ? [] : readStoredJson(window.localStorage, STORAGE_KEYS.projectSnapshots, []),
  );
  const [snapshotLabel, setSnapshotLabel] = useState("");
  const [compareSnapshotId, setCompareSnapshotId] = useState("");
  const [reusableComponents, setReusableComponents] = useState(() =>
    typeof window === "undefined" ? [] : readStoredJson(window.localStorage, STORAGE_KEYS.reusableComponents, []),
  );
  const [componentLabel, setComponentLabel] = useState("");
  const [aiEditPrompt, setAiEditPrompt] = useState("");
  const [aiEditResult, setAiEditResult] = useState(null);
  const [aiImagePrompt, setAiImagePrompt] = useState(
    "A clean vector-style illustration of EGFR receptors on a cancer cell membrane activating a MAPK signaling cascade, no fake data, no watermark",
  );
  const [aiImageStyle, setAiImageStyle] = useState("publication-vector");
  const [aiImageSize, setAiImageSize] = useState("1024x1024");
  const [aiImageQuality, setAiImageQuality] = useState("medium");
  const [aiImageFormat, setAiImageFormat] = useState("png");
  const [userOpenAiApiKey, setUserOpenAiApiKey] = useState(() =>
    readSessionString(SESSION_KEYS.openAiApiKey),
  );
  const [lastGeneratedAsset, setLastGeneratedAsset] = useState(null);
  const [aiBusy, setAiBusy] = useState({
    planning: false,
    critique: false,
    editing: false,
    generatingImage: false,
  });
  const [exportScale, setExportScale] = useState(2);
  const [transparentExport, setTransparentExport] = useState(false);
  const [exportPresetId, setExportPresetId] = useState("custom");
  const [commentsVisible, setCommentsVisible] = useState(true);
  const [reviewFilter, setReviewFilter] = useState("all");
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandPaletteQuery, setCommandPaletteQuery] = useState("");
  const [commandPaletteIndex, setCommandPaletteIndex] = useState(0);
  const [selectedFigureFlowId, setSelectedFigureFlowId] = useState(FIGURE_FLOWS[0]?.id ?? "");
  const [figureFlowAnswers, setFigureFlowAnswers] = useState(() =>
    Object.fromEntries(
      FIGURE_FLOWS.map((flow) => [flow.id, createFigureFlowDefaultAnswers(flow)]),
    ),
  );
  const [figureFlowResult, setFigureFlowResult] = useState(null);
  const [scientificBuilderOptions, setScientificBuilderOptions] = useState(() =>
    createScientificBuilderOptionState(),
  );
  const [online, setOnline] = useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine,
  );
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [installBusy, setInstallBusy] = useState(false);
  const [persistenceReady, setPersistenceReady] = useState(() => typeof window === "undefined");
  const [persistenceMessage, setPersistenceMessage] = useState("");
  const [exportBusy, setExportBusy] = useState({
    png: false,
    pdf: false,
  });
  const desktopBridge =
    typeof window === "undefined" ? null : window.helixcanvasDesktop ?? null;

  const boardRef = useRef(null);
  const historyRef = useRef(createHistoryState());
  const dragHistoryCapturedRef = useRef(false);
  const projectImportInputRef = useRef(null);
  const projectFileHandleRef = useRef(null);
  const projectFilePathRef = useRef("");
  const commandPaletteInputRef = useRef(null);
  const persistenceMessageRef = useRef("");
  const deferredQuery = useDeferredValue(libraryQuery.trim().toLowerCase());

  function reportPersistenceIssue(message) {
    setPersistenceMessage(message);

    if (persistenceMessageRef.current === message) {
      return;
    }

    persistenceMessageRef.current = message;
    setNotice(message);
  }

  function clearProjectFileSessionOrigin() {
    projectFileHandleRef.current = null;
    projectFilePathRef.current = "";
  }

  function persistWorkspaceValue(storeKey, legacyStorageKey, value) {
    if (workspaceStoreAvailable()) {
      return saveWorkspaceState(storeKey, value);
    }

    const result = safeWriteStoredJson(window.localStorage, legacyStorageKey, value);

    if (!result.ok) {
      return Promise.reject(result.error || new Error("Could not persist workspace state."));
    }

    return Promise.resolve();
  }

  function clearWorkspaceValue(storeKey, legacyStorageKey) {
    if (workspaceStoreAvailable()) {
      return deleteWorkspaceState(storeKey);
    }

    const result = safeRemoveStoredValue(window.localStorage, legacyStorageKey);

    if (!result.ok) {
      return Promise.reject(result.error || new Error("Could not clear workspace state."));
    }

    return Promise.resolve();
  }

  useEffect(() => {
    async function loadLibrary() {
      try {
        const response = await fetch(resolveAppUrl("data/library.packs.json", APP_BASE_URL));

        if (!response.ok) {
          throw new Error("Pack manifest unavailable.");
        }

        const payload = await response.json();
        const packs = applyAppBaseToPacks(parseLibraryPackManifest(payload), APP_BASE_URL);

        if (!packs.length) {
          throw new Error("Pack manifest is empty.");
        }

        setLibraryPacks(packs);
        setLibrary(flattenAssetPacks(packs));
        setLibraryStats(summarizeLibraryPacks(packs));
        setLibraryStatus("ready");
        return;
      } catch {}

      try {
        const [items] = await Promise.all([
          fetch(resolveAppUrl("data/bioicons.library.json", APP_BASE_URL)).then((response) => {
            if (!response.ok) {
              throw new Error("Legacy library unavailable.");
            }

            return response.json();
          }),
        ]);

        const packs = applyAppBaseToPacks(createBuiltInPacksFromLegacyLibrary(items), APP_BASE_URL);
        setLibraryPacks(packs);
        setLibrary(flattenAssetPacks(packs));
        setLibraryStats(summarizeLibraryPacks(packs));
        setLibraryStatus("ready");
      } catch {
        setLibraryStatus("error");
      }
    }

    loadLibrary();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    let cancelled = false;

    async function hydrateWorkspace() {
      const storage = window.localStorage;

      if (!workspaceStoreAvailable()) {
        reportPersistenceIssue(
          "Using reduced browser storage. Large imports may not persist reliably in this browser.",
        );
        setPersistenceReady(true);
        return;
      }

      try {
        const [
          storedProject,
          storedImportedAssets,
          storedRecoveryDraft,
          storedProjectSnapshots,
          storedReusableComponents,
        ] = await Promise.all([
          loadWorkspaceState(WORKSPACE_STATE_KEYS.project),
          loadWorkspaceState(WORKSPACE_STATE_KEYS.importedAssets),
          loadWorkspaceState(WORKSPACE_STATE_KEYS.recoveryDraft),
          loadWorkspaceState(WORKSPACE_STATE_KEYS.projectSnapshots),
          loadWorkspaceState(WORKSPACE_STATE_KEYS.reusableComponents),
        ]);

        const legacyProject = readStoredJsonEntry(storage, STORAGE_KEYS.project);
        const legacyImportedAssets = readStoredJsonEntry(storage, STORAGE_KEYS.importedAssets);
        const legacyRecoveryDraft = readStoredJsonEntry(storage, STORAGE_KEYS.recoveryDraft);
        const legacyProjectSnapshots = readStoredJsonEntry(storage, STORAGE_KEYS.projectSnapshots);
        const legacyReusableComponents = readStoredJsonEntry(storage, STORAGE_KEYS.reusableComponents);

        if (!cancelled) {
          if (storedProject.found) {
            const hydratedProject = prepareLoadedProject(storedProject.value);
            setProject(hydratedProject);
            setBrief(hydratedProject.brief ?? "");
          } else if (legacyProject.found) {
            const hydratedProject = prepareLoadedProject(legacyProject.value);
            setProject(hydratedProject);
            setBrief(hydratedProject.brief ?? "");
          }

          if (storedImportedAssets.found) {
            setImportedAssets(Array.isArray(storedImportedAssets.value) ? storedImportedAssets.value : []);
          }

          if (storedRecoveryDraft.found) {
            setRecoveryDraft(storedRecoveryDraft.value);
          }

          if (storedProjectSnapshots.found) {
            setProjectSnapshots(Array.isArray(storedProjectSnapshots.value) ? storedProjectSnapshots.value : []);
          }

          if (storedReusableComponents.found) {
            setReusableComponents(
              Array.isArray(storedReusableComponents.value) ? storedReusableComponents.value : [],
            );
          }
        }

        const migrations = [];

        if (!storedProject.found && legacyProject.found) {
          migrations.push(saveWorkspaceState(WORKSPACE_STATE_KEYS.project, legacyProject.value));
        }
        if (!storedImportedAssets.found && legacyImportedAssets.found) {
          migrations.push(
            saveWorkspaceState(WORKSPACE_STATE_KEYS.importedAssets, legacyImportedAssets.value),
          );
        }
        if (!storedRecoveryDraft.found && legacyRecoveryDraft.found) {
          migrations.push(saveWorkspaceState(WORKSPACE_STATE_KEYS.recoveryDraft, legacyRecoveryDraft.value));
        }
        if (!storedProjectSnapshots.found && legacyProjectSnapshots.found) {
          migrations.push(
            saveWorkspaceState(WORKSPACE_STATE_KEYS.projectSnapshots, legacyProjectSnapshots.value),
          );
        }
        if (!storedReusableComponents.found && legacyReusableComponents.found) {
          migrations.push(
            saveWorkspaceState(WORKSPACE_STATE_KEYS.reusableComponents, legacyReusableComponents.value),
          );
        }

        await Promise.all(migrations);

        [
          STORAGE_KEYS.project,
          STORAGE_KEYS.importedAssets,
          STORAGE_KEYS.recoveryDraft,
          STORAGE_KEYS.projectSnapshots,
          STORAGE_KEYS.reusableComponents,
        ].forEach((key) => safeRemoveStoredValue(storage, key));

        if (!cancelled) {
          setPersistenceMessage("");
          persistenceMessageRef.current = "";
        }
      } catch {
        if (!cancelled) {
          reportPersistenceIssue(
            "Local persistence is partially unavailable. Your current edits still work, but large imports may not survive a refresh.",
          );
        }
      } finally {
        if (!cancelled) {
          setPersistenceReady(true);
        }
      }
    }

    hydrateWorkspace();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    if (!persistenceReady) {
      return;
    }

    const searchParams = new URLSearchParams(window.location.search);
    const exampleId = searchParams.get("example");
    const focus = searchParams.get("focus");

    if (exampleId) {
      const example = EXAMPLE_PROJECTS.find((item) => item.id === exampleId);

      if (example) {
        clearProjectFileSessionOrigin();
        replaceProjectWorkspace(example.project, {
          fileName: `${example.id}.helixcanvas.json`,
        });
        setBrief(example.brief);
      }
    }

    if (focus === "workspace") {
      window.setTimeout(() => {
        window.scrollTo({ top: 420, behavior: "auto" });
      }, 120);
    }
  }, [persistenceReady]);

  useEffect(() => {
    fetchAiHealth()
      .then((payload) => {
        setAiStatus({
          checking: false,
          configured: Boolean(payload.configured),
          model: payload.model ?? "",
          imageModel: payload.imageModel ?? "",
          error: "",
        });
      })
      .catch((error) => {
        setAiStatus({
          checking: false,
          configured: false,
          model: "",
          imageModel: "",
          error: error instanceof Error ? error.message : "AI service unavailable.",
        });
      });
  }, []);

  useEffect(() => {
    writeSessionString(SESSION_KEYS.openAiApiKey, userOpenAiApiKey.trim());
  }, [userOpenAiApiKey]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    persistWorkspaceValue(WORKSPACE_STATE_KEYS.project, STORAGE_KEYS.project, project).catch(() => {
      reportPersistenceIssue(
        "Could not persist the current project locally. Keep an exported project copy until storage is available again.",
      );
    });
  }, [persistenceReady, project]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    persistWorkspaceValue(
      WORKSPACE_STATE_KEYS.importedAssets,
      STORAGE_KEYS.importedAssets,
      importedAssets,
    ).catch(() => {
      reportPersistenceIssue(
        "Could not persist imported assets locally. Re-exported copies may be safer until storage recovers.",
      );
    });
  }, [importedAssets, persistenceReady]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    const result = safeWriteStoredJson(window.localStorage, STORAGE_KEYS.favoriteAssets, favoriteAssetIds);

    if (!result.ok) {
      reportPersistenceIssue("Could not persist saved assets locally.");
    }
  }, [favoriteAssetIds, persistenceReady]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    const result = safeWriteStoredJson(window.localStorage, STORAGE_KEYS.recentAssets, recentAssetIds);

    if (!result.ok) {
      reportPersistenceIssue("Could not persist recent assets locally.");
    }
  }, [persistenceReady, recentAssetIds]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    const result = safeWriteStoredJson(window.localStorage, STORAGE_KEYS.projectMeta, {
      fileName: projectFileName,
      savedUpdatedAt: savedProjectUpdatedAt,
    });

    if (!result.ok) {
      reportPersistenceIssue("Could not persist local project metadata.");
    }
  }, [persistenceReady, projectFileName, savedProjectUpdatedAt]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    if (!recoveryDraft) {
      clearWorkspaceValue(WORKSPACE_STATE_KEYS.recoveryDraft, STORAGE_KEYS.recoveryDraft).catch(() => {
        reportPersistenceIssue("Could not clear the recovery draft from local storage.");
      });
      return;
    }

    persistWorkspaceValue(
      WORKSPACE_STATE_KEYS.recoveryDraft,
      STORAGE_KEYS.recoveryDraft,
      recoveryDraft,
    ).catch(() => {
      reportPersistenceIssue("Could not persist the recovery draft locally.");
    });
  }, [persistenceReady, recoveryDraft]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    persistWorkspaceValue(
      WORKSPACE_STATE_KEYS.projectSnapshots,
      STORAGE_KEYS.projectSnapshots,
      projectSnapshots,
    ).catch(() => {
      reportPersistenceIssue("Could not persist local snapshots.");
    });
  }, [persistenceReady, projectSnapshots]);

  useEffect(() => {
    if (!persistenceReady) {
      return;
    }

    persistWorkspaceValue(
      WORKSPACE_STATE_KEYS.reusableComponents,
      STORAGE_KEYS.reusableComponents,
      reusableComponents,
    ).catch(() => {
      reportPersistenceIssue("Could not persist reusable components locally.");
    });
  }, [persistenceReady, reusableComponents]);

  useEffect(() => {
    if (!notice) {
      return undefined;
    }

    const timer = window.setTimeout(() => setNotice(""), 2800);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    function handleOnline() {
      setOnline(true);
    }

    function handleOffline() {
      setOnline(false);
    }

    function handleBeforeInstallPrompt(event) {
      event.preventDefault();
      setInstallPromptEvent(event);
    }

    function handleAppInstalled() {
      setInstallPromptEvent(null);
      setNotice("HelixCanvas installed");
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    if (!commandPaletteOpen) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      commandPaletteInputRef.current?.focus();
      commandPaletteInputRef.current?.select();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [commandPaletteOpen]);

  useEffect(() => {
    const unifiedLibrary = [...importedAssets, ...library];

    if (!aiPlan?.assetQueries?.length) {
      setAiSuggestions([]);
      return;
    }

    setAiSuggestions(buildAiSuggestions(aiPlan.assetQueries, unifiedLibrary));
  }, [aiPlan, importedAssets, library]);

  useEffect(() => {
    if (!dragState) {
      return undefined;
    }

    function updateDrag(event) {
      const board = boardRef.current;

      if (!board) {
        return;
      }

      const rect = board.getBoundingClientRect();
      const x = (event.clientX - rect.left) / zoom;
      const y = (event.clientY - rect.top) / zoom;

      if (dragState.kind === "nodes") {
        const deltaX = x - dragState.startPoint.x;
        const deltaY = y - dragState.startPoint.y;
        const baseMoveX = snapToGrid ? Math.round(deltaX / GRID_SIZE) * GRID_SIZE : deltaX;
        const baseMoveY = snapToGrid ? Math.round(deltaY / GRID_SIZE) * GRID_SIZE : deltaY;
        const guideState = findAlignmentGuides(
          project.nodes,
          dragState.ids,
          dragState.originPositions,
          baseMoveX,
          baseMoveY,
        );

        setDragState((currentState) =>
          currentState?.kind === "nodes"
            ? {
                ...currentState,
                guides: guideState.guides,
              }
            : currentState,
        );

        setProject((current) => {
          const selectedIdSet = new Set(dragState.ids);
          const moveX = guideState.adjustedDeltaX;
          const moveY = guideState.adjustedDeltaY;
          let changed = false;

          const nodes = current.nodes.map((item) => {
            if (!selectedIdSet.has(item.id)) {
              return item;
            }

            const origin = dragState.originPositions[item.id];

            if (!origin) {
              return item;
            }

            const nextX = Math.max(0, origin.x + moveX);
            const nextY = Math.max(0, origin.y + moveY);

            if (nextX === item.x && nextY === item.y) {
              return item;
            }

            changed = true;
            return {
              ...item,
              x: nextX,
              y: nextY,
            };
          });
          const connectors = translateConnectorsBy(
            current.connectors,
            dragState.connectorIds,
            dragState.originConnectors,
            moveX,
            moveY,
          );
          const connectorsChanged = connectors.some((connector, index) => connector !== current.connectors[index]);

          if (!changed && !connectorsChanged) {
            return current;
          }

          if (!dragHistoryCapturedRef.current) {
            historyRef.current = pushHistoryState(historyRef.current, current);
            dragHistoryCapturedRef.current = true;
            setHistoryVersion((value) => value + 1);
          }

          return {
            ...current,
            nodes,
            connectors,
            updatedAt: new Date().toISOString(),
          };
        });
      }

      if (dragState.kind === "transform") {
        const point = { x, y };

        setProject((current) => {
          const transformOptions =
            dragState.mode === "rotate"
              ? { snapDegrees: event.shiftKey ? 15 : null }
              : {
                  preserveAspect: dragState.preserveAspect || event.shiftKey,
                  snapToGrid,
                  gridSize: GRID_SIZE,
                };
          const nodes =
            dragState.mode === "rotate"
              ? rotateSelectedNodes(
                  current.nodes,
                  dragState.ids,
                  dragState.originNodes,
                  dragState.originBounds,
                  dragState.startPoint,
                  point,
                  transformOptions,
                )
              : resizeSelectedNodes(
                  current.nodes,
                  dragState.ids,
                  dragState.originNodes,
                  dragState.originBounds,
                  dragState.handle,
                  point,
                  transformOptions,
                );
          const connectors =
            dragState.mode === "rotate"
              ? rotateConnectors(
                  current.connectors,
                  dragState.connectorIds,
                  dragState.originConnectors,
                  dragState.originBounds,
                  dragState.startPoint,
                  point,
                  transformOptions,
                )
              : resizeConnectors(
                  current.connectors,
                  dragState.connectorIds,
                  dragState.originConnectors,
                  dragState.originBounds,
                  dragState.handle,
                  point,
                  transformOptions,
                );
          const changed = nodes.some((node, index) => node !== current.nodes[index]);
          const connectorsChanged = connectors.some((connector, index) => connector !== current.connectors[index]);

          if (!changed && !connectorsChanged) {
            return current;
          }

          if (!dragHistoryCapturedRef.current) {
            historyRef.current = pushHistoryState(historyRef.current, current);
            dragHistoryCapturedRef.current = true;
            setHistoryVersion((value) => value + 1);
          }

          return {
            ...current,
            nodes,
            connectors,
            updatedAt: new Date().toISOString(),
          };
        });
      }

      if (dragState.kind === "marquee") {
        const nextPoint = { x, y };
        const nextRect = getMarqueeRect(dragState.startPoint, nextPoint);
        const ids = getMarqueeSelectionIds(project.nodes, nextRect);
        const nextIds = dragState.baseSelectionIds.length
          ? [...dragState.baseSelectionIds, ...ids]
          : ids;

        setDragState((currentState) =>
          currentState?.kind === "marquee"
            ? {
                ...currentState,
                currentPoint: nextPoint,
              }
            : currentState,
        );
        setSelection(createNodeSelection(nextIds));
      }

      if (dragState.kind === "connector") {
        setProject((current) => {
          const connector = current.connectors.find((item) => item.id === dragState.id);

          if (!connector) {
            return current;
          }

          const nextHandle = {
            x: snapValue(x, snapToGrid),
            y: snapValue(y, snapToGrid),
          };
          const anchorKey = `${dragState.handle}Anchor`;
          const nextAnchor = event.altKey
            ? null
            : findNearestNodeAnchor(nextHandle, current.nodes, {
                threshold: CONNECTOR_TRANSFORM_PADDING + 20,
              });
          const nextPoint = nextAnchor?.point ?? nextHandle;
          const currentHandle = connector[dragState.handle];
          const currentAnchor = connector[anchorKey];

          if (
            nextPoint.x === currentHandle.x &&
            nextPoint.y === currentHandle.y &&
            (currentAnchor?.nodeId ?? null) === (nextAnchor?.nodeId ?? null) &&
            (currentAnchor?.side ?? null) === (nextAnchor?.side ?? null)
          ) {
            return current;
          }

          if (!dragHistoryCapturedRef.current) {
            historyRef.current = pushHistoryState(historyRef.current, current);
            dragHistoryCapturedRef.current = true;
            setHistoryVersion((value) => value + 1);
          }

          return {
            ...current,
            connectors: current.connectors.map((item) =>
              item.id === dragState.id
                ? {
                    ...item,
                    [dragState.handle]: nextPoint,
                    [anchorKey]: nextAnchor
                      ? {
                          nodeId: nextAnchor.nodeId,
                          side: nextAnchor.side,
                        }
                      : null,
                  }
                : item,
            ),
            updatedAt: new Date().toISOString(),
          };
        });
      }

      if (dragState.kind === "connector-curve") {
        setProject((current) => {
          const connector = current.connectors.find((item) => item.id === dragState.id);

          if (!connector) {
            return current;
          }

          const resolvedConnector = resolveConnectorAnchors(connector, current.nodes);
          const rawBend = getConnectorCurveBendFromPoint(resolvedConnector, { x, y });
          const nextBend = event.shiftKey ? Math.round(rawBend / 10) * 10 : rawBend;

          if ((connector.route ?? "straight") === "curve" && connector.curveBend === nextBend) {
            return current;
          }

          if (!dragHistoryCapturedRef.current) {
            historyRef.current = pushHistoryState(historyRef.current, current);
            dragHistoryCapturedRef.current = true;
            setHistoryVersion((value) => value + 1);
          }

          return {
            ...current,
            connectors: current.connectors.map((item) =>
              item.id === dragState.id
                ? {
                    ...item,
                    route: "curve",
                    curveBend: nextBend,
                  }
                : item,
            ),
            updatedAt: new Date().toISOString(),
          };
        });
      }
    }

    function stopDrag() {
      if (dragState?.kind === "marquee") {
        const rect = getMarqueeRect(dragState.startPoint, dragState.currentPoint);
        const isClick = rect.width < 4 && rect.height < 4;

        if (isClick) {
          setSelection(createNodeSelection(dragState.baseSelectionIds));
        }
      }

      dragHistoryCapturedRef.current = false;
      setDragState(null);
    }

    window.addEventListener("pointermove", updateDrag);
    window.addEventListener("pointerup", stopDrag);

    return () => {
      window.removeEventListener("pointermove", updateDrag);
      window.removeEventListener("pointerup", stopDrag);
    };
  }, [dragState, project.nodes, snapToGrid, zoom]);

  const unifiedLibrary = [...importedAssets, ...library];
  const totalCounts = summarizeCounts(unifiedLibrary);
  const packOptions = [{ id: "all", title: "All packs" }, ...libraryPacks];
  const usedAssetIds = [
    ...new Set(
      project.nodes
        .filter((node) => node.type === "asset" && node.assetId)
        .map((node) => node.assetId),
    ),
  ];
  const categories = [
    "all",
    ...[...new Set(unifiedLibrary.map((item) => item.categoryLabel))].sort(),
  ];
  const filteredLibrary = sortLibraryAssets(
    unifiedLibrary.filter((asset) => {
      const matchesSource = sourceFilter === "all" || asset.sourceBucket === sourceFilter;
      const matchesPack = packFilter === "all" || asset.packId === packFilter;
      const matchesCategory = categoryFilter === "all" || asset.categoryLabel === categoryFilter;
      const matchesQuery = !deferredQuery || matchesAssetSearchQuery(asset, deferredQuery);

      return matchesSource && matchesPack && matchesCategory && matchesQuery;
    }),
    {
      sortMode,
      favoriteAssetIds,
      recentAssetIds,
      usedAssetIds,
    },
  );
  const relatedSearchQueries = buildRelatedSearchQueries(libraryQuery);
  const activeTheme = FIGURE_THEMES.find((theme) => theme.id === project.palette?.themeId) ?? null;
  const selectedFigureFlow =
    FIGURE_FLOWS.find((flow) => flow.id === selectedFigureFlowId) ?? FIGURE_FLOWS[0] ?? null;
  const selectedFigureFlowAnswers = selectedFigureFlow
    ? figureFlowAnswers[selectedFigureFlow.id] ?? createFigureFlowDefaultAnswers(selectedFigureFlow)
    : {};
  const selectedFigureFlowResult =
    selectedFigureFlow && figureFlowResult?.flowId === selectedFigureFlow.id ? figureFlowResult : null;
  const selectedFigureFlowExample =
    selectedFigureFlow?.exampleId
      ? EXAMPLE_PROJECTS.find((item) => item.id === selectedFigureFlow.exampleId) ?? null
      : null;
  const starterTemplateExamples = Object.fromEntries(
    STARTER_TEMPLATES.map((starterTemplate) => [
      starterTemplate.id,
      starterTemplate.exampleId
        ? EXAMPLE_PROJECTS.find((item) => item.id === starterTemplate.exampleId) ?? null
        : null,
    ]),
  );

  const selectedNodes = getSelectedNodes(project, selection);
  const selectedNodeIds = selectedNodes.map((node) => node.id);
  const selectedNode = selectedNodes.length === 1 ? selectedNodes[0] : null;
  const selectedConnector =
    selection?.kind === "connector"
      ? project.connectors.find((connector) => connector.id === selection.id) ?? null
      : null;
  const selectedResolvedConnector = selectedConnector
    ? resolveConnectorAnchors(selectedConnector, project.nodes)
    : null;
  const selectedComment =
    selection?.kind === "comment"
      ? project.comments.find((comment) => comment.id === selection.id) ?? null
      : null;
  const hasNodeSelection = selectedNodes.length > 0;
  const hasLockedSelectedNodes = selectedNodes.some((node) => node.locked);
  const allSelectedNodesHidden = hasNodeSelection && selectedNodes.every((node) => node.hidden);
  const allSelectedNodesLocked = hasNodeSelection && selectedNodes.every((node) => node.locked);
  const sharedGroupId =
    hasNodeSelection &&
    selectedNodes.every((node) => node.groupId) &&
    new Set(selectedNodes.map((node) => node.groupId)).size === 1
      ? selectedNodes[0].groupId
      : null;
  const sharedGroupNodeIds = sharedGroupId
    ? project.nodes.filter((node) => node.groupId === sharedGroupId).map((node) => node.id)
    : [];
  const isWholeGroupSelected =
    sharedGroupId &&
    sharedGroupNodeIds.length === selectedNodeIds.length &&
    sharedGroupNodeIds.every((id) => selectedNodeIds.includes(id));
  const groupBadge = sharedGroupId ? describeGroup(sharedGroupId, sharedGroupNodeIds.length) : "";
  const selectionLabel = selectedNode
    ? selectedNode.title ?? selectedNode.text
    : hasNodeSelection
      ? groupBadge || `${selectedNodes.length} layers`
      : selectedComment
        ? `Review note · ${selectedComment.author}`
      : selectedConnector
        ? "Connector"
        : "Nothing selected";
  const marqueeRect = dragState?.kind === "marquee"
    ? getMarqueeRect(dragState.startPoint, dragState.currentPoint)
    : null;
  const dragGuides = dragState?.kind === "nodes" ? dragState.guides ?? [] : [];
  const selectionTransformBox = hasNodeSelection ? getCombinedNodeBounds(selectedNodes) : null;
  const canUndo = historyRef.current.past.length > 0;
  const canRedo = historyRef.current.future.length > 0;
  const openCommentCount = countOpenReviewComments(project.comments ?? []);
  const positionedComments = (project.comments ?? []).map((comment) => ({
    comment,
    position: resolveReviewCommentPosition(comment, project.nodes),
  }));
  const favoriteAssets = favoriteAssetIds
    .map((id) => unifiedLibrary.find((asset) => asset.id === id))
    .filter(Boolean)
    .slice(0, 6);
  const recentAssets = recentAssetIds
    .map((id) => unifiedLibrary.find((asset) => asset.id === id))
    .filter(Boolean)
    .slice(0, 6);
  const projectFileLabel = projectFileName || suggestProjectFilename(project.name);
  const hasUnsavedChanges = savedProjectUpdatedAt !== project.updatedAt;
  const compareSnapshot = projectSnapshots.find((snapshot) => snapshot.id === compareSnapshotId) ?? null;
  const snapshotComparison = compareSnapshot?.project
    ? compareProjects(project, compareSnapshot.project)
    : null;
  const selectedExportPreset = getExportPreset(exportPresetId);
  const visualQuality = scoreVisualQuality(project);
  const activeVisualPreset =
    VISUAL_QUALITY_PRESETS.find((preset) => preset.id === project.palette?.visualPresetId) ?? null;
  const selectedVisualPreset =
    VISUAL_QUALITY_PRESETS.find((preset) => preset.id === selectedVisualPresetId) ??
    VISUAL_QUALITY_PRESETS[0];
  const recommendedVisualPreset =
    VISUAL_QUALITY_PRESETS.find((preset) => preset.id === visualQuality.recommendedPresetId) ??
    selectedVisualPreset;
  const visualPolishActions = buildVisualPolishActions(project, visualQuality);
  const hasUserOpenAiApiKey = Boolean(userOpenAiApiKey.trim());
  const aiConfigured = Boolean(aiStatus.configured || hasUserOpenAiApiKey);
  const aiCredentialLabel = hasUserOpenAiApiKey
    ? maskApiKey(userOpenAiApiKey)
    : aiStatus.configured
      ? "Server key"
      : "No key";
  const aiCredentialDetail = hasUserOpenAiApiKey
    ? "Using your session key for local AI requests. It is not saved in projects or exports."
    : aiStatus.configured
      ? "Using the server OPENAI_API_KEY; no browser key is needed."
      : "Paste your own API key for this session, or set OPENAI_API_KEY before starting the local server.";
  const imagePromptReadiness = scoreImagePrompt(aiImagePrompt);
  const filteredComments = positionedComments.filter(({ comment }) =>
    reviewFilter === "open"
      ? comment.status !== "resolved"
      : reviewFilter === "resolved"
        ? comment.status === "resolved"
        : true,
  );

  function applyProjectChange(updater, options = {}) {
    const { selection: nextSelection, notice: noticeMessage } = options;

    setProject((current) => {
      const nextProject = typeof updater === "function" ? updater(current) : updater;

      if (!nextProject || nextProject === current) {
        return current;
      }

      historyRef.current = pushHistoryState(historyRef.current, current);
      setHistoryVersion((value) => value + 1);

      return {
        ...nextProject,
        updatedAt: new Date().toISOString(),
      };
    });

    if (nextSelection !== undefined) {
      setSelection(nextSelection);
    }

    if (noticeMessage) {
      setNotice(noticeMessage);
    }
  }

  function stageRecoveryDraft(reason) {
    setRecoveryDraft({
      reason,
      capturedAt: new Date().toISOString(),
      fileName: projectFileName,
      savedUpdatedAt: savedProjectUpdatedAt,
      project,
    });
  }

  function replaceProjectWorkspace(nextProject, options = {}) {
    const preparedProject = prepareLoadedProject(nextProject);
    const {
      fileName = "",
      savedUpdatedAt: savedAt = preparedProject.updatedAt,
      notice: noticeMessage = "",
      stageReason = "",
    } = options;

    if (stageReason) {
      stageRecoveryDraft(stageReason);
    }

    historyRef.current = createHistoryState();
    setHistoryVersion((value) => value + 1);
    setProject(preparedProject);
    setSelection(null);
    setBrief(preparedProject.brief ?? "");
    setAiPlan(null);
    setAiCritique(null);
    setAiSuggestions([]);
    setProjectFileName(fileName);
    setSavedProjectUpdatedAt(savedAt);

    if (noticeMessage) {
      setNotice(noticeMessage);
    }
  }

  function restoreRecoveryDraft() {
    if (!recoveryDraft?.project) {
      setNotice("No recovery draft is available");
      return;
    }

    replaceProjectWorkspace(recoveryDraft.project, {
      fileName: recoveryDraft.fileName ?? "",
      savedUpdatedAt: recoveryDraft.savedUpdatedAt ?? null,
      notice: "Restored recovery draft",
    });
  }

  function clearRecoveryDraft() {
    setRecoveryDraft(null);
    setNotice("Cleared recovery draft");
  }

  function saveProjectSnapshot(options = {}) {
    const snapshot = createProjectSnapshot(project, {
      label: options.label ?? snapshotLabel,
      fileName: projectFileName,
      savedUpdatedAt: savedProjectUpdatedAt,
    });

    setProjectSnapshots((current) => pushProjectSnapshot(current, snapshot));
    setSnapshotLabel("");
    setNotice(`Saved snapshot: ${snapshot.label}`);
  }

  function restoreProjectSnapshot(snapshot) {
    if (!snapshot?.project) {
      setNotice("That snapshot is no longer available");
      return;
    }

    clearProjectFileSessionOrigin();
    replaceProjectWorkspace(snapshot.project, {
      fileName: snapshot.fileName ?? "",
      savedUpdatedAt: snapshot.savedUpdatedAt ?? null,
      notice: `Restored snapshot: ${snapshot.label}`,
      stageReason: `Restored snapshot ${snapshot.label}`,
    });
  }

  function branchProject(sourceProject, options = {}) {
    const baseName = sourceProject?.name || "HelixCanvas figure";
    const suffix = options.suffix?.trim() || "Variant";
    const branchedProject = {
      ...sourceProject,
      id: createId("project"),
      name: `${baseName} · ${suffix}`,
      updatedAt: new Date().toISOString(),
    };

    clearProjectFileSessionOrigin();
    replaceProjectWorkspace(branchedProject, {
      fileName: "",
      savedUpdatedAt: null,
      notice: options.notice ?? `Branched ${baseName}`,
      stageReason: options.stageReason ?? `Created branch from ${baseName}`,
    });
    setProjectFileName("");
    setSavedProjectUpdatedAt(null);
  }

  function branchFromCurrentProject() {
    branchProject(project, {
      suffix: "Branch",
      notice: "Created a branched figure workspace",
      stageReason: "Created a branch from the current workspace",
    });
  }

  function branchFromSnapshot(snapshot) {
    if (!snapshot?.project) {
      setNotice("That snapshot is no longer available");
      return;
    }

    branchProject(snapshot.project, {
      suffix: "Branch",
      notice: `Branched from snapshot: ${snapshot.label}`,
      stageReason: `Branched from snapshot ${snapshot.label}`,
    });
  }

  function deleteProjectSnapshot(snapshotId) {
    setProjectSnapshots((current) => removeProjectSnapshot(current, snapshotId));
    setCompareSnapshotId((current) => (current === snapshotId ? "" : current));
    setNotice("Deleted snapshot");
  }

  function saveSelectionAsReusableComponent() {
    if (!hasNodeSelection) {
      setNotice("Select layers first, then save them as a reusable component");
      return;
    }

    const component = createReusableComponent(selectedNodes, {
      label: componentLabel,
    });

    setReusableComponents((current) => pushReusableComponent(current, component));
    setComponentLabel("");
    setNotice(`Saved reusable component: ${component.label}`);
  }

  function insertReusableComponent(component) {
    const position = {
      x: 140 + project.nodes.length * 10,
      y: 140 + project.nodes.length * 8,
    };
    const nodes = instantiateReusableComponent(component, {
      createId,
      position,
    }).map(withNodeState);

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, ...nodes],
      }),
      {
        selection: createNodeSelection(nodes.map((node) => node.id)),
        notice: `Inserted component: ${component.label}`,
      },
    );
  }

  function deleteReusableComponent(componentId) {
    setReusableComponents((current) => removeReusableComponent(current, componentId));
    setNotice("Deleted reusable component");
  }

  function addAnnotationBlock(kind) {
    const position = {
      x: 180 + project.nodes.length * 10,
      y: 140 + project.nodes.length * 8,
    };
    const nodes =
      kind === "callout"
        ? createCalloutAnnotation(position)
        : kind === "legend"
          ? createLegendAnnotation(position)
          : createScaleBarAnnotation(position);

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, ...nodes],
      }),
      {
        selection: createNodeSelection(nodes.map((node) => node.id)),
        notice:
          kind === "callout"
            ? "Added callout block"
            : kind === "legend"
              ? "Added legend block"
              : "Added scale bar",
      },
    );
  }

  function addReviewComment(options = {}) {
    const linkedNode = options.nodeId
      ? project.nodes.find((node) => node.id === options.nodeId) ?? null
      : options.attachToSelection
        ? selectedNodes[0] ?? null
        : null;
    const linkedNodeBounds = linkedNode ? getNodeBounds(linkedNode) : null;
    const position = {
      x: options.x ?? (linkedNodeBounds ? linkedNodeBounds.right - 16 : 140 + project.comments.length * 18),
      y: options.y ?? (linkedNodeBounds ? Math.max(24, linkedNodeBounds.top - 16) : 140 + project.comments.length * 18),
    };
    const comment = createReviewComment({
      id: createId("comment"),
      body:
        options.body ??
        (linkedNode
          ? `Review ${linkedNode.title ?? linkedNode.text ?? "this layer"} and tighten the explanation.`
          : "Add a review note for this figure."),
      author: options.author ?? "Reviewer",
      nodeId: linkedNode?.id ?? null,
      x: position.x,
      y: position.y,
    });

    applyProjectChange(
      (current) => ({
        ...current,
        comments: [...(current.comments ?? []), comment],
      }),
      {
        selection: { kind: "comment", id: comment.id },
        notice: linkedNode ? "Added a pinned comment on the selected layer" : "Added a board review note",
      },
    );
  }

  function addCommentOnSelection() {
    if (!hasNodeSelection) {
      setNotice("Select a layer first, or add a board note instead");
      return;
    }

    addReviewComment({ attachToSelection: true });
  }

  function addBoardComment() {
    addReviewComment({
      x: project.board.width - 220,
      y: 104 + project.comments.length * 24,
    });
  }

  function focusReviewComment(commentId) {
    setSelection({ kind: "comment", id: commentId });
  }

  function updateSelectedComment(patch) {
    if (!selectedComment) {
      return;
    }

    applyProjectChange((current) => ({
      ...current,
      comments: (current.comments ?? []).map((comment) =>
        comment.id === selectedComment.id
          ? normalizeReviewComment({
              ...comment,
              ...patch,
              updatedAt: new Date().toISOString(),
            })
          : comment,
      ),
    }));
  }

  function toggleReviewCommentStatus(commentId) {
    const comment = (project.comments ?? []).find((item) => item.id === commentId);

    if (!comment) {
      return;
    }

    applyProjectChange((current) => ({
      ...current,
      comments: (current.comments ?? []).map((item) =>
        item.id === commentId
          ? normalizeReviewComment({
              ...item,
              status: item.status === "resolved" ? "open" : "resolved",
              updatedAt: new Date().toISOString(),
            })
          : item,
      ),
    }));
  }

  function deleteReviewComment(commentId) {
    applyProjectChange(
      (current) => ({
        ...current,
        comments: (current.comments ?? []).filter((comment) => comment.id !== commentId),
      }),
      {
        selection: selection?.kind === "comment" && selection.id === commentId ? null : selection,
        notice: "Deleted review comment",
      },
    );
  }

  function openCommandPalette(seed = "") {
    setCommandPaletteQuery(seed);
    setCommandPaletteIndex(0);
    setCommandPaletteOpen(true);
  }

  function closeCommandPalette() {
    setCommandPaletteOpen(false);
    setCommandPaletteQuery("");
    setCommandPaletteIndex(0);
  }

  async function promptInstallApp() {
    if (!installPromptEvent) {
      setNotice("Install prompt is not available in this browser yet");
      return;
    }

    setInstallBusy(true);

    try {
      await installPromptEvent.prompt();
      await installPromptEvent.userChoice.catch(() => null);
      setInstallPromptEvent(null);
      setNotice("Install prompt opened");
    } finally {
      setInstallBusy(false);
    }
  }

  function focusStarterKit(starterKit) {
    setBrief(starterKit.brief);
    setLibraryQuery(starterKit.focusQuery);
    setSourceFilter(starterKit.preferredSourceBucket ?? "all");
    setPackFilter("all");
    setCategoryFilter("all");
    setNotice(`Focused the library on ${starterKit.title}`);
  }

  function getScientificBuilderInsertOptions(builderId) {
    return {
      ...getScientificBuilderDefaultOptions(builderId),
      ...(scientificBuilderOptions[builderId] ?? {}),
    };
  }

  function updateScientificBuilderOption(builderId, patch) {
    setScientificBuilderOptions((current) => ({
      ...current,
      [builderId]: {
        ...getScientificBuilderDefaultOptions(builderId),
        ...(current[builderId] ?? {}),
        ...patch,
      },
    }));
  }

  function loadStarterTemplate(starterTemplate) {
    if (starterTemplate.presetId) {
      const preset = DOMAIN_PRESETS.find((item) => item.id === starterTemplate.presetId);

      if (preset) {
        loadDomainPreset(preset);
        return;
      }
    }

    if (starterTemplate.templateId) {
      const template = TEMPLATES.find((item) => item.id === starterTemplate.templateId);

      if (!template) {
        setNotice("That starter template is not available");
        return;
      }

      setLibraryQuery(starterTemplate.focusQuery ?? "");
      setSourceFilter("all");
      setPackFilter("all");
      setCategoryFilter("all");
      applyTemplate(template);
      setNotice(`Loaded starter: ${starterTemplate.title}`);
    }
  }

  function loadStarterTemplateExample(starterTemplate) {
    const example = starterTemplate.exampleId
      ? EXAMPLE_PROJECTS.find((item) => item.id === starterTemplate.exampleId)
      : null;

    if (example) {
      loadExampleProject(example);
      return;
    }

    loadStarterTemplate(starterTemplate);
  }

  function applyStarterKit(starterKit) {
    const template =
      TEMPLATES.find((item) => item.id === starterKit.templateId) ?? TEMPLATES[0];

    setBrief(starterKit.brief);
    setLibraryQuery(starterKit.focusQuery);
    setSourceFilter(starterKit.preferredSourceBucket ?? "all");
    setPackFilter("all");
    setCategoryFilter("all");
    applyTemplate(template);
    setNotice(`Loaded starter kit: ${starterKit.title}`);
  }

  function loadStarterKitExample(starterKit) {
    const example = EXAMPLE_PROJECTS.find((item) => item.id === starterKit.exampleId);

    if (!example) {
      applyStarterKit(starterKit);
      return;
    }

    loadExampleProject(example);
  }

  function selectFigureFlow(flow) {
    setSelectedFigureFlowId(flow.id);
  }

  function updateFigureFlowAnswer(flowId, fieldId, value) {
    setFigureFlowAnswers((current) => ({
      ...current,
      [flowId]: {
        ...(current[flowId] ?? createFigureFlowDefaultAnswers(flowId)),
        [fieldId]: value,
      },
    }));
  }

  function resetFigureFlowAnswers(flowId) {
    setFigureFlowAnswers((current) => ({
      ...current,
      [flowId]: createFigureFlowDefaultAnswers(flowId),
    }));
    setFigureFlowResult((current) => (current?.flowId === flowId ? null : current));
    setNotice("Reset the figure flow prompts");
  }

  function applyFigureFlowFocus(flow, answers, result = null) {
    const nextBrief = result?.prompt ?? composeFigureFlowBrief(flow, answers);
    const nextQuery = result?.libraryQuery ?? flow.focusQuery;

    setBrief(nextBrief);
    setLibraryQuery(nextQuery);
    setSourceFilter(flow.preferredSourceBucket ?? "all");
    setPackFilter("all");
    setCategoryFilter("all");
  }

  function focusScientificBuilder(builder) {
    const insertOptions = getScientificBuilderInsertOptions(builder.id);
    const variant = getScientificBuilderVariant(builder, insertOptions.variantId);

    setLibraryQuery(variant.focusQuery ?? builder.focusQuery);
    setSourceFilter(builder.preferredSourceBucket ?? "all");
    setPackFilter("all");
    setCategoryFilter("all");
    setNotice(`Focused the library on ${builder.title} · ${variant.title}`);
  }

  function insertScientificBuilder(builder) {
    const insertOptions = getScientificBuilderInsertOptions(builder.id);
    const position = {
      x: Math.max(40, 92 + (project.nodes.length % 4) * 44),
      y: Math.max(60, 118 + (project.nodes.length % 5) * 36),
    };
    const scene = createScientificBuilderScene(builder, {
      createId,
      palette: project.palette,
      position,
      styleId: insertOptions.styleId,
      variantId: insertOptions.variantId,
    });

    focusScientificBuilder(builder);
    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, ...scene.nodes],
        connectors: [...current.connectors, ...scene.connectors],
      }),
      {
        selection: createNodeSelection(scene.nodes.map((node) => node.id)),
        notice: `Inserted ${builder.title} · ${scene.variant.title}`,
      },
    );
  }

  function applyThemeToCurrentProject(theme) {
    stageRecoveryDraft(`Applied theme ${theme.title}`);
    applyProjectChange(applyFigureTheme(project, theme), {
      selection: selection,
      notice: `Applied ${theme.title}`,
    });
  }

  function applyVisualPresetToCurrentProject(presetOrId = selectedVisualPreset) {
    const preset =
      typeof presetOrId === "string"
        ? VISUAL_QUALITY_PRESETS.find((item) => item.id === presetOrId)
        : presetOrId;

    if (!preset) {
      setNotice("That visual system is not available");
      return;
    }

    stageRecoveryDraft(`Applied visual system ${preset.title}`);
    setSelectedVisualPresetId(preset.id);
    applyProjectChange(applyVisualQualityPreset(project, preset), {
      selection,
      notice: `Applied ${preset.title} visual system`,
    });
  }

  function applyVisualPresetToSelection(presetOrId = selectedVisualPreset) {
    if (!hasNodeSelection) {
      applyVisualPresetToCurrentProject(presetOrId);
      return;
    }

    const preset =
      typeof presetOrId === "string"
        ? VISUAL_QUALITY_PRESETS.find((item) => item.id === presetOrId)
        : presetOrId;

    if (!preset) {
      setNotice("That visual system is not available");
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before polishing them");
      return;
    }

    stageRecoveryDraft(`Polished selection with ${preset.title}`);
    setSelectedVisualPresetId(preset.id);
    applyProjectChange(
      (current) =>
        applyVisualQualityPreset(current, preset, {
          nodeIds: selectedNodeIds,
        }),
      {
        selection: createNodeSelection(selectedNodeIds),
        notice: `Polished ${selectedNodeIds.length} selected layer${selectedNodeIds.length === 1 ? "" : "s"}`,
      },
    );
  }

  function snapNodesToDesignRhythm(options = {}) {
    const targetIds = options.nodeIds ? new Set(options.nodeIds) : null;
    const label = targetIds ? "selected layers" : "visible layers";
    const snappedCount = project.nodes.filter((node) => {
      if (node.locked || node.hidden || (targetIds && !targetIds.has(node.id))) {
        return false;
      }

      const nextX = Math.round((Number(node.x) || 0) / DESIGN_RHYTHM) * DESIGN_RHYTHM;
      const nextY = Math.round((Number(node.y) || 0) / DESIGN_RHYTHM) * DESIGN_RHYTHM;
      return nextX !== node.x || nextY !== node.y;
    }).length;

    if (targetIds && hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before snapping them to rhythm");
      return;
    }

    applyProjectChange(
      (current) => {
        const nodes = current.nodes.map((node) => {
          if (node.locked || node.hidden || (targetIds && !targetIds.has(node.id))) {
            return node;
          }

          const nextX = Math.round((Number(node.x) || 0) / DESIGN_RHYTHM) * DESIGN_RHYTHM;
          const nextY = Math.round((Number(node.y) || 0) / DESIGN_RHYTHM) * DESIGN_RHYTHM;

          if (nextX === node.x && nextY === node.y) {
            return node;
          }

          return {
            ...node,
            x: nextX,
            y: nextY,
          };
        });

        return snappedCount
          ? {
              ...current,
              nodes,
            }
          : current;
      },
      {
        selection: targetIds ? createNodeSelection([...targetIds]) : selection,
        notice: snappedCount
          ? `Snapped ${snappedCount} ${label} to the 8 px design rhythm`
          : `Already on the 8 px design rhythm`,
      },
    );
  }

  function rerouteConnectorsForReadability() {
    if (!project.connectors.length) {
      setNotice("No connectors to reroute yet");
      return;
    }

    applyProjectChange(
      (current) => ({
        ...current,
        connectors: current.connectors.map((connector) => ({
          ...connector,
          route: connector.route === "straight" ? "curve" : connector.route,
          strokeWidth: Math.max(Number(connector.strokeWidth) || 0, 4),
        })),
      }),
      {
        selection,
        notice: "Clarified connector routes and weights",
      },
    );
  }

  function smartTidySelection() {
    if (selectedNodes.length < 2) {
      setNotice("Select at least two layers for smart tidy");
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before smart tidy");
      return;
    }

    const bounds = getCombinedNodeBounds(selectedNodes);
    const mode =
      selectedNodes.length >= 5
        ? "grid"
        : bounds.height > bounds.width * 1.2
          ? "column"
          : "row";

    arrangeSelection(mode);
  }

  function buildVisualDesignBrief() {
    return buildVisualAiBrief(project, visualQuality, {
      selectionLabel,
      recommendedPresetTitle: recommendedVisualPreset.title,
    });
  }

  async function copyVisualDesignBrief() {
    await copyTextValue(buildVisualDesignBrief(), "Copied visual AI design brief");
  }

  async function editVisualDesignWithAi() {
    const prompt = buildVisualDesignBrief();
    setAiEditPrompt(prompt);

    if (!aiConfigured) {
      await copyTextValue(prompt, "AI is not configured, copied the visual design brief instead");
      return;
    }

    await editWithAi(prompt);
  }

  async function runVisualPolishAction(actionId) {
    if (actionId === "snap-rhythm") {
      snapNodesToDesignRhythm(hasNodeSelection ? { nodeIds: selectedNodeIds } : {});
      return;
    }

    if (actionId === "apply-preset") {
      applyVisualPresetToCurrentProject(recommendedVisualPreset);
      return;
    }

    if (actionId === "reroute-connectors") {
      rerouteConnectorsForReadability();
      return;
    }

    if (actionId === "ai-hierarchy" || actionId === "ai-typography") {
      await editVisualDesignWithAi();
      return;
    }

    if (actionId === "review-provenance") {
      setNotice("Select imported or generated assets and review their source, license, and citation fields");
      return;
    }

    if (actionId === "export-ready") {
      applyExportPresetTarget(getExportPreset("manuscript"));
      return;
    }

    if (actionId === "focus-canvas") {
      setCanvasFocusMode(true);
    }
  }

  function loadDomainPreset(preset) {
    const result = createDomainPresetProject(preset, {
      library: unifiedLibrary,
      createId,
    });

    setSelectedFigureFlowId(result.flow.id);
    setFigureFlowAnswers((current) => ({
      ...current,
      [result.flow.id]: result.answers,
    }));
    setFigureFlowResult(result);
    setBrief(result.prompt);
    setLibraryQuery(result.libraryQuery);
    setSourceFilter(result.flow.preferredSourceBucket ?? "all");
    setPackFilter("all");
    setCategoryFilter("all");
    setScientificBuilderOptions((current) => {
      const next = { ...current };

      for (const placement of preset.builderPlacements ?? []) {
        next[placement.builderId] = {
          ...getScientificBuilderDefaultOptions(placement.builderId),
          ...(next[placement.builderId] ?? {}),
          ...(placement.variantId ? { variantId: placement.variantId } : {}),
          ...(placement.styleId ? { styleId: placement.styleId } : {}),
        };
      }

      return next;
    });
    replaceProjectWorkspace(result.project, {
      notice: `Loaded preset: ${preset.title}`,
      stageReason: `Loaded preset ${preset.title}`,
    });
  }

  function useRelatedSearchQuery(nextQuery) {
    setLibraryQuery(nextQuery);
    setNotice(`Focused the library on “${nextQuery}”`);
  }

  function loadFigureFlowExample(flow) {
    selectFigureFlow(flow);

    if (!flow.exampleId) {
      setNotice("This builder does not ship with a real example yet");
      return;
    }

    const example = EXAMPLE_PROJECTS.find((item) => item.id === flow.exampleId);

    if (!example) {
      setNotice("That example is unavailable right now");
      return;
    }

    loadExampleProject(example);
  }

  function generateFigureFlow(flow) {
    const answers = figureFlowAnswers[flow.id] ?? createFigureFlowDefaultAnswers(flow);
    const result = createFigureFlowProject(flow, answers, {
      library: unifiedLibrary,
      createId,
    });
    const matchedCount = result.matchedAssets.length;
    const missingCount = result.missingAssetQueries.length;
    const noticeMessage = missingCount
      ? `Built ${flow.title} · matched ${matchedCount} assets, ${missingCount} still worth searching`
      : `Built ${flow.title} · matched ${matchedCount} assets`;

    selectFigureFlow(flow);
    setFigureFlowResult(result);
    applyFigureFlowFocus(flow, answers, result);
    replaceProjectWorkspace(result.project, {
      notice: noticeMessage,
      stageReason: `Built ${flow.title}`,
    });
  }

  async function draftFigureFlowWithAi(flow) {
    const answers = figureFlowAnswers[flow.id] ?? createFigureFlowDefaultAnswers(flow);
    const figureFlowSeed = createFigureFlowProject(flow, answers, {
      library: unifiedLibrary,
      createId,
    });
    const figureFlowBrief = composeFigureFlowBrief(flow, answers);

    selectFigureFlow(flow);
    applyFigureFlowFocus(flow, answers, figureFlowSeed);
    setNotice(`Sending ${flow.title} to the AI copilot`);
    await draftWithAi(figureFlowBrief);
  }

  async function openProjectFromDesktop() {
    try {
      const result = await desktopBridge?.openProjectFile?.();

      if (!result || result.canceled) {
        return;
      }

      const parsed = parseProjectDocument(result.contents);
      projectFileHandleRef.current = null;
      projectFilePathRef.current = result.filePath ?? "";
      replaceProjectWorkspace(parsed.project, {
        fileName: result.fileName ?? "",
        notice: `Opened ${result.fileName ?? "project file"}`,
        stageReason: `Opened ${result.fileName ?? "project file"}`,
      });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not open that project file");
    }
  }

  function requestProjectOpen() {
    if (desktopBridge?.openProjectFile) {
      void openProjectFromDesktop();
      return;
    }

    projectImportInputRef.current?.click();
  }

  function loadExampleProject(example) {
    clearProjectFileSessionOrigin();
    replaceProjectWorkspace(example.project, {
      fileName: `${example.id}.helixcanvas.json`,
      notice: `Loaded example: ${example.title}`,
      stageReason: `Loaded example ${example.title}`,
    });
    setBrief(example.brief);
  }

  function useExampleBrief(example) {
    setBrief(example.brief);
    setNotice(`Loaded example brief for ${example.title}`);
  }

  async function saveProjectFile(options = {}) {
    const { saveAs = false } = options;
    const projectDocument = createProjectDocument(project);
    const contents = JSON.stringify(projectDocument, null, 2);
    const fallbackName = projectFileLabel;

    try {
      if (desktopBridge?.saveProjectFile) {
        const result = await desktopBridge.saveProjectFile({
          contents,
          currentPath: saveAs ? "" : projectFilePathRef.current,
          suggestedName: fallbackName,
        });

        if (!result || result.canceled) {
          return;
        }

        projectFileHandleRef.current = null;
        projectFilePathRef.current = result.filePath ?? "";
        setProjectFileName(result.fileName || fallbackName);
        setSavedProjectUpdatedAt(project.updatedAt);
        setNotice(`Saved ${result.fileName || fallbackName}`);
        return;
      }

      if ("showSaveFilePicker" in window) {
        let handle = projectFileHandleRef.current;

        if (saveAs || !handle) {
          handle = await window.showSaveFilePicker({
            suggestedName: fallbackName,
            types: [
              {
                description: "HelixCanvas project",
                accept: {
                  "application/json": [".json"],
                },
              },
            ],
          });
          projectFileHandleRef.current = handle;
          projectFilePathRef.current = "";
        }

        const writable = await handle.createWritable();
        await writable.write(contents);
        await writable.close();

        setProjectFileName(handle.name || fallbackName);
        setSavedProjectUpdatedAt(project.updatedAt);
        setNotice(`Saved ${handle.name || fallbackName}`);
        return;
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }

      setNotice(error instanceof Error ? error.message : "Could not save that project file");
      return;
    }

    downloadText(fallbackName, contents, "application/json");
    clearProjectFileSessionOrigin();
    setProjectFileName(fallbackName);
    setSavedProjectUpdatedAt(project.updatedAt);
    setNotice(`Downloaded ${fallbackName}`);
  }

  async function importProjectFromFile(event) {
    const [file] = event.target.files ?? [];

    if (!file) {
      return;
    }

    try {
      const parsed = parseProjectDocument(await file.text());
      clearProjectFileSessionOrigin();
      replaceProjectWorkspace(parsed.project, {
        fileName: file.name,
        notice: `Opened ${file.name}`,
        stageReason: `Opened ${file.name}`,
      });
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not open that project file");
    } finally {
      event.target.value = "";
    }
  }

  function getNodeInteractionIds(nodeId) {
    const node = project.nodes.find((item) => item.id === nodeId);

    if (!node) {
      return [];
    }

    if (!node.groupId) {
      return [nodeId];
    }

    const groupedIds = project.nodes
      .filter((item) => item.groupId === node.groupId)
      .map((item) => item.id);

    return groupedIds.length ? groupedIds : [nodeId];
  }

  function setNodeSelection(ids) {
    setSelection(createNodeSelection(ids));
  }

  function toggleNodeSelection(nodeId) {
    const interactionIds = getNodeInteractionIds(nodeId);

    setSelection((currentSelection) => {
      const currentIds = isNodeSelection(currentSelection) ? currentSelection.ids : [];
      const hasAllIds = interactionIds.every((id) => currentIds.includes(id));
      const nextIds = hasAllIds
        ? currentIds.filter((id) => !interactionIds.includes(id))
        : [...currentIds, ...interactionIds];
      return createNodeSelection(nextIds);
    });
  }

  function groupSelection() {
    if (selectedNodes.length < 2) {
      setNotice("Select at least two layers to group them");
      return;
    }

    if (sharedGroupId && isWholeGroupSelected) {
      setNotice("Selection is already grouped");
      return;
    }

    const nextGroupId = createId("group");

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: current.nodes.map((node) =>
          selectedNodeIds.includes(node.id)
            ? {
                ...node,
                groupId: nextGroupId,
              }
            : node,
        ),
      }),
      {
        selection: createNodeSelection(selectedNodeIds),
        notice: "Grouped selected layers",
      },
    );
  }

  function ungroupSelection() {
    if (!hasNodeSelection) {
      return;
    }

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: current.nodes.map((node) =>
          selectedNodeIds.includes(node.id)
            ? {
                ...node,
                groupId: null,
              }
            : node,
        ),
      }),
      {
        selection: createNodeSelection(selectedNodeIds),
        notice: "Ungrouped selected layers",
      },
    );
  }

  function selectSharedGroup() {
    if (!sharedGroupNodeIds.length) {
      return;
    }

    setNodeSelection(sharedGroupNodeIds);
    setNotice("Selected the full group");
  }

  function getBoardPointFromPointer(event) {
    const rect = boardRef.current?.getBoundingClientRect();

    if (!rect) {
      return null;
    }

    return {
      x: (event.clientX - rect.left) / zoom,
      y: (event.clientY - rect.top) / zoom,
    };
  }

  function startSelectionTransform(handle, event) {
    event.preventDefault();
    event.stopPropagation();

    if (!hasNodeSelection || hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before transforming them");
      return;
    }

    const point = getBoardPointFromPointer(event);
    const snapshot = createTransformOriginSnapshot(project.nodes, selectedNodeIds);

    if (!point || !snapshot.bounds) {
      return;
    }

    const connectorSnapshot = createConnectorTransformSnapshot(project.connectors, snapshot.bounds, {
      padding: CONNECTOR_TRANSFORM_PADDING,
    });

    setDragState({
      kind: "transform",
      mode: handle === "rotate" ? "rotate" : "resize",
      handle,
      ids: selectedNodeIds,
      connectorIds: connectorSnapshot.ids,
      originConnectors: connectorSnapshot.connectors,
      startPoint: point,
      originBounds: snapshot.bounds,
      originNodes: snapshot.nodes,
      preserveAspect:
        handle !== "rotate" &&
        transformAspectLocked &&
        CORNER_TRANSFORM_HANDLES.has(handle),
    });
  }

  function getSelectionGraphSnapshot() {
    const nodeSnapshot = createTransformOriginSnapshot(project.nodes, selectedNodeIds);
    const connectorSnapshot = createConnectorTransformSnapshot(project.connectors, nodeSnapshot.bounds, {
      padding: CONNECTOR_TRANSFORM_PADDING,
    });

    return {
      nodes: nodeSnapshot,
      connectors: connectorSnapshot,
    };
  }

  function applyGraphTransform(nodes, connectors, nextNotice) {
    const changed = nodes.some((node, index) => node !== project.nodes[index]);
    const nextConnectors = connectors ?? project.connectors;
    const connectorsChanged = nextConnectors.some((connector, index) => connector !== project.connectors[index]);

    if (!changed && !connectorsChanged) {
      return;
    }

    applyProjectChange(
      (current) => ({
        ...current,
        nodes,
        connectors: nextConnectors,
      }),
      {
        selection: createNodeSelection(selectedNodeIds),
        notice: nextNotice,
      },
    );
  }

  function rotateSelectionBy(degrees) {
    if (!hasNodeSelection) {
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before rotating them");
      return;
    }

    const snapshot = getSelectionGraphSnapshot();

    if (!snapshot.nodes.bounds) {
      return;
    }

    applyGraphTransform(
      rotateSelectedNodesBy(project.nodes, selectedNodeIds, degrees),
      rotateConnectorsBy(
        project.connectors,
        snapshot.connectors.ids,
        snapshot.connectors.connectors,
        snapshot.nodes.bounds,
        degrees,
      ),
      `Rotated selection ${degrees > 0 ? "+" : ""}${degrees}°`,
    );
  }

  function flipSelection(axis) {
    if (!hasNodeSelection) {
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before flipping them");
      return;
    }

    const snapshot = getSelectionGraphSnapshot();

    if (!snapshot.nodes.bounds) {
      return;
    }

    applyGraphTransform(
      flipSelectedNodes(project.nodes, selectedNodeIds, axis),
      flipConnectors(
        project.connectors,
        snapshot.connectors.ids,
        snapshot.connectors.connectors,
        snapshot.nodes.bounds,
        axis,
      ),
      axis === "horizontal" ? "Flipped selection horizontally" : "Flipped selection vertically",
    );
  }

  function matchSelectionSize(dimension) {
    if (selectedNodes.length < 2) {
      setNotice("Select at least two layers to match size");
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before matching size");
      return;
    }

    applyGraphTransform(
      matchSelectedNodeSize(project.nodes, selectedNodeIds, dimension),
      null,
      dimension === "width"
        ? "Matched selection width"
        : dimension === "height"
          ? "Matched selection height"
          : "Matched selection size",
    );
  }

  function fitSelectionToBoard() {
    if (!hasNodeSelection) {
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before fitting them");
      return;
    }

    const snapshot = getSelectionGraphSnapshot();
    const targetBounds = {
      left: 0,
      top: 0,
      width: project.board.width,
      height: project.board.height,
    };
    const fitOptions = { padding: 72, preserveAspect: transformAspectLocked };

    if (!snapshot.nodes.bounds) {
      return;
    }

    applyGraphTransform(
      fitSelectedNodesToBounds(
        project.nodes,
        selectedNodeIds,
        targetBounds,
        fitOptions,
      ),
      fitConnectorsToBounds(
        project.connectors,
        snapshot.connectors.ids,
        snapshot.connectors.connectors,
        snapshot.nodes.bounds,
        targetBounds,
        fitOptions,
      ),
      "Fit selection to board",
    );
  }

  function setNodesHidden(nodeIds, hidden) {
    if (!nodeIds.length) {
      return;
    }

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: current.nodes.map((node) =>
          nodeIds.includes(node.id) ? { ...node, hidden } : node,
        ),
      }),
      { selection: createNodeSelection(nodeIds) },
    );
  }

  function setNodesLocked(nodeIds, locked) {
    if (!nodeIds.length) {
      return;
    }

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: current.nodes.map((node) =>
          nodeIds.includes(node.id) ? { ...node, locked } : node,
        ),
      }),
      { selection: createNodeSelection(nodeIds) },
    );
  }

  function toggleNodeHidden(nodeId) {
    const node = project.nodes.find((item) => item.id === nodeId);

    if (!node) {
      return;
    }

    setNodesHidden([nodeId], !node.hidden);
  }

  function toggleNodeLocked(nodeId) {
    const node = project.nodes.find((item) => item.id === nodeId);

    if (!node) {
      return;
    }

    setNodesLocked([nodeId], !node.locked);
  }

  function toggleSelectedNodesHidden() {
    setNodesHidden(selectedNodeIds, !allSelectedNodesHidden);
  }

  function toggleSelectedNodesLocked() {
    setNodesLocked(selectedNodeIds, !allSelectedNodesLocked);
  }

  function handleLayerSelect(node, event) {
    if (event.shiftKey) {
      toggleNodeSelection(node.id);
      return;
    }

    setNodeSelection(getNodeInteractionIds(node.id));
  }

  function handleCanvasPointerDown(event) {
    const isBoardTarget =
      event.target === event.currentTarget || event.target.classList?.contains("connector-layer");

    if (!isBoardTarget) {
      return;
    }

    const board = boardRef.current;

    if (!board) {
      return;
    }

    const rect = board.getBoundingClientRect();
    const point = {
      x: (event.clientX - rect.left) / zoom,
      y: (event.clientY - rect.top) / zoom,
    };
    const baseSelectionIds = event.shiftKey && isNodeSelection(selection) ? selection.ids : [];

    if (!event.shiftKey) {
      setSelection(null);
    }

    setDragState({
      kind: "marquee",
      startPoint: point,
      currentPoint: point,
      baseSelectionIds,
    });
  }

  function handleNodePointerDown(node, event) {
    event.preventDefault();
    event.stopPropagation();

    const interactionIds = getNodeInteractionIds(node.id);

    if (event.shiftKey) {
      toggleNodeSelection(node.id);
      return;
    }

    const currentIds =
      isNodeSelection(selection) && interactionIds.every((id) => selection.ids.includes(id))
        ? selection.ids
        : interactionIds;
    const dragNodes = project.nodes.filter((item) => currentIds.includes(item.id));

    setNodeSelection(currentIds);

    if (node.locked) {
      return;
    }

    if (dragNodes.some((item) => item.locked)) {
      setNotice("Unlock selected layers before moving them together");
      return;
    }

    const rect = boardRef.current?.getBoundingClientRect() ?? event.currentTarget.getBoundingClientRect();
    const dragBounds = getCombinedNodeBounds(dragNodes);
    const connectorSnapshot = createConnectorTransformSnapshot(project.connectors, dragBounds, {
      padding: CONNECTOR_TRANSFORM_PADDING,
    });

    setDragState({
      kind: "nodes",
      ids: currentIds,
      guides: [],
      connectorIds: connectorSnapshot.ids,
      originConnectors: connectorSnapshot.connectors,
      startPoint: {
        x: (event.clientX - rect.left) / zoom,
        y: (event.clientY - rect.top) / zoom,
      },
      originPositions: Object.fromEntries(
        dragNodes.map((item) => [item.id, { x: item.x, y: item.y }]),
      ),
    });
  }

  function undoProject() {
    setProject((current) => {
      const result = undoHistoryState(historyRef.current, current);

      if (!result.changed) {
        return current;
      }

      historyRef.current = result.history;
      setHistoryVersion((value) => value + 1);
      return result.project;
    });
    setSelection(null);
  }

  function redoProject() {
    setProject((current) => {
      const result = redoHistoryState(historyRef.current, current);

      if (!result.changed) {
        return current;
      }

      historyRef.current = result.history;
      setHistoryVersion((value) => value + 1);
      return result.project;
    });
    setSelection(null);
  }

  function registerAssetUsage(asset) {
    setRecentAssetIds((current) => pushRecentAsset(current, asset.id));
  }

  function toggleFavorite(assetId) {
    setFavoriteAssetIds((current) => toggleFavoriteAssetId(current, assetId));
  }

  useEffect(() => {
    function handleKeydown(event) {
      const metaKey = event.metaKey || event.ctrlKey;

      if (metaKey && event.key.toLowerCase() === "k") {
        event.preventDefault();

        if (commandPaletteOpen) {
          closeCommandPalette();
        } else {
          openCommandPalette(aiEditPrompt);
        }
        return;
      }

      if (commandPaletteOpen && event.key === "Escape") {
        event.preventDefault();
        closeCommandPalette();
        return;
      }

      if (isTypingTarget(event.target)) {
        return;
      }

      if (metaKey && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveProjectFile();
        return;
      }

      if (metaKey && event.key.toLowerCase() === "o") {
        event.preventDefault();
        requestProjectOpen();
        return;
      }

      if (metaKey && event.key.toLowerCase() === "z" && event.shiftKey) {
        event.preventDefault();
        redoProject();
        return;
      }

      if (metaKey && event.key.toLowerCase() === "z") {
        event.preventDefault();
        undoProject();
        return;
      }

      if (metaKey && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redoProject();
        return;
      }

      if (metaKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        setNodeSelection(project.nodes.map((node) => node.id));
        return;
      }

      if (metaKey && event.key.toLowerCase() === "g" && event.shiftKey) {
        event.preventDefault();
        ungroupSelection();
        return;
      }

      if (metaKey && event.key.toLowerCase() === "g") {
        event.preventDefault();
        groupSelection();
        return;
      }

      if (metaKey && event.shiftKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        copySelectedStyle();
        return;
      }

      if (metaKey && event.shiftKey && event.key.toLowerCase() === "v") {
        event.preventDefault();
        pasteStyleToSelection();
        return;
      }

      if (metaKey && !event.shiftKey && event.key.toLowerCase() === "c") {
        event.preventDefault();
        copySceneSelection();
        return;
      }

      if (metaKey && !event.shiftKey && event.key.toLowerCase() === "x") {
        event.preventDefault();
        cutSceneSelection();
        return;
      }

      if (metaKey && !event.shiftKey && event.key.toLowerCase() === "v") {
        event.preventDefault();
        pasteSceneClipboard();
        return;
      }

      if (hasNodeSelection && metaKey && event.key === "]") {
        event.preventDefault();
        if (event.shiftKey) {
          bringToFront();
        } else {
          bringForward();
        }
        return;
      }

      if (hasNodeSelection && metaKey && event.key === "[") {
        event.preventDefault();
        if (event.shiftKey) {
          sendToBack();
        } else {
          sendBackward();
        }
        return;
      }

      if (hasNodeSelection && !metaKey && (event.key === "[" || event.key === "]")) {
        event.preventDefault();
        rotateSelectionBy((event.key === "[" ? -1 : 1) * (event.shiftKey ? 90 : 15));
        return;
      }

      if (hasNodeSelection && event.altKey && event.code === "KeyH") {
        event.preventDefault();
        flipSelection("horizontal");
        return;
      }

      if (hasNodeSelection && event.altKey && event.code === "KeyV") {
        event.preventDefault();
        flipSelection("vertical");
        return;
      }

      if (metaKey && event.key.toLowerCase() === "d" && selection) {
        event.preventDefault();

        if (isNodeSelection(selection) && hasLockedSelectedNodes) {
          setNotice("Unlock selected layers before duplicating them");
          return;
        }

        duplicateSelection();
        return;
      }

      if (!selection) {
        return;
      }

      if (event.key === "Backspace" || event.key === "Delete") {
        event.preventDefault();
        deleteSelection();
        return;
      }

      if (hasNodeSelection && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();

        if (hasLockedSelectedNodes) {
          setNotice("Unlock selected layers before moving them");
          return;
        }

        const step = event.shiftKey ? GRID_SIZE : 8;
        const deltaX = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0;
        const deltaY = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0;
        const selectedIdSet = new Set(selectedNodeIds);
        const snapshot = createTransformOriginSnapshot(project.nodes, selectedNodeIds);
        const connectorSnapshot = createConnectorTransformSnapshot(project.connectors, snapshot.bounds, {
          padding: CONNECTOR_TRANSFORM_PADDING,
        });

        applyProjectChange((current) => ({
          ...current,
          nodes: current.nodes.map((node) =>
            selectedIdSet.has(node.id)
              ? {
                  ...node,
                  x: Math.max(0, snapValue(node.x + deltaX, snapToGrid && event.shiftKey)),
                  y: Math.max(0, snapValue(node.y + deltaY, snapToGrid && event.shiftKey)),
                }
              : node,
          ),
          connectors: translateConnectorsBy(
            current.connectors,
            connectorSnapshot.ids,
            connectorSnapshot.connectors,
            deltaX,
            deltaY,
          ),
        }));
      }
    }

    window.addEventListener("keydown", handleKeydown);
    return () => window.removeEventListener("keydown", handleKeydown);
  }, [
    aiEditPrompt,
    closeCommandPalette,
    commandPaletteOpen,
    groupSelection,
    hasLockedSelectedNodes,
    hasNodeSelection,
    historyVersion,
    openCommandPalette,
    project.connectors,
    project.nodes,
    selectedNodeIds,
    selection,
    snapToGrid,
    styleClipboard,
    ungroupSelection,
  ]);

  function addAssetToCanvas(asset) {
    const offset = 120 + project.nodes.length * 18;
    const newNode = makeAssetNode(asset, { x: offset, y: 140 + project.nodes.length * 10 });

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, newNode],
      }),
      { selection: createNodeSelection([newNode.id]) },
    );
    registerAssetUsage(asset);
  }

  function addShape(shape) {
    const newNode = makeShapeNode(shape, shape === "circle" ? "Note" : "Step", {
      x: 180 + project.nodes.length * 14,
      y: 180 + project.nodes.length * 10,
    });

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, newNode],
      }),
      { selection: createNodeSelection([newNode.id]) },
    );
  }

  function addText() {
    const newNode = makeTextNode({
      x: 220 + project.nodes.length * 10,
      y: 120 + project.nodes.length * 12,
    });

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, newNode],
      }),
      { selection: createNodeSelection([newNode.id]) },
    );
  }

  function addConnector() {
    const orderedSelectedNodes = selectedNodeIds
      .map((id) => project.nodes.find((node) => node.id === id))
      .filter(Boolean);
    const connector =
      orderedSelectedNodes.length >= 2
        ? createConnectorDraftBetweenNodes(orderedSelectedNodes[0], orderedSelectedNodes[1], {
            id: createId("connector"),
            stroke: project.palette?.accent ?? "#155e75",
          })
        : orderedSelectedNodes.length === 1
          ? createConnectorDraftFromNode(orderedSelectedNodes[0], {
              id: createId("connector"),
              stroke: project.palette?.accent ?? "#155e75",
            })
          : {
              id: createId("connector"),
              from: { x: 340, y: 320 },
              to: { x: 520, y: 320 },
              stroke: project.palette?.accent ?? "#155e75",
              strokeWidth: 4,
              kind: "activation",
              route: "straight",
              lineStyle: "solid",
              curveBend: 0,
              label: "",
            };

    const normalizedConnector = {
      ...connector,
      stroke: project.palette?.accent ?? "#155e75",
    };

    applyProjectChange(
      (current) => ({
        ...current,
        connectors: [...current.connectors, normalizedConnector],
      }),
      {
        selection: { kind: "connector", id: normalizedConnector.id },
        notice:
          orderedSelectedNodes.length >= 2
            ? "Linked selected layers"
            : orderedSelectedNodes.length === 1
              ? "Started connector from selected layer"
              : "Added connector",
      },
    );
  }

  function insertPanelLayout(presetId) {
    const layout = buildPanelLayout(presetId, project.board, project.palette, createId);

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...layout.nodes, ...current.nodes],
      }),
      {
        selection: createNodeSelection(layout.nodes.map((node) => node.id)),
        notice: `Inserted ${layout.preset.title} panel layout`,
      },
    );
  }

  function placeSelectionIntoLayout(presetId) {
    if (!hasNodeSelection) {
      setNotice("Select layers first, then place them into a panel layout");
      return;
    }

    const cellCount = getPanelCellCount(presetId);

    if (selectedNodes.length > cellCount) {
      setNotice(`This layout holds ${cellCount} slots, but ${selectedNodes.length} layers are selected`);
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before placing them into a layout");
      return;
    }

    const layout = buildPanelLayout(presetId, project.board, project.palette, createId);

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: placeNodesIntoPanelLayout(current.nodes, selectedNodeIds, layout.cells),
      }),
      {
        selection: createNodeSelection(selectedNodeIds),
        notice: `Placed selection into ${layout.preset.title}`,
      },
    );
  }

  function applyTemplate(template) {
    startTransition(() => {
      stageRecoveryDraft(`Loaded template ${template.name}`);
      applyProjectChange(normalizeTemplate(template), {
        selection: null,
        notice: `Loaded ${template.name}`,
      });
    });
  }

  function draftFromBrief(overrideBrief = "") {
    const nextBrief = overrideBrief || brief;
    const template = inferTemplateFromBrief(nextBrief);

    if (!template) {
      return;
    }

    const draftedProject = normalizeTemplate(template);
    draftedProject.name = nextBrief ? nextBrief.slice(0, 48) : template.name;
    draftedProject.brief = nextBrief || template.summary;

    startTransition(() => {
      stageRecoveryDraft("Created a quick draft from the brief");
      applyProjectChange(draftedProject, {
        selection: null,
        notice: "Drafted a layout from your brief",
      });
    });
  }

  function applyAiPlan(plan) {
    const draftedProject = createPlanProject(plan);

    startTransition(() => {
      stageRecoveryDraft("Applied an AI figure draft");
      applyProjectChange(draftedProject, {
        selection: null,
        notice: "Applied AI figure plan",
      });
    });
  }

  async function copyTextValue(text, successMessage) {
    if (!text) {
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      setNotice(successMessage);
    } catch {
      downloadText("helixcanvas-ai-note.txt", text);
      setNotice("Clipboard unavailable, downloaded text instead");
    }
  }

  function getOpenAiApiKeyForRequest() {
    return hasUserOpenAiApiKey ? userOpenAiApiKey.trim() : "";
  }

  function forgetUserOpenAiApiKey() {
    setUserOpenAiApiKey("");
    writeSessionString(SESSION_KEYS.openAiApiKey, "");
    setNotice("Forgot the session OpenAI API key");
  }

  function buildImagePromptContext() {
    const selectedSummary = selectedNode
      ? `${selectedNode.type} layer "${selectedNode.title ?? selectedNode.text ?? selectedNode.id}"`
      : hasNodeSelection
        ? `${selectedNodes.length} selected layers`
        : "";
    const projectSummary = [project.name, project.brief || brief].filter(Boolean).join(" - ");
    const visibleNodeTitles = project.nodes
      .filter((node) => !node.hidden)
      .slice(0, 5)
      .map((node) => node.title ?? node.text ?? node.id)
      .filter(Boolean)
      .join(", ");

    return [projectSummary, selectedSummary, visibleNodeTitles ? `visible layers: ${visibleNodeTitles}` : ""]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 640);
  }

  function engineerImagePrompt() {
    const nextPrompt = draftImagePrompt({
      prompt: aiImagePrompt,
      stylePreset: aiImageStyle,
      figureBrief: brief || project.brief,
      selectedLayer: selectedNode
        ? `${selectedNode.title ?? selectedNode.text ?? selectedNode.id} (${selectedNode.type})`
        : "",
      canvasSummary: buildImagePromptContext(),
    });

    setAiImagePrompt(nextPrompt);
    setNotice("Engineered the image prompt for a reusable HelixCanvas figure asset");
  }

  async function copyImageWorkflowPrompt() {
    await copyTextValue(
      buildImageWorkflowPrompt({
        prompt: aiImagePrompt,
        stylePreset: aiImageStyle,
        size: aiImageSize,
        quality: aiImageQuality,
        outputFormat: aiImageFormat,
        context: buildImagePromptContext(),
        model: aiStatus.imageModel || "gpt-image-2",
      }),
      "Copied formatted Image API workflow prompt",
    );
  }

  async function draftWithAi(overrideBrief = "") {
    const nextBrief = overrideBrief || brief;

    if (!nextBrief.trim()) {
      setNotice("Add a research brief first");
      return;
    }

    if (!aiConfigured) {
      draftFromBrief(nextBrief);
      setNotice("AI unavailable, used the local quick draft");
      return;
    }

    setAiBusy((current) => ({ ...current, planning: true }));

    try {
      const response = await requestFigurePlan({
        brief: nextBrief,
        currentProject: buildProjectSummaryForAi(project),
        apiKey: getOpenAiApiKeyForRequest(),
      });

      setAiPlan(response.plan);
      setAiCritique(null);
      applyAiPlan(response.plan);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "AI drafting failed");
    } finally {
      setAiBusy((current) => ({ ...current, planning: false }));
    }
  }

  async function critiqueWithAi() {
    if (!aiConfigured) {
      setNotice(aiStatus.error || "AI critique is unavailable until the server is configured");
      return;
    }

    setAiBusy((current) => ({ ...current, critique: true }));

    try {
      const response = await requestFigureCritique({
        brief: brief || project.brief,
        currentProject: buildProjectSummaryForAi(project),
        apiKey: getOpenAiApiKeyForRequest(),
      });

      setAiCritique(response.critique);
      setNotice("AI critique ready");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "AI critique failed");
    } finally {
      setAiBusy((current) => ({ ...current, critique: false }));
    }
  }

  function applyAiEditResult(result) {
    const createdNodeIds = [];
    const touchedNodeIds = [];
    const touchedConnectorIds = [];
    const createdCommentIds = [];
    let focusSearch = null;
    let nextBriefValue = null;

    const report = {
      appliedSceneActions: 0,
      appliedLibraryFocus: 0,
      skippedLocked: 0,
      skippedMissing: 0,
      skippedNoChange: 0,
    };

    const nextProject = {
      ...project,
      nodes: [...project.nodes],
      connectors: [...project.connectors],
      comments: [...(project.comments ?? [])],
    };

    function markSceneActionApplied() {
      report.appliedSceneActions += 1;
    }

    function markSkipped(kind) {
      report[kind] += 1;
    }

    for (const action of result.actions ?? []) {
      if (action.actionType === "set_project_meta") {
        const projectName = action.projectName?.trim();
        const briefValue = action.brief?.trim();
        let applied = false;

        if (projectName && projectName !== nextProject.name) {
          nextProject.name = projectName;
          applied = true;
        }

        if (briefValue && briefValue !== nextProject.brief) {
          nextProject.brief = briefValue;
          nextBriefValue = briefValue;
          applied = true;
        }

        if (applied) {
          markSceneActionApplied();
        } else {
          markSkipped("skippedNoChange");
        }

        continue;
      }

      if (action.actionType === "update_node_text" && action.nodeId) {
        const nodeIndex = nextProject.nodes.findIndex((node) => node.id === action.nodeId);

        if (nodeIndex === -1) {
          markSkipped("skippedMissing");
          continue;
        }

        const node = nextProject.nodes[nodeIndex];

        if (node.locked) {
          markSkipped("skippedLocked");
          continue;
        }

        if (node.type === "text") {
          const nextText = action.text ?? node.text;

          if (nextText === node.text) {
            markSkipped("skippedNoChange");
            continue;
          }

          nextProject.nodes[nodeIndex] = {
            ...node,
            text: nextText,
          };
        } else {
          const nextText = action.text ?? node.text;
          const nextTitle = action.title ?? node.title;

          if (nextText === node.text && nextTitle === node.title) {
            markSkipped("skippedNoChange");
            continue;
          }

          nextProject.nodes[nodeIndex] = {
            ...node,
            text: nextText,
            title: nextTitle,
          };
        }

        touchedNodeIds.push(node.id);
        markSceneActionApplied();
        continue;
      }

      if (action.actionType === "update_node_style" && action.nodeId) {
        const nodeIndex = nextProject.nodes.findIndex((node) => node.id === action.nodeId);

        if (nodeIndex === -1) {
          markSkipped("skippedMissing");
          continue;
        }

        const node = nextProject.nodes[nodeIndex];

        if (node.locked) {
          markSkipped("skippedLocked");
          continue;
        }

        const styledNode = withNodeState({
          ...node,
          title: action.title ?? node.title,
          text: action.text ?? node.text,
          fontFamily: action.fontFamily ?? node.fontFamily,
          textAlign: action.textAlign ?? node.textAlign,
          fontSize: Number.isFinite(action.fontSize) ? action.fontSize : node.fontSize,
          fontWeight: Number.isFinite(action.fontWeight) ? action.fontWeight : node.fontWeight,
          lineHeight: Number.isFinite(action.lineHeight) ? action.lineHeight : node.lineHeight,
          color: action.color ?? node.color,
          fill: action.fill ?? node.fill,
          stroke: action.stroke ?? node.stroke,
        });

        if (JSON.stringify(styledNode) === JSON.stringify(node)) {
          markSkipped("skippedNoChange");
          continue;
        }

        nextProject.nodes[nodeIndex] = styledNode;
        touchedNodeIds.push(node.id);
        markSceneActionApplied();
        continue;
      }

      if (action.actionType === "update_node_layout" && action.nodeId) {
        const nodeIndex = nextProject.nodes.findIndex((node) => node.id === action.nodeId);

        if (nodeIndex === -1) {
          markSkipped("skippedMissing");
          continue;
        }

        const node = nextProject.nodes[nodeIndex];

        if (node.locked) {
          markSkipped("skippedLocked");
          continue;
        }

        const layoutNode = withNodeState({
          ...node,
          x: Number.isFinite(action.x) ? Math.max(0, action.x) : node.x,
          y: Number.isFinite(action.y) ? Math.max(0, action.y) : node.y,
          w: Number.isFinite(action.w) ? Math.max(24, action.w) : node.w,
          h: Number.isFinite(action.h) ? Math.max(24, action.h) : node.h,
        });

        if (JSON.stringify(layoutNode) === JSON.stringify(node)) {
          markSkipped("skippedNoChange");
          continue;
        }

        nextProject.nodes[nodeIndex] = layoutNode;
        touchedNodeIds.push(node.id);
        markSceneActionApplied();
        continue;
      }

      if (action.actionType === "update_connector" && action.connectorId) {
        const connectorIndex = nextProject.connectors.findIndex(
          (connector) => connector.id === action.connectorId,
        );

        if (connectorIndex === -1) {
          markSkipped("skippedMissing");
          continue;
        }

        const connector = nextProject.connectors[connectorIndex];
        const nextConnector = withConnectorState({
          ...connector,
          label: action.label ?? connector.label,
          kind: action.kind ?? connector.kind,
          route: action.route ?? connector.route,
          stroke: action.stroke ?? connector.stroke,
          strokeWidth: Number.isFinite(action.strokeWidth)
            ? Math.max(2, action.strokeWidth)
            : connector.strokeWidth,
        });

        if (JSON.stringify(nextConnector) === JSON.stringify(connector)) {
          markSkipped("skippedNoChange");
          continue;
        }

        nextProject.connectors[connectorIndex] = nextConnector;
        touchedConnectorIds.push(connector.id);
        markSceneActionApplied();
        continue;
      }

      if (action.actionType === "add_callout") {
        const nodes = createCalloutAnnotation(
          {
            x: Number.isFinite(action.x) ? action.x : 220 + nextProject.nodes.length * 8,
            y: Number.isFinite(action.y) ? action.y : 160 + nextProject.nodes.length * 6,
          },
          {
            title: action.title ?? "AI callout",
            body: action.body ?? "Add a concise interpretation here.",
          },
        );

        createdNodeIds.push(...nodes.map((node) => node.id));
        nextProject.nodes.push(...nodes);
        markSceneActionApplied();
        continue;
      }

      if (action.actionType === "add_comment") {
        if (action.nodeId && !nextProject.nodes.some((node) => node.id === action.nodeId)) {
          markSkipped("skippedMissing");
          continue;
        }

        const comment = createReviewComment({
          id: createId("comment"),
          body: action.body ?? "Review this part of the figure.",
          author: action.author ?? "AI copilot",
          nodeId: action.nodeId ?? null,
          x: Number.isFinite(action.x) ? action.x : 180 + nextProject.comments.length * 12,
          y: Number.isFinite(action.y) ? action.y : 120 + nextProject.comments.length * 12,
        });

        createdCommentIds.push(comment.id);
        nextProject.comments.push(comment);
        markSceneActionApplied();
        continue;
      }

      if (action.actionType === "focus_library_search" && action.query) {
        focusSearch = {
          query: action.query,
          preferredSourceBucket: action.preferredSourceBucket ?? "all",
        };
      }
    }

    const nextSelection =
      createdCommentIds.length
        ? { kind: "comment", id: createdCommentIds[createdCommentIds.length - 1] }
        : createdNodeIds.length
          ? createNodeSelection(createdNodeIds)
          : touchedNodeIds.length
            ? createNodeSelection([...new Set(touchedNodeIds)])
            : touchedConnectorIds.length
              ? { kind: "connector", id: touchedConnectorIds[touchedConnectorIds.length - 1] }
              : null;

    if (report.appliedSceneActions) {
      applyProjectChange(nextProject, {
        selection: nextSelection ?? undefined,
      });
    }

    if (nextBriefValue) {
      setBrief(nextBriefValue);
    }

    if (focusSearch) {
      const focusChanged =
        focusSearch.query !== libraryQuery ||
        focusSearch.preferredSourceBucket !== sourceFilter ||
        packFilter !== "all" ||
        categoryFilter !== "all";

      if (focusChanged) {
        setLibraryQuery(focusSearch.query);
        setSourceFilter(focusSearch.preferredSourceBucket);
        setPackFilter("all");
        setCategoryFilter("all");
        report.appliedLibraryFocus += 1;
      } else {
        markSkipped("skippedNoChange");
      }
    }

    const appliedCount = report.appliedSceneActions + report.appliedLibraryFocus;
    const skippedCount = report.skippedLocked + report.skippedMissing + report.skippedNoChange;
    const skippedParts = [
      report.skippedLocked ? `${report.skippedLocked} locked` : "",
      report.skippedMissing ? `${report.skippedMissing} missing` : "",
      report.skippedNoChange ? `${report.skippedNoChange} unchanged` : "",
    ].filter(Boolean);

    if (appliedCount > 0) {
      setNotice(
        skippedCount
          ? `Applied ${appliedCount} AI action${appliedCount === 1 ? "" : "s"}; skipped ${skippedParts.join(", ")}`
          : `Applied ${appliedCount} AI action${appliedCount === 1 ? "" : "s"}`,
      );
    } else if (skippedCount > 0) {
      setNotice(`AI suggested edits, but none applied (${skippedParts.join(", ")})`);
    } else {
      setNotice("AI returned no actionable edits");
    }

    setAiEditResult(result);
    return nextSelection;
  }

  async function editWithAi(instruction = aiEditPrompt) {
    const prompt = instruction.trim();

    if (!prompt) {
      setNotice("Add an edit instruction first");
      return;
    }

    if (!aiConfigured) {
      setNotice(aiStatus.error || "AI editing is unavailable until the server is configured");
      return;
    }

    setAiBusy((current) => ({ ...current, editing: true }));

    try {
      const response = await requestFigureEdit({
        instruction: prompt,
        currentProject: buildProjectEditContext(project, {
          selectedNodeIds,
          selectedConnector,
          selectedComment,
        }),
        apiKey: getOpenAiApiKeyForRequest(),
      });

      applyAiEditResult(response.edit);
      setAiEditPrompt(prompt);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "AI editing failed");
    } finally {
      setAiBusy((current) => ({ ...current, editing: false }));
    }
  }

  async function generateImageWithAi(overridePrompt = "") {
    const prompt = (overridePrompt || aiImagePrompt).trim();

    if (!prompt) {
      setNotice("Add an image prompt first");
      return;
    }

    if (!aiConfigured) {
      setNotice(aiStatus.error || "AI image generation is unavailable until the server is configured");
      return;
    }

    setAiBusy((current) => ({ ...current, generatingImage: true }));

    try {
      const response = await requestGeneratedImage({
        prompt,
        stylePreset: aiImageStyle,
        size: aiImageSize,
        quality: aiImageQuality,
        outputFormat: aiImageFormat,
        context: buildImagePromptContext(),
        apiKey: getOpenAiApiKeyForRequest(),
      });
      const asset = createGeneratedImageAsset(response.image);
      const newNode = makeAssetNode(asset, {
        x: 150 + project.nodes.length * 12,
        y: 150 + project.nodes.length * 8,
      });

      setImportedAssets((current) => [asset, ...current]);
      setLastGeneratedAsset(asset);
      setLibraryQuery("");
      setSourceFilter("ai-generated");
      setPackFilter("all");
      setCategoryFilter("all");
      registerAssetUsage(asset);
      applyProjectChange(
        (current) => ({
          ...current,
          nodes: [...current.nodes, newNode],
        }),
        {
          selection: createNodeSelection([newNode.id]),
          notice: "Generated and placed an OpenAI Image 2 asset",
        },
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "AI image generation failed");
    } finally {
      setAiBusy((current) => ({ ...current, generatingImage: false }));
    }
  }

  function focusSuggestionSearch(suggestion) {
    setLibraryQuery(suggestion.query);
    setSourceFilter(suggestion.preferredSourceBucket);
    setPackFilter("all");
    setCategoryFilter("all");
    setNotice(`Focused the library on "${suggestion.query}"`);
  }

  function focusPack(packId) {
    setPackFilter(packId);
    setSourceFilter("all");
    setCategoryFilter("all");
    setNotice(packId === "all" ? "Showing every installed pack" : "Focused the library on one pack");
  }

  function focusSource(sourceBucket) {
    const sourceLabel =
      SOURCE_FILTERS.find((filter) => filter.id === sourceBucket)?.label ?? sourceBucket;
    setSourceFilter(sourceBucket);
    setPackFilter("all");
    setCategoryFilter("all");
    setNotice(`Focused the library on ${sourceLabel}`);
  }

  function updateSelectedNode(patch) {
    if (!selectedNode) {
      return;
    }

    if (selectedNode.locked) {
      setNotice("Unlock this layer before editing it");
      return;
    }

    applyProjectChange((current) => ({
      ...current,
      nodes: current.nodes.map((node) =>
        node.id === selectedNode.id ? { ...node, ...patch } : node,
      ),
    }));
  }

  function resetSelectedAssetCrop() {
    updateSelectedNode({
      assetFit: "contain",
      assetMask: "none",
      cropX: 50,
      cropY: 50,
      cropZoom: 1,
    });
  }

  function copySelectedStyle() {
    const nodeStyleSource = selectedNode ?? (hasNodeSelection ? selectedNodes[0] : null);
    const snapshot = nodeStyleSource
      ? createNodeStyleSnapshot(nodeStyleSource)
      : selectedConnector
        ? createConnectorStyleSnapshot(selectedConnector)
        : null;

    if (!snapshot) {
      setNotice("Select a layer or connector before copying style");
      return;
    }

    setStyleClipboard(snapshot);
    setNotice(`Copied ${snapshot.kind === "node-style" ? "layer" : "connector"} style`);
  }

  function pasteStyleToSelection() {
    if (!styleClipboard) {
      setNotice("Copy a style first");
      return;
    }

    if (styleClipboard.kind === "node-style" && hasNodeSelection) {
      if (hasLockedSelectedNodes) {
        setNotice("Unlock selected layers before pasting style");
        return;
      }

      applyProjectChange(
        (current) => ({
          ...current,
          nodes: applyNodeStyleSnapshot(current.nodes, selectedNodeIds, styleClipboard),
        }),
        {
          selection: createNodeSelection(selectedNodeIds),
          notice: "Pasted layer style",
        },
      );
      return;
    }

    if (styleClipboard.kind === "connector-style" && selectedConnector) {
      applyProjectChange(
        (current) => ({
          ...current,
          connectors: applyConnectorStyleSnapshot(current.connectors, selectedConnector.id, styleClipboard),
        }),
        {
          selection,
          notice: "Pasted connector style",
        },
      );
      return;
    }

    setNotice("Copied style does not match the current selection type");
  }

  function updateSelectedConnector(patch) {
    if (!selectedConnector) {
      return;
    }

    applyProjectChange((current) => ({
      ...current,
      connectors: current.connectors.map((connector) =>
        connector.id === selectedConnector.id ? { ...connector, ...patch } : connector,
      ),
    }));
  }

  function describeConnectorAnchor(anchor) {
    if (!anchor?.nodeId) {
      return "Free point";
    }

    const node = project.nodes.find((item) => item.id === anchor.nodeId);
    const label = node?.title ?? node?.text ?? "Layer";
    const side = anchor.side && anchor.side !== "auto" ? ` · ${anchor.side}` : "";
    return `${label}${side}`;
  }

  function autoAnchorSelectedConnector() {
    if (!selectedConnector || !selectedResolvedConnector) {
      return;
    }

    const fromAnchor = findNearestNodeAnchor(selectedResolvedConnector.from, project.nodes, {
      threshold: 140,
    });
    const toAnchor = findNearestNodeAnchor(selectedResolvedConnector.to, project.nodes, {
      threshold: 140,
    });

    if (!fromAnchor && !toAnchor) {
      setNotice("No nearby layers found for connector anchors");
      return;
    }

    updateSelectedConnector({
      from: fromAnchor?.point ?? selectedConnector.from,
      to: toAnchor?.point ?? selectedConnector.to,
      fromAnchor: fromAnchor
        ? {
            nodeId: fromAnchor.nodeId,
            side: fromAnchor.side,
          }
        : selectedConnector.fromAnchor ?? null,
      toAnchor: toAnchor
        ? {
            nodeId: toAnchor.nodeId,
            side: toAnchor.side,
          }
        : selectedConnector.toAnchor ?? null,
    });
    setNotice("Anchored connector to nearby layers");
  }

  function detachSelectedConnectorAnchors() {
    if (!selectedConnector || !selectedResolvedConnector) {
      return;
    }

    updateSelectedConnector({
      from: selectedResolvedConnector.from,
      to: selectedResolvedConnector.to,
      fromAnchor: null,
      toAnchor: null,
    });
    setNotice("Detached connector anchors");
  }

  function getSceneFragmentSelection(fragment) {
    if (!fragment) {
      return null;
    }

    if (fragment.nodeIds?.length) {
      return createNodeSelection(fragment.nodeIds);
    }

    if (fragment.connectorIds?.length) {
      return { kind: "connector", id: fragment.connectorIds[0] };
    }

    if (fragment.commentIds?.length) {
      return { kind: "comment", id: fragment.commentIds[0] };
    }

    return null;
  }

  function copySceneSelection() {
    const fragment = createSceneClipboard(project, selection);

    if (!fragment) {
      setNotice("Select a layer, connector, or comment before copying");
      return null;
    }

    setSceneClipboard(fragment);
    setNotice(`Copied ${fragment.sourceLabel} fragment`);
    return fragment;
  }

  function pasteSceneClipboard() {
    if (!sceneClipboard) {
      setNotice("Copy a figure fragment first");
      return;
    }

    const fragment = instantiateSceneClipboard(sceneClipboard, { createId });

    if (!fragment) {
      setNotice("Could not paste that fragment");
      return;
    }

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, ...fragment.nodes],
        connectors: [...current.connectors, ...fragment.connectors],
        comments: [...(current.comments ?? []), ...fragment.comments],
      }),
      {
        selection: getSceneFragmentSelection(fragment),
        notice: "Pasted figure fragment",
      },
    );
  }

  function deleteSelection() {
    if (!selection) {
      return;
    }

    if (isNodeSelection(selection) && hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before deleting them");
      return;
    }

    applyProjectChange(
      (current) => removeSelectionFromProject(current, selection),
      {
        selection: null,
        notice: "Deleted selection",
      },
    );
  }

  function cutSceneSelection() {
    if (!selection) {
      setNotice("Select something before cutting");
      return;
    }

    if (isNodeSelection(selection) && hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before cutting them");
      return;
    }

    const fragment = createSceneClipboard(project, selection);

    if (!fragment) {
      setNotice("Could not cut that selection");
      return;
    }

    setSceneClipboard(fragment);
    applyProjectChange(
      (current) => removeSelectionFromProject(current, selection),
      {
        selection: null,
        notice: `Cut ${fragment.sourceLabel} fragment`,
      },
    );
  }

  function alignSelection(mode) {
    if (selectedNodes.length < 2) {
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before aligning them");
      return;
    }

    applyProjectChange(
      (current) => {
        const nodes = alignSelectedNodes(current.nodes, selectedNodeIds, mode);
        const changed = nodes.some((node, index) => node !== current.nodes[index]);
        return changed
          ? {
              ...current,
              nodes,
            }
          : current;
      },
      { selection: createNodeSelection(selectedNodeIds) },
    );
  }

  function distributeSelection(axis) {
    if (selectedNodes.length < 3) {
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before distributing them");
      return;
    }

    applyProjectChange(
      (current) => {
        const nodes = distributeSelectedNodes(current.nodes, selectedNodeIds, axis);
        const changed = nodes.some((node, index) => node !== current.nodes[index]);
        return changed
          ? {
              ...current,
              nodes,
            }
          : current;
      },
      { selection: createNodeSelection(selectedNodeIds) },
    );
  }

  function arrangeSelection(mode) {
    if (selectedNodes.length < 2) {
      setNotice("Select at least two layers to arrange them");
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before arranging them");
      return;
    }

    applyProjectChange(
      (current) => {
        const nodes = arrangeSelectedNodes(current.nodes, selectedNodeIds, mode);

        if (nodes === current.nodes) {
          return current;
        }

        return {
          ...current,
          nodes,
        };
      },
      {
        selection: createNodeSelection(selectedNodeIds),
        notice:
          mode === "row"
            ? "Arranged selection as a row"
            : mode === "column"
              ? "Arranged selection as a column"
              : mode === "grid"
                ? "Arranged selection as a grid"
              : "Arranged selection radially",
      },
    );
  }

  function duplicateSelection() {
    if (!selection) {
      setNotice("Select something before duplicating");
      return;
    }

    if (isNodeSelection(selection) && hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before duplicating them");
      return;
    }

    const snapshot = createSceneClipboard(project, selection);
    const fragment = instantiateSceneClipboard(snapshot, { createId });

    if (!fragment) {
      setNotice("Could not duplicate that selection");
      return;
    }

    applyProjectChange(
      (current) => ({
        ...current,
        nodes: [...current.nodes, ...fragment.nodes],
        connectors: [...current.connectors, ...fragment.connectors],
        comments: [...(current.comments ?? []), ...fragment.comments],
      }),
      {
        selection: getSceneFragmentSelection(fragment),
        notice: "Duplicated selection",
      },
    );
  }

  function reorderSelection(mode) {
    if (!hasNodeSelection) {
      return;
    }

    if (hasLockedSelectedNodes) {
      setNotice("Unlock selected layers before reordering them");
      return;
    }

    applyProjectChange((current) => {
      const nodes = reorderSelectedNodes(current.nodes, selectedNodeIds, mode);

      if (nodes === current.nodes) {
        return current;
      }

      return {
        ...current,
        nodes,
      };
    });
  }

  function bringForward() {
    reorderSelection("forward");
  }

  function bringToFront() {
    reorderSelection("front");
  }

  function sendBackward() {
    reorderSelection("backward");
  }

  function sendToBack() {
    reorderSelection("back");
  }

  function reorderSingleLayer(nodeId, mode) {
    const node = project.nodes.find((item) => item.id === nodeId);

    if (!node) {
      return;
    }

    if (node.locked) {
      setNotice("Unlock that layer before reordering it");
      return;
    }

    applyProjectChange(
      (current) => {
        const nodes = reorderSelectedNodes(current.nodes, [nodeId], mode);

        if (nodes === current.nodes) {
          return current;
        }

        return {
          ...current,
          nodes,
        };
      },
      {
        selection: createNodeSelection([nodeId]),
        notice: mode === "forward" ? "Moved layer up" : "Moved layer down",
      },
    );
  }

  function exportProjectSvg() {
    downloadText(
      buildExportFilename(project.name || "helixcanvas-export", "svg"),
      projectToSvg(project, { includeBackground: !transparentExport }),
      "image/svg+xml;charset=utf-8",
    );
    setNotice(transparentExport ? "Exported SVG without board background" : "Exported SVG");
  }

  async function exportProjectPng() {
    setExportBusy((current) => ({ ...current, png: true }));

    try {
      const { blob, warnings } = await createProjectPngBlob(project, {
        scale: exportScale,
        includeBackground: !transparentExport,
      });

      downloadBlob(buildExportFilename(project.name || "helixcanvas-export", "png"), blob);
      setNotice(
        warnings.length
          ? warnings[0]
          : transparentExport
            ? `Exported PNG at ${exportScale}x with transparency`
            : `Exported PNG at ${exportScale}x`,
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PNG export failed");
    } finally {
      setExportBusy((current) => ({ ...current, png: false }));
    }
  }

  async function exportProjectPdf() {
    setExportBusy((current) => ({ ...current, pdf: true }));

    try {
      const { blob, warnings } = await createProjectPdfBlob(project, {
        scale: exportScale,
        includeBackground: !transparentExport,
      });

      downloadBlob(buildExportFilename(project.name || "helixcanvas-export", "pdf"), blob);
      setNotice(
        warnings.length
          ? warnings[0]
          : transparentExport
            ? `Exported PDF at ${exportScale}x with a white page background`
            : `Exported PDF at ${exportScale}x`,
      );
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "PDF export failed");
    } finally {
      setExportBusy((current) => ({ ...current, pdf: false }));
    }
  }

  function exportProjectJson() {
    const projectDocument = createProjectDocument(project);
    downloadText(projectFileLabel, JSON.stringify(projectDocument, null, 2), "application/json");
    setNotice("Downloaded project file");
  }

  function applyExportPresetTarget(preset) {
    if (preset.id === "custom") {
      setNotice("Custom export target keeps the current board");
      return;
    }

    stageRecoveryDraft(`Applied export preset ${preset.title}`);
    applyProjectChange(applyExportPreset(project, preset), {
      notice: `Applied ${preset.title} target`,
    });

    setExportPresetId(preset.id);

    if (preset.scale) {
      setExportScale(preset.scale);
    }

    if (typeof preset.transparent === "boolean") {
      setTransparentExport(preset.transparent);
    }
  }

  function applySelectedExportPreset() {
    applyExportPresetTarget(selectedExportPreset);
  }

  async function copyCitationBundle() {
    const citations = collectProjectCitations(project);

    if (!citations) {
      setNotice("No asset citations on the board yet");
      return;
    }

    try {
      await navigator.clipboard.writeText(citations);
      setNotice("Copied figure attributions");
    } catch {
      downloadText("helixcanvas-attributions.txt", citations);
      setNotice("Clipboard unavailable, downloaded attributions instead");
    }
  }

  function exportReviewBundle() {
    const reviewBundle = buildReviewBundleText(project, {
      comparison: snapshotComparison,
      exportPreset: selectedExportPreset.id === "custom" ? null : selectedExportPreset,
    });

    downloadText(
      buildExportFilename(`${project.name || "helixcanvas-figure"}-review`, "md"),
      reviewBundle,
      "text/markdown;charset=utf-8",
    );
    setNotice("Downloaded review bundle");
  }

  function resetProject() {
    clearProjectFileSessionOrigin();
    replaceProjectWorkspace(createStarterProject(), {
      notice: "Reset to starter project",
      stageReason: "Reset the current workspace",
    });
    setProjectFileName("");
    setSavedProjectUpdatedAt(null);
  }

  function importFromUrl() {
    if (!importUrl.trim()) {
      return;
    }

    const filename = importUrl.split("/").pop()?.split("?")[0] ?? "FigureLabs asset";
    const asset = {
      id: createId("import"),
      title: filename.replace(/\.[a-z0-9]+$/i, "").replaceAll("-", " "),
      searchText: filename.toLowerCase(),
      category: "User imports",
      categoryLabel: "User imports",
      sourceBucket: "figurelabs-import",
      sourceLabel: "FigureLabs Import",
      originLabel: "User-owned export",
      assetType: filename.endsWith(".png") ? "png" : "svg",
      assetUrl: importUrl.trim(),
      previewUrl: importUrl.trim(),
      sourcePage: importUrl.trim(),
      licenseLabel: "Review rights",
      licenseUrl: "",
      citation:
        "User imported asset. Confirm publication rights and attribution rules before submission.",
    };

    if (isDuplicateImportedAsset(importedAssets, asset)) {
      setNotice("That import is already in your library");
      return;
    }

    setImportedAssets((current) => [asset, ...current]);
    setImportUrl("");
    setNotice("Added a user-owned import");
  }

  function importFromFile(event) {
    const [file] = event.target.files ?? [];

    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const asset = {
        id: createId("import"),
        title: file.name.replace(/\.[a-z0-9]+$/i, "").replaceAll("-", " "),
        searchText: file.name.toLowerCase(),
        category: "User imports",
        categoryLabel: "User imports",
        sourceBucket: "figurelabs-import",
        sourceLabel: "FigureLabs Import",
        originLabel: "User-owned export",
        assetType: file.type.includes("png") ? "png" : "svg",
        assetUrl: reader.result,
        previewUrl: reader.result,
        sourcePage: "",
        licenseLabel: "Review rights",
        licenseUrl: "",
        citation:
          "User imported asset. Confirm publication rights and attribution rules before submission.",
      };

      if (isDuplicateImportedAsset(importedAssets, asset)) {
        setNotice(`${file.name} is already in your library`);
        return;
      }

      setImportedAssets((current) => [asset, ...current]);
      setNotice(`Imported ${file.name}`);
    };

    reader.readAsDataURL(file);
    event.target.value = "";
  }

  const selectedSourcePolicy = selectedNode
    ? describeSourcePolicy(
        selectedNode.sourceBucket === "figurelabs-import"
          ? "figurelabs"
          : selectedNode.sourceBucket === "ai-generated"
            ? "openai-image"
          : selectedNode.sourceBucket === "servier-original" ||
              selectedNode.sourceBucket === "servier-vector"
            ? "servier"
            : selectedNode.sourceBucket === "bioicons"
              ? "bioicons"
            : "",
      )
    : null;
  const rawPaletteCommands = [
    {
      id: "ai-edit",
      title: commandPaletteQuery.trim()
        ? `AI edit: ${commandPaletteQuery.trim()}`
        : "AI edit current figure",
      subtitle: hasNodeSelection
        ? "Use the current selection as context for a structured scene edit"
        : selectedConnector
          ? "Use the selected connector as context for a structured scene edit"
          : "Describe how the current figure should change",
      keywords: "ai edit revise restructure clarify declutter",
      run: () => {
        const prompt = commandPaletteQuery.trim() || aiEditPrompt.trim();

        if (!prompt) {
          setNotice("Type an instruction first, then run AI edit");
          return;
        }

        setAiEditPrompt(prompt);
        closeCommandPalette();
        editWithAi(prompt);
      },
    },
    {
      id: "ai-critique",
      title: "AI critique current figure",
      subtitle: "Review hierarchy, provenance, and caption quality",
      keywords: "ai critique review caption provenance quality",
      run: () => {
        closeCommandPalette();
        critiqueWithAi();
      },
    },
    {
      id: "ai-image-generate",
      title: commandPaletteQuery.trim()
        ? `Generate image: ${commandPaletteQuery.trim()}`
        : "Generate OpenAI Image 2 content",
      subtitle: "Create a provenance-tagged image asset and place it on the canvas",
      keywords: "ai image generate openai gpt-image-2 content asset illustration",
      run: () => {
        const prompt = commandPaletteQuery.trim();

        if (prompt) {
          setAiImagePrompt(prompt);
        }

        closeCommandPalette();
        generateImageWithAi(prompt);
      },
    },
    {
      id: "ai-visual-design-edit",
      title: "AI art edit from Visual Director",
      subtitle: "Use the visual-quality score to create a safe editable design pass",
      keywords: "ai design art direction visual director polish hierarchy",
      run: () => {
        closeCommandPalette();
        editVisualDesignWithAi();
      },
    },
    {
      id: "smart-tidy-selection",
      title: "Smart tidy selection",
      subtitle: "Choose row, column, or grid arrangement based on the selected bounds",
      keywords: "tidy arrange align smart layout selection biorender",
      run: () => {
        closeCommandPalette();
        smartTidySelection();
      },
    },
    {
      id: "snap-design-rhythm",
      title: hasNodeSelection ? "Snap selection to design rhythm" : "Snap visible layers to design rhythm",
      subtitle: "Move unlocked layers onto an 8 px visual rhythm",
      keywords: "snap rhythm grid polish align tidy",
      run: () => {
        closeCommandPalette();
        snapNodesToDesignRhythm(hasNodeSelection ? { nodeIds: selectedNodeIds } : {});
      },
    },
    {
      id: "add-callout",
      title: "Add callout block",
      subtitle: "Insert a publication-style explanatory card",
      keywords: "annotation callout note",
      run: () => {
        closeCommandPalette();
        addAnnotationBlock("callout");
      },
    },
    {
      id: "add-legend",
      title: "Add legend block",
      subtitle: "Insert a compact legend with swatches and labels",
      keywords: "legend annotation key",
      run: () => {
        closeCommandPalette();
        addAnnotationBlock("legend");
      },
    },
    {
      id: "add-comment",
      title: hasNodeSelection ? "Comment on selection" : "Add board review note",
      subtitle: hasNodeSelection
        ? "Pin a local review note to the current selection"
        : "Add a pinned review note to the board",
      keywords: "comment review note feedback",
      run: () => {
        closeCommandPalette();
        if (hasNodeSelection) {
          addCommentOnSelection();
        } else {
          addBoardComment();
        }
      },
    },
    {
      id: "save-snapshot",
      title: "Save snapshot",
      subtitle: "Create a local checkpoint before a major revision",
      keywords: "snapshot checkpoint history save",
      run: () => {
        closeCommandPalette();
        saveProjectSnapshot();
      },
    },
    {
      id: "branch-current-figure",
      title: "Branch current figure",
      subtitle: "Fork the current figure into a new local workspace",
      keywords: "branch duplicate variant workspace",
      run: () => {
        closeCommandPalette();
        branchFromCurrentProject();
      },
    },
    {
      id: "save-component",
      title: "Save selection as component",
      subtitle: "Turn the current motif into a reusable snippet",
      keywords: "component motif reusable selection",
      run: () => {
        closeCommandPalette();
        saveSelectionAsReusableComponent();
      },
    },
    {
      id: "insert-2x2-panels",
      title: "Insert 2 x 2 panel layout",
      subtitle: "Drop a manuscript-style 4-panel frame on the board",
      keywords: "panel layout 2x2 figure grid",
      run: () => {
        closeCommandPalette();
        insertPanelLayout("panels-2x2");
      },
    },
    ...(projectSnapshots[0]
      ? [
          {
            id: "compare-latest-snapshot",
            title: "Compare to latest snapshot",
            subtitle: `Review changes against ${projectSnapshots[0].label}`,
            keywords: "snapshot compare diff history branch",
            run: () => {
              setCompareSnapshotId(projectSnapshots[0].id);
              closeCommandPalette();
              setNotice(`Comparing against ${projectSnapshots[0].label}`);
            },
          },
        ]
      : []),
    ...(installPromptEvent
      ? [
          {
            id: "install-helixcanvas",
            title: "Install HelixCanvas",
            subtitle: "Open the browser install prompt for offline app use",
            keywords: "install offline pwa app desktop",
            run: () => {
              closeCommandPalette();
              promptInstallApp();
            },
          },
        ]
      : []),
    ...STARTER_TEMPLATES.map((starterTemplate) => ({
      id: `starter-template-${starterTemplate.id}`,
      title: `Load starter: ${starterTemplate.title}`,
      subtitle: starterTemplate.description,
      keywords: `${starterTemplate.tags.join(" ")} ${starterTemplate.domain} starter template`,
      run: () => {
        closeCommandPalette();
        loadStarterTemplate(starterTemplate);
      },
    })),
    ...DOMAIN_STARTER_KITS.map((starterKit) => ({
      id: `starter-kit-${starterKit.id}`,
      title: `Load starter kit: ${starterKit.title}`,
      subtitle: starterKit.description,
      keywords: `${starterKit.tags.join(" ")} starter kit template domain`,
      run: () => {
        closeCommandPalette();
        applyStarterKit(starterKit);
      },
    })),
    ...FIGURE_FLOWS.map((flow) => ({
      id: `figure-flow-${flow.id}`,
      title: `Build ${flow.title}`,
      subtitle: flow.description,
      keywords: `${flow.domain} ${flow.focusQuery} guided builder figure flow`,
      run: () => {
        closeCommandPalette();
        generateFigureFlow(flow);
      },
    })),
    ...SCIENTIFIC_BUILDERS.map((builder) => ({
      id: `scientific-builder-${builder.id}`,
      title: `Insert ${builder.title}`,
      subtitle: builder.description,
      keywords: `${builder.tags.join(" ")} ${builder.focusQuery} ${builder.variants.map((variant) => variant.title).join(" ")} scientific builder scaffold`,
      run: () => {
        closeCommandPalette();
        insertScientificBuilder(builder);
      },
    })),
    ...DOMAIN_PRESETS.map((preset) => ({
      id: `domain-preset-${preset.id}`,
      title: `Load preset: ${preset.title}`,
      subtitle: preset.description,
      keywords: `${preset.flowId} ${preset.themeId} domain preset scaffold`,
      run: () => {
        closeCommandPalette();
        loadDomainPreset(preset);
      },
    })),
    ...FIGURE_THEMES.map((theme) => ({
      id: `theme-${theme.id}`,
      title: `Apply theme: ${theme.title}`,
      subtitle: theme.description,
      keywords: `${theme.id} palette style theme`,
      run: () => {
        closeCommandPalette();
        applyThemeToCurrentProject(theme);
      },
    })),
    ...VISUAL_QUALITY_PRESETS.map((preset) => ({
      id: `visual-system-${preset.id}`,
      title: `Apply visual system: ${preset.title}`,
      subtitle: preset.description,
      keywords: `${preset.id} visual quality polish art direction style system`,
      run: () => {
        closeCommandPalette();
        applyVisualPresetToCurrentProject(preset);
      },
    })),
    {
      id: "visual-polish-recommended",
      title: `Apply recommended polish: ${recommendedVisualPreset.title}`,
      subtitle: visualQuality.summary,
      keywords: "recommended polish visual quality score art direction",
      run: () => {
        closeCommandPalette();
        applyVisualPresetToCurrentProject(recommendedVisualPreset);
      },
    },
    ...EXPORT_PRESETS.filter((preset) => preset.id !== "custom").map((preset) => ({
      id: `export-preset-${preset.id}`,
      title: `Apply export target: ${preset.title}`,
      subtitle: preset.description,
      keywords: `${preset.id} export target board size`,
      run: () => {
        closeCommandPalette();
        applyExportPresetTarget(preset);
      },
    })),
    {
      id: "export-review-bundle",
      title: "Export review bundle",
      subtitle: "Download a markdown bundle with summary, review notes, and citations",
      keywords: "review export markdown bundle notes citations",
      run: () => {
        closeCommandPalette();
        exportReviewBundle();
      },
    },
  ];
  const paletteQuery = commandPaletteQuery.trim().toLowerCase();
  const visiblePaletteCommands = rawPaletteCommands.filter((command, index) => {
    if (index === 0) {
      return true;
    }

    if (!paletteQuery) {
      return true;
    }

    const searchableText = `${command.title} ${command.subtitle} ${command.keywords}`.toLowerCase();
    return searchableText.includes(paletteQuery);
  });
  const activePaletteIndex = Math.min(commandPaletteIndex, Math.max(visiblePaletteCommands.length - 1, 0));

  return (
    <div className={`app-shell ${canvasFocusMode ? "app-shell--focus" : ""}`}>
      <header className="topbar">
        <div>
          <span className="eyebrow">AI-native biomedical figure studio</span>
          <h1>HelixCanvas</h1>
          <div className="topbar__meta">
            <span className={`status-pill ${online ? "is-online" : "is-offline"}`}>
              {online ? "Online" : "Offline"}
            </span>
            <span className="status-pill">Local-first</span>
            <span className="status-pill">{visualQuality.score}/100 visual</span>
            {installPromptEvent ? <span className="status-pill">Install available</span> : null}
          </div>
        </div>
        <div className="topbar__actions">
          <button
            type="button"
            className={`ghost-button ${canvasFocusMode ? "is-toggled" : ""}`}
            onClick={() => setCanvasFocusMode((value) => !value)}
          >
            {canvasFocusMode ? "Show studio" : "Focus canvas"}
          </button>
          <button type="button" className="ghost-button" onClick={() => openCommandPalette(aiEditPrompt)}>
            Command palette
          </button>
          <button type="button" className="ghost-button" onClick={requestProjectOpen}>
            Open
          </button>
          <button type="button" className="secondary-button" onClick={() => saveProjectFile()}>
            Save
          </button>
          <button type="button" className="primary-button" onClick={exportProjectPng} disabled={exportBusy.png}>
            {exportBusy.png ? "Exporting PNG..." : "Export PNG"}
          </button>
        </div>
      </header>

      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow">Open biomedical illustration platform</span>
          <h2>A quieter canvas-first studio for biomedical figures.</h2>
          <p>
            HelixCanvas keeps open biomedical assets, local project files, provenance, exports,
            and optional AI generation in one composed workspace without making every system shout
            at the same time.
          </p>
          <div className="hero__actions">
            <button
              type="button"
              className="primary-button"
              onClick={() => applyTemplate(TEMPLATES[0])}
            >
              Launch studio
            </button>
            <button
              type="button"
              className="secondary-button"
              onClick={() => loadExampleProject(EXAMPLE_PROJECTS[0])}
            >
              Open real example
            </button>
            {installPromptEvent ? (
              <button
                type="button"
                className="ghost-button"
                onClick={promptInstallApp}
                disabled={installBusy}
              >
                {installBusy ? "Opening install..." : "Install app"}
              </button>
            ) : null}
          </div>
        </div>
        <div className="hero__stats">
          {HERO_KPIS.map((kpi) => (
            <article key={kpi.label} className="stat-card">
              <strong>{kpi.value}</strong>
              <span>{kpi.label}</span>
            </article>
          ))}
        </div>
      </section>

      <section className={`workspace ${canvasFocusMode ? "workspace--focus" : ""}`}>
        <aside className="workspace__sidebar">
          <div className="panel project-panel">
            <div className="panel__head">
              <h3>Local project</h3>
              <span>{hasUnsavedChanges ? "Unsaved edits" : "Saved locally"}</span>
            </div>
            <p className="helper-copy">
              <strong>{project.name}</strong>
              <br />
              {projectFileLabel}
            </p>
            <div className="library-summary">
              <span>{hasUnsavedChanges ? "Unsaved changes" : "Save state clean"}</span>
              <span>{savedProjectUpdatedAt ? "Manual save tracked" : "Not saved yet"}</span>
              <span>{online ? "Online sync lane open" : "Offline-ready workspace"}</span>
            </div>
            <div className="stack-row">
              <button type="button" className="secondary-button" onClick={() => saveProjectFile()}>
                Save
              </button>
              <button type="button" className="ghost-button" onClick={() => saveProjectFile({ saveAs: true })}>
                Save as
              </button>
              <button type="button" className="ghost-button" onClick={requestProjectOpen}>
                Open
              </button>
              <button type="button" className="ghost-button" onClick={exportProjectJson}>
                Download copy
              </button>
              <button type="button" className="ghost-button" onClick={branchFromCurrentProject}>
                Branch
              </button>
            </div>
            {recoveryDraft?.project ? (
              <div className="project-recovery-card">
                <div>
                  <strong>Recovery draft available</strong>
                  <p>
                    {recoveryDraft.reason}
                    {recoveryDraft.capturedAt
                      ? ` · ${new Date(recoveryDraft.capturedAt).toLocaleString()}`
                      : ""}
                  </p>
                </div>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={restoreRecoveryDraft}>
                    Restore draft
                  </button>
                  <button type="button" className="ghost-button" onClick={clearRecoveryDraft}>
                    Clear
                  </button>
                </div>
              </div>
            ) : (
              <p className="helper-copy">
                Resetting the workspace or opening another file keeps the previous draft here so you can recover it.
              </p>
            )}
            {persistenceMessage ? (
              <p className="helper-copy helper-copy--warning">{persistenceMessage}</p>
            ) : null}
            <input
              ref={projectImportInputRef}
              type="file"
              accept=".json,.helixcanvas.json,application/json"
              hidden
              onChange={importProjectFromFile}
            />
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Snapshots</h3>
              <span>{projectSnapshots.length} local checkpoints</span>
            </div>
            <p className="helper-copy">
              Save checkpoints before a major restructure, template swap, or export pass. Snapshots stay local to this browser and can be restored without touching your current file on disk.
            </p>
            <div className="stack-row">
              <input
                className="text-input"
                value={snapshotLabel}
                onChange={(event) => setSnapshotLabel(event.target.value)}
                placeholder="Optional snapshot label"
              />
              <button type="button" className="secondary-button" onClick={() => saveProjectSnapshot()}>
                Save snapshot
              </button>
            </div>
            <div className="inspector-grid">
              <label>
                Compare current figure to
                <select
                  value={compareSnapshotId}
                  onChange={(event) => setCompareSnapshotId(event.target.value)}
                >
                  <option value="">No comparison baseline</option>
                  {projectSnapshots.map((snapshot) => (
                    <option key={snapshot.id} value={snapshot.id}>
                      {snapshot.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="toggle-field">
                Figure branch
                <button type="button" className="ghost-button" onClick={branchFromCurrentProject}>
                  Branch current figure
                </button>
              </label>
            </div>
            {snapshotComparison && compareSnapshot ? (
              <article className="comparison-card">
                <div className="comparison-card__head">
                  <div>
                    <strong>Compared to {compareSnapshot.label}</strong>
                    <p>{new Date(compareSnapshot.createdAt).toLocaleString()}</p>
                  </div>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => setCompareSnapshotId("")}
                  >
                    Clear
                  </button>
                </div>
                <p className="helper-copy">{snapshotComparison.narrative}</p>
                <div className="comparison-grid">
                  <article>
                    <strong>
                      {snapshotComparison.counts.current.nodes} / {snapshotComparison.counts.baseline.nodes}
                    </strong>
                    <span>Nodes now / baseline</span>
                  </article>
                  <article>
                    <strong>
                      {snapshotComparison.counts.current.connectors} / {snapshotComparison.counts.baseline.connectors}
                    </strong>
                    <span>Connectors now / baseline</span>
                  </article>
                  <article>
                    <strong>
                      {snapshotComparison.counts.current.comments} / {snapshotComparison.counts.baseline.comments}
                    </strong>
                    <span>Comments now / baseline</span>
                  </article>
                </div>
                {snapshotComparison.changedNodes.length ? (
                  <div className="comparison-card__section">
                    <strong>Changed layers</strong>
                    <div className="ai-pill-row">
                      {snapshotComparison.changedNodes.map((item) => (
                        <span key={item} className="ai-pill">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {snapshotComparison.addedNodes.length ? (
                  <div className="comparison-card__section">
                    <strong>Added layers</strong>
                    <div className="ai-pill-row">
                      {snapshotComparison.addedNodes.map((item) => (
                        <span key={item} className="ai-pill">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {snapshotComparison.removedNodes.length ? (
                  <div className="comparison-card__section">
                    <strong>Removed layers</strong>
                    <div className="ai-pill-row">
                      {snapshotComparison.removedNodes.map((item) => (
                        <span key={item} className="ai-pill">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {snapshotComparison.changedConnectors.length ? (
                  <div className="comparison-card__section">
                    <strong>Connector changes</strong>
                    <div className="ai-pill-row">
                      {snapshotComparison.changedConnectors.map((item) => (
                        <span key={item} className="ai-pill">
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {snapshotComparison.addedComments.length ? (
                  <div className="comparison-card__section">
                    <strong>New review notes</strong>
                    <div className="ai-list">
                      {snapshotComparison.addedComments.map((item) => (
                        <div key={item} className="ai-list__item">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                {snapshotComparison.resolvedComments?.length ? (
                  <div className="comparison-card__section">
                    <strong>Resolved review notes</strong>
                    <div className="ai-list">
                      {snapshotComparison.resolvedComments.map((item) => (
                        <div key={item} className="ai-list__item">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                {snapshotComparison.reopenedComments?.length ? (
                  <div className="comparison-card__section">
                    <strong>Reopened review notes</strong>
                    <div className="ai-list">
                      {snapshotComparison.reopenedComments.map((item) => (
                        <div key={item} className="ai-list__item">
                          {item}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
                <div className="stack-row">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => branchFromSnapshot(compareSnapshot)}
                  >
                    Branch from baseline
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={exportReviewBundle}
                  >
                    Export review bundle
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => restoreProjectSnapshot(compareSnapshot)}
                  >
                    Restore baseline
                  </button>
                </div>
              </article>
            ) : null}
            <div className="snapshot-list">
              {projectSnapshots.length ? (
                projectSnapshots.map((snapshot) => (
                  <article key={snapshot.id} className="snapshot-card">
                    <div className="snapshot-card__head">
                      <strong>{snapshot.label}</strong>
                      <span>{new Date(snapshot.createdAt).toLocaleString()}</span>
                    </div>
                    <p>
                      {snapshot.project?.name || "HelixCanvas figure"}
                      {snapshot.fileName ? ` · ${snapshot.fileName}` : ""}
                    </p>
                    <div className="stack-row">
                      <button
                        type="button"
                        className={compareSnapshotId === snapshot.id ? "secondary-button" : "ghost-button"}
                        onClick={() =>
                          setCompareSnapshotId((current) => (current === snapshot.id ? "" : snapshot.id))
                        }
                      >
                        {compareSnapshotId === snapshot.id ? "Comparing" : "Compare"}
                      </button>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => restoreProjectSnapshot(snapshot)}
                      >
                        Restore
                      </button>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => branchFromSnapshot(snapshot)}
                      >
                        Branch
                      </button>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => deleteProjectSnapshot(snapshot.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <p className="helper-copy">
                  No snapshots yet. Save one before a big figure revision and it will appear here.
                </p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Export</h3>
              <span>{transparentExport ? "Transparent raster" : "Board background included"}</span>
            </div>
            <p className="helper-copy">
              Export the current figure as SVG, PNG, or PDF. Use higher scale for slides and posters, or transparent PNG when the figure needs to sit on another layout.
            </p>
            <div className="inspector-grid">
              <label>
                Export target
                <select value={exportPresetId} onChange={(event) => setExportPresetId(event.target.value)}>
                  {EXPORT_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Raster scale
                <select value={exportScale} onChange={(event) => setExportScale(Number(event.target.value))}>
                  <option value="1">1x</option>
                  <option value="2">2x</option>
                  <option value="3">3x</option>
                </select>
              </label>
              <label className="toggle-field">
                Background
                <button
                  type="button"
                  className={`ghost-button ${transparentExport ? "is-toggled" : ""}`}
                  onClick={() => setTransparentExport((value) => !value)}
                >
                  {transparentExport ? "Transparent" : "Board color"}
                </button>
              </label>
            </div>
            <div className="stack-row">
              <button type="button" className="secondary-button" onClick={applySelectedExportPreset}>
                Apply target
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={exportProjectPng}
                disabled={exportBusy.png}
              >
                {exportBusy.png ? "Exporting PNG..." : "Download PNG"}
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={exportProjectPdf}
                disabled={exportBusy.pdf}
              >
                {exportBusy.pdf ? "Exporting PDF..." : "Download PDF"}
              </button>
              <button type="button" className="ghost-button" onClick={exportProjectSvg}>
                Download SVG
              </button>
              <button type="button" className="ghost-button" onClick={copyCitationBundle}>
                Copy attributions
              </button>
              <button type="button" className="ghost-button" onClick={exportReviewBundle}>
                Review bundle
              </button>
            </div>
            <div className="library-summary">
              <span>{selectedExportPreset.title}</span>
              <span>{project.board.width} × {project.board.height} board</span>
              <span>{exportScale}x raster output</span>
              <span>{transparentExport ? "PNG alpha on" : "Opaque export"}</span>
            </div>
            <p className="helper-copy">
              PDF export uses a white page when transparency is enabled, since PDF raster export is flattened for broad compatibility.
            </p>
            {selectedExportPreset.id !== "custom" ? (
              <p className="helper-copy">
                {selectedExportPreset.description}
              </p>
            ) : null}
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Reusable components</h3>
              <span>{reusableComponents.length} saved snippets</span>
            </div>
            <p className="helper-copy">
              Turn any selected cluster into a reusable component, then drop it back into later figures as a starting point.
            </p>
            <div className="stack-row">
              <input
                className="text-input"
                value={componentLabel}
                onChange={(event) => setComponentLabel(event.target.value)}
                placeholder="Optional component label"
              />
              <button
                type="button"
                className="secondary-button"
                onClick={saveSelectionAsReusableComponent}
                disabled={!hasNodeSelection}
              >
                Save selection
              </button>
            </div>
            <div className="component-list">
              {reusableComponents.length ? (
                reusableComponents.map((component) => (
                  <article key={component.id} className="component-card">
                    <div className="component-card__head">
                      <strong>{component.label}</strong>
                      <span>{component.nodes.length} layers</span>
                    </div>
                    <p>{new Date(component.createdAt).toLocaleString()}</p>
                    <div className="stack-row">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => insertReusableComponent(component)}
                      >
                        Insert
                      </button>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => deleteReusableComponent(component.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <p className="helper-copy">
                  No saved components yet. Select a motif or pathway cluster and save it here for reuse.
                </p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Starter templates</h3>
              <span>{STARTER_TEMPLATES.length} guided starts</span>
            </div>
            <p className="helper-copy">
              Load a concrete figure archetype when you want the biology, layout, and library focus to start in the right place immediately.
            </p>
            <div className="example-list">
              {STARTER_TEMPLATES.map((starterTemplate) => (
                <StarterTemplateCard
                  key={starterTemplate.id}
                  starterTemplate={starterTemplate}
                  example={starterTemplateExamples[starterTemplate.id]}
                  onLoad={loadStarterTemplate}
                  onLoadExample={loadStarterTemplateExample}
                />
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Domain presets</h3>
              <span>{DOMAIN_PRESETS.length} polished starting points</span>
            </div>
            <p className="helper-copy">
              Load a domain-aware preset when you want the figure type, builder scaffolds, and palette to come together in one move.
            </p>
            <div className="example-list">
              {DOMAIN_PRESETS.map((preset) => (
                <DomainPresetCard key={preset.id} preset={preset} onApply={loadDomainPreset} />
              ))}
            </div>
          </div>

          {selectedFigureFlow ? (
            <div className="panel">
              <div className="panel__head">
                <h3>Figure flows</h3>
                <span>{FIGURE_FLOWS.length} guided builders</span>
              </div>
              <p className="helper-copy">
                Start from a real scientific figure task instead of a blank board. These flows ask for the minimum biology needed, then generate an editable scene graph and optional AI handoff.
              </p>
              <div className="example-list">
                {FIGURE_FLOWS.map((flow) => (
                  <FigureFlowCard
                    key={flow.id}
                    flow={flow}
                    active={flow.id === selectedFigureFlow.id}
                    onSelect={selectFigureFlow}
                    onLoadExample={loadFigureFlowExample}
                  />
                ))}
              </div>
              <div className="figure-flow-form">
                <div className="panel__head">
                  <h4>{selectedFigureFlow.title}</h4>
                  <span>{selectedFigureFlow.domain}</span>
                </div>
                <p className="helper-copy">{selectedFigureFlow.starterPrompt}</p>
                <div className="figure-flow-field-grid">
                  {selectedFigureFlow.questions.map((field) => (
                    <label
                      key={field.id}
                      className={field.type === "textarea" ? "figure-flow-field figure-flow-field--full" : "figure-flow-field"}
                    >
                      {field.label}
                      {field.type === "textarea" ? (
                        <textarea
                          value={selectedFigureFlowAnswers[field.id] ?? ""}
                          onChange={(event) =>
                            updateFigureFlowAnswer(selectedFigureFlow.id, field.id, event.target.value)
                          }
                          placeholder={field.defaultValue}
                        />
                      ) : (
                        <input
                          className="text-input"
                          value={selectedFigureFlowAnswers[field.id] ?? ""}
                          onChange={(event) =>
                            updateFigureFlowAnswer(selectedFigureFlow.id, field.id, event.target.value)
                          }
                          placeholder={field.defaultValue}
                        />
                      )}
                    </label>
                  ))}
                </div>
                <div className="library-summary">
                  <span>{selectedFigureFlow.templateId}</span>
                  <span>{selectedFigureFlow.preferredSourceBucket}</span>
                  <span>{selectedFigureFlow.focusQuery}</span>
                  {selectedFigureFlowExample ? <span>{selectedFigureFlowExample.title}</span> : null}
                </div>
                <div className="stack-row">
                  <button
                    type="button"
                    className="primary-button"
                    onClick={() => generateFigureFlow(selectedFigureFlow)}
                  >
                    Build figure
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => draftFigureFlowWithAi(selectedFigureFlow)}
                    disabled={aiBusy.planning}
                  >
                    {aiBusy.planning ? "Drafting..." : "AI draft from flow"}
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => resetFigureFlowAnswers(selectedFigureFlow.id)}
                  >
                    Reset fields
                  </button>
                  {selectedFigureFlowExample ? (
                    <button
                      type="button"
                      className="ghost-button"
                      onClick={() => loadFigureFlowExample(selectedFigureFlow)}
                    >
                      Open example
                    </button>
                  ) : null}
                </div>
                {selectedFigureFlowResult ? (
                  <div className="ai-summary">
                    <div className="panel__head">
                      <h4>Latest build</h4>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() =>
                          copyTextValue(
                            selectedFigureFlowResult.captionDraft,
                            "Copied figure-flow caption draft",
                          )
                        }
                      >
                        Copy caption
                      </button>
                    </div>
                    <p>{selectedFigureFlowResult.summary}</p>
                    <div className="ai-pill-row">
                      <span className="ai-pill">{selectedFigureFlowResult.matchedAssets.length} matched assets</span>
                      <span className="ai-pill">
                        {selectedFigureFlowResult.missingAssetQueries.length} open searches
                      </span>
                    </div>
                    {selectedFigureFlowResult.matchedAssets.length ? (
                      <div className="ai-list">
                        {selectedFigureFlowResult.matchedAssets.map((match) => (
                          <div key={`${match.role}-${match.assetId}`} className="ai-list__item">
                            {match.role}: {match.title} · {match.sourceLabel}
                          </div>
                        ))}
                      </div>
                    ) : null}
                    {selectedFigureFlowResult.missingAssetQueries.length ? (
                      <div className="ai-list">
                        {selectedFigureFlowResult.missingAssetQueries.map((item) => (
                          <div key={`${item.role}-${item.query}`} className="ai-list__item">
                            Search next: {item.role} · {item.query}
                          </div>
                        ))}
                      </div>
                    ) : null}
                    <p className="helper-copy">Next step: {selectedFigureFlowResult.nextStep}</p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="panel">
            <div className="panel__head">
              <h3>Scientific builders</h3>
              <span>{SCIENTIFIC_BUILDERS.length} insertable scaffolds</span>
            </div>
            <p className="helper-copy">
              Drop in membrane lanes, compartment maps, assay strips, and timelines without rebuilding the scientific structure from scratch.
            </p>
            <div className="example-list">
              {SCIENTIFIC_BUILDERS.map((builder) => (
                <ScientificBuilderCard
                  key={builder.id}
                  builder={builder}
                  styleOptions={SCIENTIFIC_BUILDER_STYLES}
                  selectedStyleId={getScientificBuilderInsertOptions(builder.id).styleId}
                  selectedVariantId={getScientificBuilderInsertOptions(builder.id).variantId}
                  onChangeStyle={(builderId, styleId) => updateScientificBuilderOption(builderId, { styleId })}
                  onChangeVariant={(builderId, variantId) => updateScientificBuilderOption(builderId, { variantId })}
                  onInsert={insertScientificBuilder}
                  onFocusLibrary={focusScientificBuilder}
                />
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Figure themes</h3>
              <span>{FIGURE_THEMES.length} palette systems</span>
            </div>
            <p className="helper-copy">
              Re-skin the current figure without rebuilding it. Themes update the board, connectors, panel frames, and card emphasis colors together.
            </p>
            <div className="example-list">
              {FIGURE_THEMES.map((theme) => (
                <FigureThemeCard
                  key={theme.id}
                  theme={theme}
                  active={activeTheme?.id === theme.id}
                  onApply={applyThemeToCurrentProject}
                />
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Domain starter kits</h3>
              <span>{DOMAIN_STARTER_KITS.length} personal workflows</span>
            </div>
            <p className="helper-copy">
              Jump into real scientific figure archetypes with tuned templates, semantic library focus, and a brief that already speaks the language of the problem.
            </p>
            <div className="example-list">
              {DOMAIN_STARTER_KITS.map((starterKit) => (
                <StarterKitCard
                  key={starterKit.id}
                  starterKit={starterKit}
                  example={
                    starterKit.exampleId
                      ? EXAMPLE_PROJECTS.find((item) => item.id === starterKit.exampleId) ?? null
                      : null
                  }
                  onApply={applyStarterKit}
                  onFocusLibrary={focusStarterKit}
                  onLoadExample={loadStarterKitExample}
                />
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Real-world examples</h3>
              <span>{EXAMPLE_PROJECTS.length} guided figures</span>
            </div>
            <p className="helper-copy">
              Start from actual biology problems instead of placeholders. Each example is editable, source-aware, and designed to teach the interface through a realistic figure.
            </p>
            <div className="example-list">
              {EXAMPLE_PROJECTS.map((example) => (
                <ExampleProjectCard
                  key={example.id}
                  example={example}
                  onLoad={loadExampleProject}
                  onUseBrief={useExampleBrief}
                />
              ))}
            </div>
          </div>

          <div className="panel ai-copilot-panel">
            <div className="panel__head">
              <h3>AI copilot</h3>
              <span>{aiStatus.checking ? "Checking server" : aiConfigured ? aiCredentialLabel : "Offline"}</span>
            </div>
            <textarea
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              placeholder="Describe the figure you need: pathway, assay workflow, graphical abstract, anatomy plate..."
            />
            <p className="helper-copy">
              {aiStatus.checking
                ? "Connecting to the local AI service."
                : aiCredentialDetail}
            </p>
            <details className="ai-key-box" open={!aiConfigured}>
              <summary>Bring your own OpenAI API key</summary>
              <label>
                Session API key
                <input
                  className="text-input"
                  type="password"
                  autoComplete="off"
                  spellCheck="false"
                  value={userOpenAiApiKey}
                  onChange={(event) => setUserOpenAiApiKey(event.target.value)}
                  placeholder="sk-..."
                />
              </label>
              <p className="helper-copy">
                The key is stored only in this browser session and sent to the local HelixCanvas API when you run AI features. It is never written into project files, exported figures, citations, or generated asset metadata.
              </p>
              <div className="stack-row">
                <span className={`status-pill ${aiConfigured ? "is-online" : "is-offline"}`}>
                  {aiConfigured ? "AI ready" : "Waiting for key"}
                </span>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={forgetUserOpenAiApiKey}
                  disabled={!hasUserOpenAiApiKey}
                >
                  Forget key
                </button>
              </div>
            </details>
            <div className="stack-row">
              <button
                type="button"
                className="primary-button"
                onClick={draftWithAi}
                disabled={aiBusy.planning}
              >
                {aiBusy.planning ? "Drafting..." : "AI draft"}
              </button>
              <button type="button" className="secondary-button" onClick={draftFromBrief}>
                Quick draft
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={critiqueWithAi}
                disabled={aiBusy.critique}
              >
                {aiBusy.critique ? "Reviewing..." : "AI critique"}
              </button>
              <button type="button" className="ghost-button" onClick={resetProject}>
                Reset
              </button>
            </div>
            <label>
              Edit current figure
              <input
                className="text-input"
                value={aiEditPrompt}
                onChange={(event) => setAiEditPrompt(event.target.value)}
                placeholder="Make the pathway clearer, tighten the labels, and mark inhibition explicitly"
              />
            </label>
            <div className="stack-row">
              <button
                type="button"
                className="secondary-button"
                onClick={() => editWithAi()}
                disabled={aiBusy.editing}
              >
                {aiBusy.editing ? "Editing..." : "AI edit figure"}
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() => openCommandPalette(aiEditPrompt)}
              >
                Open command palette
              </button>
            </div>
            <div className="ai-image-studio">
              <div className="panel__head">
                <h4>OpenAI Image 2 content</h4>
                <span>{aiStatus.imageModel ?? "gpt-image-2"}</span>
              </div>
              <label>
                Generate a figure element
                <textarea
                  value={aiImagePrompt}
                  onChange={(event) => setAiImagePrompt(event.target.value)}
                  placeholder="Describe a reusable biomedical visual element, panel backdrop, or graphical-abstract component"
                />
              </label>
              <div className="ai-prompt-coach">
                <div>
                  <strong>{imagePromptReadiness.score}/100 prompt readiness</strong>
                  <span>
                    {imagePromptReadiness.missing.length
                      ? `Add: ${imagePromptReadiness.missing.slice(0, 2).join(", ")}`
                      : "Ready for a focused Image API request"}
                  </span>
                </div>
                <div className="ai-pill-row">
                  {imagePromptReadiness.checks.map((check) => (
                    <span
                      key={check.id}
                      className={`ai-pill ${check.passed ? "is-complete" : "is-muted"}`}
                    >
                      {check.label}
                    </span>
                  ))}
                </div>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={engineerImagePrompt}>
                    Engineer prompt
                  </button>
                  <button type="button" className="ghost-button" onClick={copyImageWorkflowPrompt}>
                    Copy workflow JSON
                  </button>
                </div>
              </div>
              <div className="inspector-grid">
                <label>
                  Style
                  <select value={aiImageStyle} onChange={(event) => setAiImageStyle(event.target.value)}>
                    {IMAGE_GENERATION_STYLES.map((style) => (
                      <option key={style.id} value={style.id}>
                        {style.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Size
                  <select value={aiImageSize} onChange={(event) => setAiImageSize(event.target.value)}>
                    {IMAGE_GENERATION_SIZES.map((size) => (
                      <option key={size.id} value={size.id}>
                        {size.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Quality
                  <select value={aiImageQuality} onChange={(event) => setAiImageQuality(event.target.value)}>
                    {IMAGE_GENERATION_QUALITIES.map((quality) => (
                      <option key={quality.id} value={quality.id}>
                        {quality.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Format
                  <select value={aiImageFormat} onChange={(event) => setAiImageFormat(event.target.value)}>
                    {IMAGE_GENERATION_FORMATS.map((format) => (
                      <option key={format.id} value={format.id}>
                        {format.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="stack-row">
                <button
                  type="button"
                  className="primary-button"
                  onClick={generateImageWithAi}
                  disabled={aiBusy.generatingImage || !aiConfigured}
                >
                  {aiBusy.generatingImage ? "Generating..." : "Generate and place"}
                </button>
                <span className="status-pill">
                  {aiConfigured ? "Stored as user-generated asset" : "Needs API key"}
                </span>
              </div>
              {lastGeneratedAsset ? (
                <div className="ai-generated-preview">
                  <img src={lastGeneratedAsset.previewUrl} alt={lastGeneratedAsset.title} />
                  <div>
                    <strong>{lastGeneratedAsset.title}</strong>
                    <span>{lastGeneratedAsset.originLabel}</span>
                  </div>
                </div>
              ) : null}
            </div>
            {aiPlan ? (
              <div className="ai-summary">
                <div className="panel__head">
                  <h4>{aiPlan.title}</h4>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => copyTextValue(aiPlan.captionDraft, "Copied AI caption draft")}
                  >
                    Copy caption
                  </button>
                </div>
                <p>{aiPlan.summary}</p>
                <div className="ai-pill-row">
                  <span className="ai-pill">{aiPlan.templateId}</span>
                  <span className="ai-pill">{aiPlan.panelSequence.length} panels</span>
                </div>
                <div className="ai-list">
                  {aiPlan.callouts.map((callout) => (
                    <div key={callout} className="ai-list__item">
                      {callout}
                    </div>
                  ))}
                </div>
                <p className="helper-copy">Next step: {aiPlan.nextStep}</p>
              </div>
            ) : null}
            {aiEditResult ? (
              <div className="ai-summary">
                <div className="panel__head">
                  <h4>AI edit result</h4>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => copyTextValue(aiEditResult.followUp, "Copied AI follow-up note")}
                  >
                    Copy follow-up
                  </button>
                </div>
                <p>{aiEditResult.summary}</p>
                <div className="ai-pill-row">
                  <span className="ai-pill">{aiEditResult.actions.length} actions</span>
                  <span className="ai-pill">{aiEditResult.confidence}</span>
                </div>
                <div className="ai-list">
                  {aiEditResult.actions.map((action, index) => (
                    <div key={`${action.actionType}-${index}`} className="ai-list__item">
                      {action.actionType.replaceAll("_", " ")}
                    </div>
                  ))}
                </div>
                <p className="helper-copy">Next step: {aiEditResult.followUp}</p>
              </div>
            ) : null}
          </div>

          {aiSuggestions.length ? (
            <div className="panel">
              <div className="panel__head">
                <h3>AI asset suggestions</h3>
                <span>{aiSuggestions.length} prompts</span>
              </div>
              <div className="ai-suggestion-list">
                {aiSuggestions.map((suggestion) => (
                  <article key={`${suggestion.query}-${suggestion.preferredSourceBucket}`} className="ai-suggestion">
                    <div className="ai-suggestion__head">
                      <div>
                        <h4>{suggestion.query}</h4>
                        <p>{suggestion.rationale}</p>
                      </div>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => focusSuggestionSearch(suggestion)}
                      >
                        Focus search
                      </button>
                    </div>
                    <div className="ai-pill-row">
                      <span className="ai-pill">{suggestion.preferredSourceBucket}</span>
                    </div>
                    <div className="ai-match-list">
                      {suggestion.matches.length ? (
                        suggestion.matches.slice(0, 2).map((asset) => (
                          <button
                            key={asset.id}
                            type="button"
                            className="ai-match-card"
                            onClick={() => addAssetToCanvas(asset)}
                          >
                            <strong>{asset.title}</strong>
                            <span>{asset.sourceLabel}</span>
                          </button>
                        ))
                      ) : (
                        <p className="helper-copy">
                          No local matches yet. Try importing a custom asset or broadening the search.
                        </p>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          ) : null}

          <div className="panel library-panel">
            <div className="panel__head">
              <h3>Source-aware library</h3>
              <span>
                {libraryStats.totalAssets
                  ? `${libraryStats.totalAssets} built-in assets across ${libraryStats.packCount} packs`
                  : "Loading library"}
              </span>
            </div>
            {libraryPacks.length ? (
              <div className="pack-list">
                {libraryPacks.map((pack) => (
                  <PackCard
                    key={pack.id}
                    pack={pack}
                    active={packFilter === pack.id}
                    onFocusPack={focusPack}
                  />
                ))}
              </div>
            ) : null}
            <input
              className="text-input"
              value={libraryQuery}
              onChange={(event) => setLibraryQuery(event.target.value)}
              placeholder="Search proteins, microscopy, cell membrane..."
            />
            <div className="filter-row">
              <select value={sourceFilter} onChange={(event) => setSourceFilter(event.target.value)}>
                {SOURCE_FILTERS.map((filter) => (
                  <option key={filter.id} value={filter.id}>
                    {filter.label}
                  </option>
                ))}
              </select>
              <select value={packFilter} onChange={(event) => focusPack(event.target.value)}>
                {packOptions.map((pack) => (
                  <option key={pack.id} value={pack.id}>
                    {pack.title}
                  </option>
                ))}
              </select>
              <select
                value={categoryFilter}
                onChange={(event) => setCategoryFilter(event.target.value)}
              >
                {categories.map((category) => (
                  <option key={category} value={category}>
                    {category === "all" ? "All categories" : formatDisplayCategory(category)}
                  </option>
                ))}
              </select>
              <select value={sortMode} onChange={(event) => setSortMode(event.target.value)}>
                {SORT_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="library-summary">
              <span>{libraryStats.packCount} packs</span>
              <span>{libraryStats.readyPackCount} validated</span>
              <span>{libraryStats.categories} categories</span>
              <span>{favoriteAssetIds.length} saved</span>
              <span>{recentAssetIds.length} recent</span>
              <span>{usedAssetIds.length} on canvas</span>
              <span>{filteredLibrary.length} matching current focus</span>
            </div>
            {deferredQuery ? (
              <p className="helper-copy">
                Semantic retrieval expands biomedical aliases, so queries like <code>microscopy</code>, <code>macrophage</code>, or <code>complement</code> surface related assets even when the exact word is missing from the title.
              </p>
            ) : null}
            {relatedSearchQueries.length ? (
              <div className="related-searches">
                <strong>Try next</strong>
                <div className="ai-pill-row">
                  {relatedSearchQueries.map((query) => (
                    <button
                      key={query}
                      type="button"
                      className="ghost-button related-search-chip"
                      onClick={() => useRelatedSearchQuery(query)}
                    >
                      {query}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
            <AssetShelf title="Saved assets" assets={favoriteAssets} onAdd={addAssetToCanvas} />
            <AssetShelf title="Recent assets" assets={recentAssets} onAdd={addAssetToCanvas} />
            <div className="asset-grid">
              {libraryStatus === "loading" ? <p>Indexing asset packs...</p> : null}
              {libraryStatus === "error" ? (
                <p>
                  The local library pack manifest is missing. Run <code>npm run build:library</code>{" "}
                  after cloning Bioicons.
                </p>
              ) : null}
              {filteredLibrary.slice(0, 80).map((asset) => (
                <AssetCard
                  key={asset.id}
                  asset={asset}
                  onAdd={addAssetToCanvas}
                  active={selectedNodes.some((node) => node.assetId === asset.id)}
                  onSelectSource={focusSource}
                  onSelectPack={focusPack}
                  onToggleFavorite={toggleFavorite}
                  favorite={favoriteAssetIds.includes(asset.id)}
                  used={usedAssetIds.includes(asset.id)}
                />
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>FigureLabs imports</h3>
              <span>User-owned asset lane</span>
            </div>
            <p className="helper-copy">
              Bundle your own FigureLabs SVG or PNG exports here instead of scraping public
              gallery content with unclear reuse rights.
            </p>
            <label className="upload-button">
              Upload SVG or PNG
              <input type="file" accept=".svg,.png,image/svg+xml,image/png" onChange={importFromFile} />
            </label>
            <div className="stack-row">
              <input
                className="text-input"
                value={importUrl}
                onChange={(event) => setImportUrl(event.target.value)}
                placeholder="Paste a FigureLabs or CDN asset URL"
              />
              <button type="button" className="secondary-button" onClick={importFromUrl}>
                Add URL
              </button>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Servier kit downloads</h3>
              <span>{SERVIER_KITS.length} official PPTX bundles</span>
            </div>
            <div className="kit-list">
              {SERVIER_KITS.map((kit) => (
                <KitCard key={kit.id} kit={kit} />
              ))}
            </div>
          </div>
        </aside>

        <main className="workspace__canvas">
          <div className="panel panel--compact">
            <div className="studio-toolbar">
              <div>
                <span className="eyebrow">Workbench</span>
                <h3>{project.name}</h3>
              </div>
              <div className="studio-toolbar__actions">
                <button
                  type="button"
                  className="ghost-button"
                  onClick={undoProject}
                  disabled={!canUndo}
                >
                  Undo
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={redoProject}
                  disabled={!canRedo}
                >
                  Redo
                </button>
                <button
                  type="button"
                  className={`ghost-button ${snapToGrid ? "is-toggled" : ""}`}
                  onClick={() => setSnapToGrid((value) => !value)}
                >
                  Snap {snapToGrid ? "On" : "Off"}
                </button>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => applyVisualPresetToCurrentProject(recommendedVisualPreset)}
                >
                  Polish figure
                </button>
                <button type="button" className="ghost-button" onClick={smartTidySelection}>
                  Smart tidy
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => snapNodesToDesignRhythm(hasNodeSelection ? { nodeIds: selectedNodeIds } : {})}
                >
                  Snap rhythm
                </button>
                <button type="button" className="ghost-button" onClick={() => addShape("card")}>
                  Add card
                </button>
                <button type="button" className="ghost-button" onClick={() => addShape("circle")}>
                  Add circle
                </button>
                <button type="button" className="ghost-button" onClick={addText}>
                  Add text
                </button>
                <button type="button" className="ghost-button" onClick={() => addAnnotationBlock("callout")}>
                  Callout
                </button>
                <button type="button" className="ghost-button" onClick={() => addAnnotationBlock("legend")}>
                  Legend
                </button>
                <button type="button" className="ghost-button" onClick={() => addAnnotationBlock("scale-bar")}>
                  Scale bar
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={hasNodeSelection ? addCommentOnSelection : addBoardComment}
                >
                  Comment
                </button>
                <button type="button" className="ghost-button" onClick={addConnector}>
                  Add connector
                </button>
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => openCommandPalette(aiEditPrompt)}
                >
                  Command palette
                </button>
              </div>
            </div>
            <div className="studio-toolbar__footer">
              <div className="zoom-control">
                <span>Zoom</span>
                <input
                  type="range"
                  min="0.45"
                  max="1.3"
                  step="0.01"
                  value={zoom}
                  onChange={(event) => setZoom(Number(event.target.value))}
                />
                <strong>{Math.round(zoom * 100)}%</strong>
              </div>
              <div className="toolbar-hints">
                <span>Cmd/Ctrl+Z undo</span>
                <span>Cmd/Ctrl+K commands</span>
                <span>Shift-click multi-select</span>
                <span>Cmd/Ctrl+C/V fragments</span>
                <span>Cmd/Ctrl+Shift+C/V style</span>
                <span>[ ] rotate · Cmd/Ctrl+[ ] order</span>
              </div>
              <div className="template-row">
                {TEMPLATES.map((template) => (
                  <button
                    key={template.id}
                    type="button"
                    className="template-pill"
                    onClick={() => applyTemplate(template)}
                  >
                    {template.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="canvas-art-direction">
            <div className="canvas-art-direction__score">
              <span className="eyebrow">Visual quality</span>
              <strong>{visualQuality.score}/100 · {visualQuality.grade}</strong>
              <p>{visualQuality.summary}</p>
            </div>
            <div className="quality-meter" aria-label={`Visual quality score ${visualQuality.score} of 100`}>
              <span style={{ width: `${visualQuality.score}%` }} />
            </div>
            <div className="quality-chip-row">
              {visualQuality.checks.slice(0, 4).map((check) => (
                <span key={check.id} className={check.score < 72 ? "quality-chip is-warning" : "quality-chip"}>
                  {check.title}: {check.score}
                </span>
              ))}
            </div>
            <div className="visual-action-row">
              {visualPolishActions.slice(0, 2).map((action) => (
                <button
                  key={action.id}
                  type="button"
                  className="visual-action-button"
                  onClick={() => runVisualPolishAction(action.id)}
                >
                  <strong>{action.title}</strong>
                  <span>{action.impact}</span>
                </button>
              ))}
            </div>
            <div className="canvas-art-direction__actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => applyVisualPresetToCurrentProject(recommendedVisualPreset)}
              >
                Apply {recommendedVisualPreset.title}
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={() => applyVisualPresetToSelection(recommendedVisualPreset)}
              >
                {hasNodeSelection ? "Polish selection" : "Polish figure"}
              </button>
            </div>
          </div>

          <div className="canvas-frame">
            <div className="canvas-stage">
              <div
                className="canvas-board"
                ref={boardRef}
                style={{
                  width: project.board.width,
                  height: project.board.height,
                  background: project.board.background,
                  transform: `scale(${zoom})`,
                  transformOrigin: "top left",
                }}
                onPointerDown={handleCanvasPointerDown}
              >
                <svg
                  className="connector-layer"
                  viewBox={`0 0 ${project.board.width} ${project.board.height}`}
                >
                  {project.connectors.map((connector) => {
                    const isSelected = selection?.kind === "connector" && selection.id === connector.id;
                    const resolvedConnector = resolveConnectorAnchors(connector, project.nodes);
                    const geometry = buildConnectorGeometry(resolvedConnector);
                    const strokeDasharray = getConnectorStrokeDasharray(connector);
                    const arrowHead =
                      resolvedConnector.kind === "activation"
                        ? buildConnectorArrowHead(geometry.endSegment)
                        : null;
                    const inhibitionBar =
                      resolvedConnector.kind === "inhibition"
                        ? buildConnectorInhibitionBar(geometry.endSegment)
                        : null;
                    return (
                      <g key={connector.id}>
                        <path
                          d={geometry.path}
                          fill="none"
                          stroke="transparent"
                          strokeWidth={Math.max(18, connector.strokeWidth + 12)}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            setSelection({ kind: "connector", id: connector.id });
                          }}
                        />
                        <path
                          d={geometry.path}
                          fill="none"
                          stroke={connector.stroke}
                          strokeWidth={connector.strokeWidth}
                          strokeDasharray={strokeDasharray || undefined}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          pointerEvents="none"
                        />
                        {arrowHead ? (
                          <polygon points={arrowHead} fill={connector.stroke} pointerEvents="none" />
                        ) : null}
                        {inhibitionBar ? (
                          <line
                            x1={inhibitionBar.x1}
                            y1={inhibitionBar.y1}
                            x2={inhibitionBar.x2}
                            y2={inhibitionBar.y2}
                            stroke={connector.stroke}
                            strokeWidth={Math.max(3, connector.strokeWidth - 0.5)}
                            strokeDasharray={strokeDasharray || undefined}
                            strokeLinecap="round"
                            pointerEvents="none"
                          />
                        ) : null}
                        {connector.label ? (
                          <text
                            x={geometry.label.x}
                            y={geometry.label.y}
                            textAnchor="middle"
                            fontSize="13"
                            fontWeight="700"
                            fontFamily={getFontFamilyStack("grotesk")}
                            fill={connector.stroke}
                            stroke="#ffffff"
                            strokeWidth="4"
                            paintOrder="stroke"
                            pointerEvents="none"
                          >
                            {connector.label}
                          </text>
                        ) : null}
                        {isSelected ? (
                          <>
                            <circle
                              cx={resolvedConnector.from.x}
                              cy={resolvedConnector.from.y}
                              r="9"
                              fill="#ffffff"
                              stroke={connector.stroke}
                              strokeWidth="3"
                              onPointerDown={(event) => {
                                event.stopPropagation();
                                setDragState({
                                  kind: "connector",
                                  id: connector.id,
                                  handle: "from",
                                });
                              }}
                            />
                            <circle
                              cx={resolvedConnector.to.x}
                              cy={resolvedConnector.to.y}
                              r="9"
                              fill="#ffffff"
                              stroke={connector.stroke}
                              strokeWidth="3"
                              onPointerDown={(event) => {
                                event.stopPropagation();
                                setDragState({
                                  kind: "connector",
                                  id: connector.id,
                                  handle: "to",
                                });
                              }}
                            />
                            {geometry.route === "curve" && geometry.curveHandle ? (
                              <>
                                <line
                                  className="connector-curve-guide"
                                  x1={(resolvedConnector.from.x + resolvedConnector.to.x) / 2}
                                  y1={(resolvedConnector.from.y + resolvedConnector.to.y) / 2}
                                  x2={geometry.curveHandle.x}
                                  y2={geometry.curveHandle.y}
                                />
                                <circle
                                  className="connector-curve-handle"
                                  cx={geometry.curveHandle.x}
                                  cy={geometry.curveHandle.y}
                                  r="8"
                                  onPointerDown={(event) => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    setDragState({
                                      kind: "connector-curve",
                                      id: connector.id,
                                    });
                                  }}
                                />
                              </>
                            ) : null}
                          </>
                        ) : null}
                      </g>
                    );
                  })}
                </svg>

                {project.nodes.map((node) => {
                  const isSelected = isNodeSelected(selection, node.id);

                  if (node.hidden) {
                    return null;
                  }

                  if (node.type === "asset") {
                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={`node node--asset ${isSelected ? "is-selected" : ""} ${
                          node.role === "panel-frame" ? "node--panel" : ""
                        } ${
                          node.groupId ? "is-grouped" : ""
                        } ${
                          node.locked ? "is-locked" : ""
                        }`}
                        style={{
                          left: node.x,
                          top: node.y,
                          width: node.w,
                          height: node.h,
                          opacity: node.opacity,
                          transform: getNodeTransformStyle(node),
                          filter: getNodeEffectStyle(node),
                          ...getAssetMaskStyle(node),
                        }}
                        onPointerDown={(event) => handleNodePointerDown(node, event)}
                      >
                        <img
                          src={node.assetUrl}
                          alt={node.title}
                          draggable="false"
                          style={getAssetImageStyle(node)}
                        />
                      </button>
                    );
                  }

                  if (node.type === "text") {
                    return (
                      <button
                        key={node.id}
                        type="button"
                        className={`node node--text ${isSelected ? "is-selected" : ""} ${
                          node.role === "panel-label" ? "node--panel-label" : ""
                        } ${
                          node.groupId ? "is-grouped" : ""
                        } ${
                          node.locked ? "is-locked" : ""
                        }`}
                        style={{
                          left: node.x,
                          top: node.y - node.fontSize,
                          width: node.w,
                          opacity: node.opacity,
                          transform: getNodeTransformStyle(node),
                          filter: getNodeEffectStyle(node),
                          color: node.color,
                          fontSize: node.fontSize,
                          fontWeight: node.fontWeight,
                          fontFamily: getFontFamilyStack(node.fontFamily),
                          lineHeight: node.lineHeight,
                          textAlign: node.textAlign,
                        }}
                        onPointerDown={(event) => handleNodePointerDown(node, event)}
                      >
                        {node.text}
                      </button>
                    );
                  }

                  return (
                    <button
                      key={node.id}
                      type="button"
                      className={`node node--shape ${isSelected ? "is-selected" : ""} ${
                        node.role === "panel-frame" ? "node--panel" : ""
                      } ${
                        node.groupId ? "is-grouped" : ""
                      } ${
                        node.locked ? "is-locked" : ""
                      }`}
                      style={{
                        left: node.x,
                        top: node.y,
                        width: node.w,
                        height: node.h,
                        opacity: node.opacity,
                        transform: getNodeTransformStyle(node),
                        filter: getNodeEffectStyle(node),
                        background: node.fill,
                        borderColor: node.stroke,
                        borderWidth: node.strokeWidth ?? 2,
                        color: node.color,
                        borderRadius:
                          node.shape === "circle"
                            ? "999px"
                            : node.shape === "card"
                              ? node.radius ?? 24
                              : node.radius ?? 16,
                      }}
                      onPointerDown={(event) => handleNodePointerDown(node, event)}
                    >
                      {node.text}
                    </button>
                  );
                })}

                {selectionTransformBox ? (
                  <div
                    className={`transform-box ${hasLockedSelectedNodes ? "is-locked" : ""}`}
                    style={{
                      left: selectionTransformBox.left,
                      top: selectionTransformBox.top,
                      width: selectionTransformBox.width,
                      height: selectionTransformBox.height,
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="transform-rotate-handle"
                      aria-label="Rotate selection"
                      title="Drag to rotate. Hold Shift for 15° snapping."
                      onPointerDown={(event) => startSelectionTransform("rotate", event)}
                    />
                    {TRANSFORM_HANDLES.map((handle) => (
                      <button
                        key={handle.id}
                        type="button"
                        className={`transform-handle transform-handle--${handle.id}`}
                        aria-label={handle.label}
                        title={`${handle.label}${CORNER_TRANSFORM_HANDLES.has(handle.id) ? " · Shift toggles aspect lock" : ""}`}
                        onPointerDown={(event) => startSelectionTransform(handle.id, event)}
                      />
                    ))}
                  </div>
                ) : null}

                {commentsVisible
                  ? positionedComments.map(({ comment, position }, index) => {
                      const isSelected =
                        selection?.kind === "comment" && selection.id === comment.id;

                      return (
                        <button
                          key={comment.id}
                          type="button"
                          className={`review-pin ${isSelected ? "is-selected" : ""} ${
                            comment.status === "resolved" ? "is-resolved" : ""
                          }`}
                          style={{
                            left: position.x,
                            top: position.y,
                          }}
                          title={`${position.targetLabel} · ${comment.author}`}
                          onPointerDown={(event) => {
                            event.stopPropagation();
                            setSelection({ kind: "comment", id: comment.id });
                          }}
                        >
                          <span>{index + 1}</span>
                        </button>
                      );
                    })
                  : null}

                {marqueeRect ? (
                  <div
                    className="selection-marquee"
                    style={{
                      left: marqueeRect.left,
                      top: marqueeRect.top,
                      width: marqueeRect.width,
                      height: marqueeRect.height,
                    }}
                  />
                ) : null}

                {dragGuides.map((guide) =>
                  guide.orientation === "vertical" ? (
                    <div
                      key={`vertical-${guide.x}-${guide.start}-${guide.end}`}
                      className="alignment-guide alignment-guide--vertical"
                      style={{
                        left: guide.x,
                        top: guide.start,
                        height: Math.max(0, guide.end - guide.start),
                      }}
                    />
                  ) : (
                    <div
                      key={`horizontal-${guide.y}-${guide.start}-${guide.end}`}
                      className="alignment-guide alignment-guide--horizontal"
                      style={{
                        left: guide.start,
                        top: guide.y,
                        width: Math.max(0, guide.end - guide.start),
                      }}
                    />
                  ),
                )}
              </div>
            </div>
          </div>
        </main>

        <aside className="workspace__inspector">
          <div className="panel visual-director-panel">
            <div className="panel__head">
              <h3>Visual director</h3>
              <span>{activeVisualPreset?.title ?? "No system applied"}</span>
            </div>
            <p className="helper-copy">
              Score: <strong>{visualQuality.score}/100</strong> · {visualQuality.grade}. Presets respect locked layers
              and keep every object editable.
            </p>
            <div className="quality-meter quality-meter--large">
              <span style={{ width: `${visualQuality.score}%` }} />
            </div>
            <div className="quality-check-list">
              {visualQuality.checks.map((check) => (
                <article key={check.id} className={check.score < 72 ? "quality-check is-warning" : "quality-check"}>
                  <div>
                    <strong>{check.title}</strong>
                    <p>{check.detail}</p>
                  </div>
                  <span>{check.score}</span>
                </article>
              ))}
            </div>
            <div className="visual-next-list">
              <strong>Next polish moves</strong>
              {visualPolishActions.map((action) => (
                <button
                  key={action.id}
                  type="button"
                  className="visual-next-action"
                  onClick={() => runVisualPolishAction(action.id)}
                >
                  <span>{action.title}</span>
                  <small>{action.description}</small>
                </button>
              ))}
            </div>
            <div className="inspector-grid">
              <label>
                Design system
                <select
                  value={selectedVisualPresetId}
                  onChange={(event) => setSelectedVisualPresetId(event.target.value)}
                >
                  {VISUAL_QUALITY_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.title}
                    </option>
                  ))}
                </select>
              </label>
              <label className="toggle-field">
                Recommended
                <button
                  type="button"
                  className="ghost-button"
                  onClick={() => setSelectedVisualPresetId(recommendedVisualPreset.id)}
                >
                  {recommendedVisualPreset.title}
                </button>
              </label>
            </div>
            <div className="visual-preset-list">
              {VISUAL_QUALITY_PRESETS.map((preset) => (
                <VisualPresetCard
                  key={preset.id}
                  preset={preset}
                  active={activeVisualPreset?.id === preset.id}
                  recommended={recommendedVisualPreset.id === preset.id}
                  onApply={applyVisualPresetToCurrentProject}
                />
              ))}
            </div>
            <div className="stack-row">
              <button
                type="button"
                className="primary-button"
                onClick={() => applyVisualPresetToCurrentProject(selectedVisualPreset)}
              >
                Apply selected system
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => applyVisualPresetToSelection(selectedVisualPreset)}
              >
                {hasNodeSelection ? "Polish selection" : "Polish whole figure"}
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={editVisualDesignWithAi}
                disabled={aiBusy.editing}
              >
                {aiBusy.editing ? "AI editing..." : "AI art edit"}
              </button>
              <button type="button" className="ghost-button" onClick={copyVisualDesignBrief}>
                Copy AI brief
              </button>
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Selection inspector</h3>
              <span>{selectionLabel}</span>
            </div>
            {!hasNodeSelection && !selectedConnector && !selectedComment ? (
              <p className="helper-copy">
                Select an object on the board to edit copy, layout, appearance, and citation data.
              </p>
            ) : null}

            {hasNodeSelection && !selectedNode ? (
              <div className="inspector-stack">
                <p className="helper-copy">
                  Batch editing is active for {selectedNodes.length} layers. Use alignment, visibility,
                  locking, duplication, and order controls together.
                </p>
                <div className="stack-row">
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={toggleSelectedNodesHidden}
                  >
                    {allSelectedNodesHidden ? "Show selected" : "Hide selected"}
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={toggleSelectedNodesLocked}
                  >
                    {allSelectedNodesLocked ? "Unlock selected" : "Lock selected"}
                  </button>
                </div>
                {hasLockedSelectedNodes ? (
                  <p className="helper-copy">
                    One or more selected layers are locked. Unlock them before moving, aligning, or duplicating the set.
                  </p>
                ) : null}
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={groupSelection}>
                    Group selection
                  </button>
                  <button type="button" className="ghost-button" onClick={addCommentOnSelection}>
                    Comment on selection
                  </button>
                  <button type="button" className="ghost-button" onClick={saveSelectionAsReusableComponent}>
                    Save as component
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={ungroupSelection}
                    disabled={!selectedNodes.some((node) => node.groupId)}
                  >
                    Ungroup
                  </button>
                  {sharedGroupId && !isWholeGroupSelected ? (
                    <button type="button" className="ghost-button" onClick={selectSharedGroup}>
                      Select full group
                    </button>
                  ) : null}
                </div>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={copySelectedStyle}>
                    Copy lead style
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={pasteStyleToSelection}
                    disabled={styleClipboard?.kind !== "node-style" || hasLockedSelectedNodes}
                  >
                    Paste style
                  </button>
                </div>
                <div className="transform-action-grid">
                  <button
                    type="button"
                    className={`ghost-button ${transformAspectLocked ? "is-toggled" : ""}`}
                    onClick={() => setTransformAspectLocked((value) => !value)}
                  >
                    Aspect {transformAspectLocked ? "locked" : "free"}
                  </button>
                  <button type="button" className="ghost-button" onClick={() => flipSelection("horizontal")}>
                    Flip H
                  </button>
                  <button type="button" className="ghost-button" onClick={() => flipSelection("vertical")}>
                    Flip V
                  </button>
                  <button type="button" className="ghost-button" onClick={() => rotateSelectionBy(-90)}>
                    Rotate -90°
                  </button>
                  <button type="button" className="ghost-button" onClick={() => rotateSelectionBy(90)}>
                    Rotate +90°
                  </button>
                  <button type="button" className="ghost-button" onClick={fitSelectionToBoard}>
                    Fit board
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => matchSelectionSize("width")}
                    disabled={selectedNodes.length < 2}
                  >
                    Match width
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => matchSelectionSize("height")}
                    disabled={selectedNodes.length < 2}
                  >
                    Match height
                  </button>
                </div>
                <div className="batch-action-grid">
                  <button type="button" className="secondary-button" onClick={() => alignSelection("left")}>
                    Align left
                  </button>
                  <button type="button" className="secondary-button" onClick={() => alignSelection("center")}>
                    Align center
                  </button>
                  <button type="button" className="secondary-button" onClick={() => alignSelection("right")}>
                    Align right
                  </button>
                  <button type="button" className="secondary-button" onClick={() => alignSelection("top")}>
                    Align top
                  </button>
                  <button type="button" className="secondary-button" onClick={() => alignSelection("middle")}>
                    Align middle
                  </button>
                  <button type="button" className="secondary-button" onClick={() => alignSelection("bottom")}>
                    Align bottom
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => distributeSelection("horizontal")}
                    disabled={selectedNodes.length < 3}
                  >
                    Distribute X
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => distributeSelection("vertical")}
                    disabled={selectedNodes.length < 3}
                  >
                    Distribute Y
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => arrangeSelection("row")}
                    disabled={selectedNodes.length < 2}
                  >
                    Tidy row
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => arrangeSelection("column")}
                    disabled={selectedNodes.length < 2}
                  >
                    Tidy column
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => arrangeSelection("grid")}
                    disabled={selectedNodes.length < 3}
                  >
                    Tidy grid
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => arrangeSelection("radial")}
                    disabled={selectedNodes.length < 3}
                  >
                    Radial ring
                  </button>
                </div>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={duplicateSelection}>
                    Duplicate selection
                  </button>
                  <button type="button" className="ghost-button" onClick={copySceneSelection}>
                    Copy fragment
                  </button>
                  <button type="button" className="ghost-button" onClick={cutSceneSelection}>
                    Cut fragment
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={pasteSceneClipboard}
                    disabled={!sceneClipboard}
                  >
                    Paste fragment
                  </button>
                  <button type="button" className="ghost-button" onClick={bringForward}>
                    Bring forward
                  </button>
                  <button type="button" className="ghost-button" onClick={bringToFront}>
                    To front
                  </button>
                  <button type="button" className="ghost-button" onClick={sendBackward}>
                    Send back
                  </button>
                  <button type="button" className="ghost-button" onClick={sendToBack}>
                    To back
                  </button>
                </div>
              </div>
            ) : null}

            {selectedNode ? (
              <div className="inspector-stack">
                <div className="stack-row">
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => toggleNodeHidden(selectedNode.id)}
                  >
                    {selectedNode.hidden ? "Show layer" : "Hide layer"}
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => toggleNodeLocked(selectedNode.id)}
                  >
                    {selectedNode.locked ? "Unlock layer" : "Lock layer"}
                  </button>
                  {selectedNode.groupId ? (
                    <>
                      <button type="button" className="ghost-button" onClick={selectSharedGroup}>
                        Select group
                      </button>
                      <button type="button" className="ghost-button" onClick={ungroupSelection}>
                        Ungroup
                      </button>
                    </>
                  ) : null}
                  <button type="button" className="ghost-button" onClick={addCommentOnSelection}>
                    Add comment
                  </button>
                  <button type="button" className="ghost-button" onClick={saveSelectionAsReusableComponent}>
                    Save as component
                  </button>
                </div>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={copySelectedStyle}>
                    Copy style
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={pasteStyleToSelection}
                    disabled={styleClipboard?.kind !== "node-style" || selectedNode.locked}
                  >
                    Paste style
                  </button>
                </div>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={copySceneSelection}>
                    Copy fragment
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={cutSceneSelection}
                    disabled={selectedNode.locked}
                  >
                    Cut fragment
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={pasteSceneClipboard}
                    disabled={!sceneClipboard}
                  >
                    Paste fragment
                  </button>
                </div>

                {selectedNode.hidden ? (
                  <p className="helper-copy">
                    This layer is hidden on the canvas and excluded from figure export until you show it again.
                  </p>
                ) : null}

                {selectedNode.locked ? (
                  <p className="helper-copy">
                    This layer is locked. Unlock it to edit, move, duplicate, or delete it.
                  </p>
                ) : null}

                {selectedNode.groupId ? (
                  <p className="helper-copy">
                    {describeGroup(selectedNode.groupId, sharedGroupNodeIds.length || 1)}. Clicking one member selects and drags the full set.
                  </p>
                ) : (
                  <p className="helper-copy">
                    Shift-click additional layers, then use the batch inspector to group them into one movable set.
                  </p>
                )}

                <div className="transform-action-grid">
                  <button
                    type="button"
                    className={`ghost-button ${transformAspectLocked ? "is-toggled" : ""}`}
                    onClick={() => setTransformAspectLocked((value) => !value)}
                  >
                    Aspect {transformAspectLocked ? "locked" : "free"}
                  </button>
                  <button type="button" className="ghost-button" onClick={() => flipSelection("horizontal")}>
                    Flip H
                  </button>
                  <button type="button" className="ghost-button" onClick={() => flipSelection("vertical")}>
                    Flip V
                  </button>
                  <button type="button" className="ghost-button" onClick={() => rotateSelectionBy(-90)}>
                    Rotate -90°
                  </button>
                  <button type="button" className="ghost-button" onClick={() => rotateSelectionBy(90)}>
                    Rotate +90°
                  </button>
                  <button type="button" className="ghost-button" onClick={fitSelectionToBoard}>
                    Fit board
                  </button>
                </div>

                <fieldset className="inspector-fieldset" disabled={selectedNode.locked}>
                  <label>
                    Visual effect
                    <select
                      value={selectedNode.effect ?? "none"}
                      onChange={(event) => updateSelectedNode({ effect: event.target.value })}
                    >
                      {NODE_EFFECT_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  {selectedNode.type === "text" ? (
                    <>
                      <label>
                        Text
                        <textarea
                          value={selectedNode.text ?? ""}
                          onChange={(event) =>
                            updateSelectedNode({ text: event.target.value })
                          }
                        />
                      </label>
                      <div className="inspector-grid">
                        <label>
                          Font
                          <select
                            value={selectedNode.fontFamily ?? "sans"}
                            onChange={(event) =>
                              updateSelectedNode({ fontFamily: event.target.value })
                            }
                          >
                            {FONT_FAMILIES.map((fontFamily) => (
                              <option key={fontFamily.id} value={fontFamily.id}>
                                {fontFamily.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Align
                          <select
                            value={selectedNode.textAlign ?? "left"}
                            onChange={(event) =>
                              updateSelectedNode({ textAlign: event.target.value })
                            }
                          >
                            {TEXT_ALIGN_OPTIONS.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <label>
                        Font size
                        <input
                          type="range"
                          min="12"
                          max="56"
                          value={selectedNode.fontSize}
                          onChange={(event) =>
                            updateSelectedNode({ fontSize: Number(event.target.value) })
                          }
                        />
                      </label>
                      <label>
                        Weight
                        <input
                          type="range"
                          min="400"
                          max="800"
                          step="100"
                          value={selectedNode.fontWeight ?? 600}
                          onChange={(event) =>
                            updateSelectedNode({ fontWeight: Number(event.target.value) })
                          }
                        />
                      </label>
                      <label>
                        Line height
                        <input
                          type="range"
                          min="1"
                          max="1.8"
                          step="0.05"
                          value={selectedNode.lineHeight ?? 1.3}
                          onChange={(event) =>
                            updateSelectedNode({ lineHeight: Number(event.target.value) })
                          }
                        />
                      </label>
                      <label>
                        Color
                        <input
                          className="color-input"
                          type="color"
                          value={selectedNode.color}
                          onChange={(event) => updateSelectedNode({ color: event.target.value })}
                        />
                      </label>
                    </>
                  ) : (
                    <label>
                      Title
                      <input
                        className="text-input"
                        value={selectedNode.title ?? selectedNode.text ?? ""}
                        onChange={(event) => updateSelectedNode({ title: event.target.value })}
                      />
                    </label>
                  )}

                  {selectedNode.type === "shape" ? (
                    <>
                      <label>
                        Label
                        <input
                          className="text-input"
                          value={selectedNode.text}
                          onChange={(event) => updateSelectedNode({ text: event.target.value })}
                        />
                      </label>
                      <label>
                        Fill
                        <input
                          className="color-input"
                          type="color"
                          value={selectedNode.fill}
                          onChange={(event) => updateSelectedNode({ fill: event.target.value })}
                        />
                      </label>
                      <label>
                        Stroke
                        <input
                          className="color-input"
                          type="color"
                          value={selectedNode.stroke}
                          onChange={(event) => updateSelectedNode({ stroke: event.target.value })}
                        />
                      </label>
                    </>
                  ) : null}

                  {selectedNode.type === "asset" ? (
                    <>
                      <div className="source-box">
                        <strong>{selectedNode.sourceLabel}</strong>
                        <span>{selectedNode.licenseLabel}</span>
                        {selectedNode.sourcePage ? (
                          <button
                            type="button"
                            className="ghost-button"
                            onClick={() => openExternalLink(selectedNode.sourcePage)}
                          >
                            Open source page
                          </button>
                        ) : null}
                      </div>
                      <div className="inspector-grid">
                        <label>
                          Image fit
                          <select
                            value={selectedNode.assetFit ?? "contain"}
                            onChange={(event) => updateSelectedNode({ assetFit: event.target.value })}
                          >
                            {ASSET_FIT_OPTIONS.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Mask
                          <select
                            value={selectedNode.assetMask ?? "none"}
                            onChange={(event) => updateSelectedNode({ assetMask: event.target.value })}
                          >
                            {ASSET_MASK_OPTIONS.map((option) => (
                              <option key={option.id} value={option.id}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                      <div className="inspector-grid">
                        <label>
                          Crop X
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={selectedNode.cropX ?? 50}
                            onChange={(event) => updateSelectedNode({ cropX: Number(event.target.value) })}
                          />
                        </label>
                        <label>
                          Crop Y
                          <input
                            type="range"
                            min="0"
                            max="100"
                            value={selectedNode.cropY ?? 50}
                            onChange={(event) => updateSelectedNode({ cropY: Number(event.target.value) })}
                          />
                        </label>
                        <label>
                          Zoom
                          <input
                            type="range"
                            min="1"
                            max="3"
                            step="0.05"
                            value={selectedNode.cropZoom ?? 1}
                            onChange={(event) => updateSelectedNode({ cropZoom: Number(event.target.value) })}
                          />
                        </label>
                        <button
                          type="button"
                          className="ghost-button"
                          onClick={resetSelectedAssetCrop}
                        >
                          Reset crop
                        </button>
                      </div>
                      <p className="helper-copy">
                        Use Crop to fill plus masks for microscopy panels, generated images, and imported figures that need a designed frame.
                      </p>
                    </>
                  ) : null}

                  <div className="inspector-grid">
                    <label>
                      X
                      <input
                        className="text-input"
                        type="number"
                        value={Math.round(selectedNode.x)}
                        onChange={(event) => updateSelectedNode({ x: Number(event.target.value) })}
                      />
                    </label>
                    <label>
                      Y
                      <input
                        className="text-input"
                        type="number"
                        value={Math.round(selectedNode.y)}
                        onChange={(event) => updateSelectedNode({ y: Number(event.target.value) })}
                      />
                    </label>
                    {"w" in selectedNode ? (
                      <label>
                        Width
                        <input
                          className="text-input"
                          type="number"
                          value={Math.round(selectedNode.w)}
                          onChange={(event) => updateSelectedNode({ w: Number(event.target.value) })}
                        />
                      </label>
                    ) : null}
                    {"h" in selectedNode ? (
                      <label>
                        Height
                        <input
                          className="text-input"
                          type="number"
                          value={Math.round(selectedNode.h)}
                          onChange={(event) => updateSelectedNode({ h: Number(event.target.value) })}
                        />
                      </label>
                    ) : null}
                  </div>

                  <label>
                    Rotation
                    <input
                      type="range"
                      min="-180"
                      max="180"
                      step="1"
                      value={selectedNode.rotation}
                      onChange={(event) =>
                        updateSelectedNode({ rotation: Number(event.target.value) })
                      }
                    />
                  </label>

                  <label>
                    Opacity
                    <input
                      type="range"
                      min="0.2"
                      max="1"
                      step="0.05"
                      value={selectedNode.opacity}
                      onChange={(event) => updateSelectedNode({ opacity: Number(event.target.value) })}
                    />
                  </label>

                  <div className="stack-row">
                    <button type="button" className="secondary-button" onClick={duplicateSelection}>
                      Duplicate
                    </button>
                    <button type="button" className="ghost-button" onClick={bringForward}>
                      Bring forward
                    </button>
                    <button type="button" className="ghost-button" onClick={bringToFront}>
                      To front
                    </button>
                    <button type="button" className="ghost-button" onClick={sendBackward}>
                      Send back
                    </button>
                    <button type="button" className="ghost-button" onClick={sendToBack}>
                      To back
                    </button>
                  </div>
                </fieldset>
              </div>
            ) : null}

            {selectedComment ? (
              <div className="inspector-stack">
                <p className="helper-copy">
                  Review comments are local-first markup for coauthor and PI feedback. They stay in the project and snapshot history, but they are not included in figure export.
                </p>
                <label>
                  Reviewer
                  <input
                    className="text-input"
                    value={selectedComment.author}
                    onChange={(event) => updateSelectedComment({ author: event.target.value })}
                  />
                </label>
                <label>
                  Comment
                  <textarea
                    value={selectedComment.body}
                    onChange={(event) => updateSelectedComment({ body: event.target.value })}
                  />
                </label>
                <div className="library-summary">
                  <span>
                    {
                      resolveReviewCommentPosition(selectedComment, project.nodes).targetLabel
                    }
                  </span>
                  <span>{selectedComment.status === "resolved" ? "Resolved" : "Open"}</span>
                  <span>{new Date(selectedComment.updatedAt).toLocaleString()}</span>
                </div>
                <div className="stack-row">
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => toggleReviewCommentStatus(selectedComment.id)}
                  >
                    {selectedComment.status === "resolved" ? "Reopen comment" : "Resolve comment"}
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => deleteReviewComment(selectedComment.id)}
                  >
                    Delete comment
                  </button>
                </div>
              </div>
            ) : null}

            {selectedConnector ? (
              <div className="inspector-stack">
                <label>
                  Label
                  <input
                    className="text-input"
                    value={selectedConnector.label ?? ""}
                    onChange={(event) =>
                      updateSelectedConnector({ label: event.target.value })
                    }
                    placeholder="Optional interaction label"
                  />
                </label>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={copySelectedStyle}>
                    Copy style
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={pasteStyleToSelection}
                    disabled={styleClipboard?.kind !== "connector-style"}
                  >
                    Paste style
                  </button>
                </div>
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={duplicateSelection}>
                    Duplicate
                  </button>
                  <button type="button" className="ghost-button" onClick={copySceneSelection}>
                    Copy fragment
                  </button>
                  <button type="button" className="ghost-button" onClick={cutSceneSelection}>
                    Cut fragment
                  </button>
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={pasteSceneClipboard}
                    disabled={!sceneClipboard}
                  >
                    Paste fragment
                  </button>
                </div>
                <div className="inspector-grid">
                  <label>
                    Meaning
                    <select
                      value={selectedConnector.kind ?? "activation"}
                      onChange={(event) =>
                        updateSelectedConnector({ kind: event.target.value })
                      }
                    >
                      {CONNECTOR_KIND_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Route
                    <select
                      value={selectedConnector.route ?? "straight"}
                      onChange={(event) =>
                        updateSelectedConnector({ route: event.target.value })
                      }
                    >
                      {CONNECTOR_ROUTE_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Line style
                    <select
                      value={selectedConnector.lineStyle ?? "solid"}
                      onChange={(event) =>
                        updateSelectedConnector({ lineStyle: event.target.value })
                      }
                    >
                      {CONNECTOR_LINE_STYLE_OPTIONS.map((option) => (
                        <option key={option.id} value={option.id}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {selectedConnector.route === "curve" ? (
                  <label>
                    Curve bend
                    <input
                      type="range"
                      min="-100"
                      max="100"
                      value={selectedConnector.curveBend ?? 0}
                      onChange={(event) =>
                        updateSelectedConnector({ curveBend: Number(event.target.value) })
                      }
                    />
                  </label>
                ) : null}
                <div className="stack-row">
                  <button type="button" className="secondary-button" onClick={autoAnchorSelectedConnector}>
                    Auto anchor ends
                  </button>
                  <button type="button" className="ghost-button" onClick={detachSelectedConnectorAnchors}>
                    Detach anchors
                  </button>
                </div>
                <div className="connector-anchor-summary">
                  <span>Start: {describeConnectorAnchor(selectedConnector.fromAnchor)}</span>
                  <span>End: {describeConnectorAnchor(selectedConnector.toAnchor)}</span>
                </div>
                <p className="helper-copy">
                  Drag an endpoint near a layer edge to attach it. Hold Alt while dragging to keep the endpoint free.
                  Curved routes also expose a teal bend handle; hold Shift while bending for clean 10-step increments.
                </p>
                <div className="inspector-grid">
                  <label>
                    Start X
                    <input
                      className="text-input"
                      type="number"
                      value={Math.round(selectedResolvedConnector?.from.x ?? selectedConnector.from.x)}
                      onChange={(event) =>
                        updateSelectedConnector({
                          from: {
                            ...(selectedResolvedConnector?.from ?? selectedConnector.from),
                            x: Number(event.target.value),
                          },
                          fromAnchor: null,
                        })
                      }
                    />
                  </label>
                  <label>
                    Start Y
                    <input
                      className="text-input"
                      type="number"
                      value={Math.round(selectedResolvedConnector?.from.y ?? selectedConnector.from.y)}
                      onChange={(event) =>
                        updateSelectedConnector({
                          from: {
                            ...(selectedResolvedConnector?.from ?? selectedConnector.from),
                            y: Number(event.target.value),
                          },
                          fromAnchor: null,
                        })
                      }
                    />
                  </label>
                  <label>
                    End X
                    <input
                      className="text-input"
                      type="number"
                      value={Math.round(selectedResolvedConnector?.to.x ?? selectedConnector.to.x)}
                      onChange={(event) =>
                        updateSelectedConnector({
                          to: {
                            ...(selectedResolvedConnector?.to ?? selectedConnector.to),
                            x: Number(event.target.value),
                          },
                          toAnchor: null,
                        })
                      }
                    />
                  </label>
                  <label>
                    End Y
                    <input
                      className="text-input"
                      type="number"
                      value={Math.round(selectedResolvedConnector?.to.y ?? selectedConnector.to.y)}
                      onChange={(event) =>
                        updateSelectedConnector({
                          to: {
                            ...(selectedResolvedConnector?.to ?? selectedConnector.to),
                            y: Number(event.target.value),
                          },
                          toAnchor: null,
                        })
                      }
                    />
                  </label>
                </div>
                <label>
                  Color
                  <input
                    className="color-input"
                    type="color"
                    value={selectedConnector.stroke}
                    onChange={(event) =>
                      updateSelectedConnector({ stroke: event.target.value })
                    }
                  />
                </label>
                <label>
                  Thickness
                  <input
                    type="range"
                    min="2"
                    max="10"
                    value={selectedConnector.strokeWidth}
                    onChange={(event) =>
                      updateSelectedConnector({ strokeWidth: Number(event.target.value) })
                    }
                  />
                </label>
                <p className="helper-copy">
                  Connector length: {Math.round(getHandleDistance(
                    selectedResolvedConnector?.from ?? selectedConnector.from,
                    selectedResolvedConnector?.to ?? selectedConnector.to,
                  ))} px
                  {" · "}
                  {selectedConnector.kind === "activation"
                    ? "activates"
                    : selectedConnector.kind === "inhibition"
                      ? "inhibits"
                      : "links"}{" "}
                  via a {selectedConnector.route ?? "straight"} route.
                </p>
              </div>
            ) : null}
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Figure layout</h3>
              <span>{hasNodeSelection ? `${selectedNodes.length} layers ready` : "Panels + placement"}</span>
            </div>
            <p className="helper-copy">
              Insert manuscript-style panel frames or flow the current selection into a clean grid without hand-placing every element.
            </p>
            <div className="layout-preset-list">
              {PANEL_LAYOUT_PRESETS.map((preset) => {
                const slotCount = preset.columns * preset.rows;
                const canPlaceSelection = hasNodeSelection && selectedNodes.length <= slotCount;

                return (
                  <article key={preset.id} className="layout-preset-card">
                    <div className="layout-preset-card__head">
                      <strong>{preset.title}</strong>
                      <span>{slotCount} slots</span>
                    </div>
                    <p>{preset.description}</p>
                    <div className="stack-row">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => insertPanelLayout(preset.id)}
                      >
                        Insert panels
                      </button>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => placeSelectionIntoLayout(preset.id)}
                        disabled={!canPlaceSelection}
                      >
                        Place selection
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Review comments</h3>
              <span>{openCommentCount} open · {(project.comments ?? []).length} total</span>
            </div>
            <p className="helper-copy">
              Pin comments to the board or to a selected layer while you iterate. These notes remain in the local project and snapshots, but exports stay clean.
            </p>
            <div className="stack-row">
              <button type="button" className="secondary-button" onClick={addBoardComment}>
                Add board note
              </button>
              <button
                type="button"
                className="ghost-button"
                onClick={addCommentOnSelection}
                disabled={!hasNodeSelection}
              >
                Comment on selection
              </button>
              <button
                type="button"
                className={`ghost-button ${commentsVisible ? "is-toggled" : ""}`}
                onClick={() => setCommentsVisible((value) => !value)}
              >
                {commentsVisible ? "Hide pins" : "Show pins"}
              </button>
              <button type="button" className="ghost-button" onClick={exportReviewBundle}>
                Export review
              </button>
            </div>
            <div className="inspector-grid">
              <label>
                Filter comments
                <select value={reviewFilter} onChange={(event) => setReviewFilter(event.target.value)}>
                  <option value="all">All comments</option>
                  <option value="open">Open only</option>
                  <option value="resolved">Resolved only</option>
                </select>
              </label>
            </div>
            <div className="snapshot-list">
              {filteredComments.length ? (
                filteredComments.map(({ comment, position }, index) => (
                  <article
                    key={comment.id}
                    className={`comment-card ${
                      selection?.kind === "comment" && selection.id === comment.id ? "is-active" : ""
                    }`}
                  >
                    <div className="comment-card__head">
                      <strong>Comment {index + 1}</strong>
                      <span className={`severity-chip severity-chip--${comment.status === "resolved" ? "low" : "medium"}`}>
                        {comment.status === "resolved" ? "resolved" : "open"}
                      </span>
                    </div>
                    <p>{comment.body}</p>
                    <div className="library-summary">
                      <span>{position.targetLabel}</span>
                      <span>{comment.author}</span>
                    </div>
                    <div className="stack-row">
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() => focusReviewComment(comment.id)}
                      >
                        Focus
                      </button>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => toggleReviewCommentStatus(comment.id)}
                      >
                        {comment.status === "resolved" ? "Reopen" : "Resolve"}
                      </button>
                      <button
                        type="button"
                        className="ghost-button"
                        onClick={() => deleteReviewComment(comment.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                ))
              ) : (
                <p className="helper-copy">
                  {reviewFilter === "all"
                    ? "No review comments yet. Add a board note for general feedback or pin one to a selected layer."
                    : `No ${reviewFilter} comments right now.`}
                </p>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Layer order</h3>
              <span>{project.nodes.length} nodes · top first</span>
            </div>
            <div className="layer-list">
              {[...project.nodes].reverse().map((node, index) => (
                <div
                  key={node.id}
                  className={`layer-item ${
                    isNodeSelected(selection, node.id) ? "is-active" : ""
                  }`}
                >
                  <button
                    type="button"
                    className="layer-item__select"
                    onClick={(event) => handleLayerSelect(node, event)}
                  >
                    <span>{project.nodes.length - index}</span>
                    <div>
                      <strong>{node.title ?? node.text}</strong>
                      <small>
                        {node.type}
                        {node.groupId ? " · grouped" : ""}
                        {node.hidden ? " · hidden" : ""}
                        {node.locked ? " · locked" : ""}
                      </small>
                    </div>
                  </button>
                  <div className="layer-item__actions">
                    <button
                      type="button"
                      className="layer-icon-button layer-icon-button--compact"
                      onClick={() => reorderSingleLayer(node.id, "forward")}
                      title="Move layer up"
                    >
                      Up
                    </button>
                    <button
                      type="button"
                      className="layer-icon-button layer-icon-button--compact"
                      onClick={() => reorderSingleLayer(node.id, "backward")}
                      title="Move layer down"
                    >
                      Down
                    </button>
                    <button
                      type="button"
                      className={`layer-icon-button ${node.hidden ? "is-active" : ""}`}
                      onClick={() => toggleNodeHidden(node.id)}
                    >
                      {node.hidden ? "Show" : "Hide"}
                    </button>
                    <button
                      type="button"
                      className={`layer-icon-button ${node.locked ? "is-active" : ""}`}
                      onClick={() => toggleNodeLocked(node.id)}
                    >
                      {node.locked ? "Unlock" : "Lock"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>AI critique</h3>
              <span>{aiCritique ? "Art direction" : "Ready when you are"}</span>
            </div>
            {aiCritique ? (
              <div className="inspector-stack">
                <p className="helper-copy">{aiCritique.overall}</p>
                <div className="ai-list">
                  {aiCritique.strengths.map((strength) => (
                    <div key={strength} className="ai-list__item">
                      {strength}
                    </div>
                  ))}
                </div>
                <div className="ai-issue-list">
                  {aiCritique.issues.map((issue) => (
                    <article key={`${issue.severity}-${issue.title}`} className="ai-issue">
                      <div className="ai-issue__head">
                        <strong>{issue.title}</strong>
                        <span className={`severity-chip severity-chip--${issue.severity}`}>
                          {issue.severity}
                        </span>
                      </div>
                      <p>{issue.recommendation}</p>
                    </article>
                  ))}
                </div>
                <div className="ai-pill-row">
                  {aiCritique.complianceRisks.map((risk) => (
                    <span key={risk} className="ai-pill">
                      {risk}
                    </span>
                  ))}
                </div>
                <div className="ai-list">
                  {aiCritique.missingAssetOpportunities.map((item) => (
                    <div key={`${item.query}-${item.preferredSourceBucket}`} className="ai-list__item">
                      {item.query} - {item.reason}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => copyTextValue(aiCritique.captionRevision, "Copied revised caption")}
                >
                  Copy revised caption
                </button>
              </div>
            ) : (
              <p className="helper-copy">
                Run AI critique to review hierarchy, panel flow, asset provenance, and caption quality against the current board.
              </p>
            )}
          </div>

          <div className="panel">
            <div className="panel__head">
              <h3>Publication compliance</h3>
              <span>License-aware output</span>
            </div>
            <div className="compliance-grid">
              <article>
                <strong>{totalCounts.totalAssets}</strong>
                <span>Total indexed + imported assets</span>
              </article>
              <article>
                <strong>{libraryStats.readyPackCount}</strong>
                <span>Validated built-in packs</span>
              </article>
              <article>
                <strong>{libraryStats.servierVectorAssets}</strong>
                <span>Servier vectors from Bioicons</span>
              </article>
              <article>
                <strong>{totalCounts.figurelabsImports}</strong>
                <span>User-owned imports</span>
              </article>
              <article>
                <strong>{SERVIER_KITS.length}</strong>
                <span>Official Servier kits</span>
              </article>
            </div>
            {selectedSourcePolicy ? <PolicyCard policy={selectedSourcePolicy} /> : null}
            <div className="source-list">
              {SOURCE_POLICIES.map((policy) => (
                <PolicyCard key={policy.id} policy={policy} />
              ))}
            </div>
          </div>
        </aside>
      </section>

      {commandPaletteOpen ? (
        <div className="command-palette-shell" onClick={closeCommandPalette}>
          <div className="command-palette" onClick={(event) => event.stopPropagation()}>
            <div className="command-palette__head">
              <strong>Command palette</strong>
              <span>Cmd/Ctrl+K</span>
            </div>
            <input
              ref={commandPaletteInputRef}
              className="text-input"
              value={commandPaletteQuery}
              onChange={(event) => {
                setCommandPaletteQuery(event.target.value);
                setCommandPaletteIndex(0);
              }}
              placeholder="Type a command or an AI edit instruction"
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") {
                  event.preventDefault();
                  setCommandPaletteIndex((index) =>
                    Math.min(index + 1, Math.max(visiblePaletteCommands.length - 1, 0)),
                  );
                }

                if (event.key === "ArrowUp") {
                  event.preventDefault();
                  setCommandPaletteIndex((index) => Math.max(index - 1, 0));
                }

                if (event.key === "Enter") {
                  event.preventDefault();
                  visiblePaletteCommands[activePaletteIndex]?.run();
                }

                if (event.key === "Escape") {
                  event.preventDefault();
                  closeCommandPalette();
                }
              }}
            />
            <div className="command-palette__list">
              {visiblePaletteCommands.map((command, index) => (
                <button
                  key={command.id}
                  type="button"
                  className={`command-palette__item ${index === activePaletteIndex ? "is-active" : ""}`}
                  onMouseEnter={() => setCommandPaletteIndex(index)}
                  onClick={command.run}
                >
                  <strong>{command.title}</strong>
                  <span>{command.subtitle}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {notice ? <div className="toast">{notice}</div> : null}
    </div>
  );
}

export default App;
