const DEFAULT_PALETTE = {
  background: "#f7f2ea",
  accent: "#0f766e",
  accentSoft: "#d8f0ee",
  ink: "#12232e",
  coral: "#ea8060",
  olive: "#90a85f",
  gold: "#b9853e",
  violet: "#7c6eb0",
  muted: "#51606d",
};

export const VISUAL_QUALITY_PRESETS = [
  {
    id: "editorial-ivory",
    title: "Editorial Ivory",
    description: "Warm manuscript polish with restrained color, soft paper depth, and clear hierarchy.",
    bestFor: "mechanisms, graphical abstracts, manuscript panels",
    palette: {
      background: "#f8f3e8",
      accent: "#11635f",
      accentSoft: "#dcefe8",
      ink: "#18212b",
      coral: "#d96c52",
      olive: "#81985a",
      gold: "#b9873d",
      violet: "#7467a7",
      muted: "#5a6670",
    },
    typography: {
      headline: "serif",
      body: "grotesk",
      label: "mono",
    },
    shape: {
      effect: "soft-shadow",
      strokeWidth: 2,
      radius: 26,
    },
    asset: {
      effect: "halo",
      opacity: 0.96,
    },
    connector: {
      strokeWidth: 4,
      route: "curve",
    },
  },
  {
    id: "kinetic-signal",
    title: "Kinetic Signal",
    description: "Bright biotech energy for pathways, perturbation figures, and talk-ready diagrams.",
    bestFor: "signaling, CRISPR workflows, assay stories",
    palette: {
      background: "#f5f8f5",
      accent: "#007f78",
      accentSoft: "#d7f2ed",
      ink: "#121b22",
      coral: "#f06449",
      olive: "#76a047",
      gold: "#d0942f",
      violet: "#5d6fd6",
      muted: "#59656f",
    },
    typography: {
      headline: "grotesk",
      body: "sans",
      label: "mono",
    },
    shape: {
      effect: "lifted",
      strokeWidth: 2,
      radius: 22,
    },
    asset: {
      effect: "glow",
      opacity: 0.98,
    },
    connector: {
      strokeWidth: 5,
      route: "curve",
    },
  },
  {
    id: "clinical-glass",
    title: "Clinical Glass",
    description: "Crisp diagnostic interface language with clean blue-green contrast and quiet cards.",
    bestFor: "translational workflows, clinical mechanisms, methods figures",
    palette: {
      background: "#f5f7f4",
      accent: "#245b6a",
      accentSoft: "#dcebf0",
      ink: "#162330",
      coral: "#c96a58",
      olive: "#6f8b62",
      gold: "#a9863f",
      violet: "#6b6da9",
      muted: "#596875",
    },
    typography: {
      headline: "grotesk",
      body: "sans",
      label: "mono",
    },
    shape: {
      effect: "soft-shadow",
      strokeWidth: 1.5,
      radius: 18,
    },
    asset: {
      effect: "none",
      opacity: 0.95,
    },
    connector: {
      strokeWidth: 3.5,
      route: "elbow",
    },
  },
  {
    id: "microscopy-noir",
    title: "Microscopy Noir",
    description: "High-contrast poster mood for microscopy-adjacent stories and dramatic callouts.",
    bestFor: "microscopy, pathology overviews, conference visuals",
    palette: {
      background: "#151a1f",
      accent: "#59d4c7",
      accentSoft: "#213a3a",
      ink: "#f6f4e9",
      coral: "#ff8068",
      olive: "#b5c66a",
      gold: "#f0bb57",
      violet: "#a79cf4",
      muted: "#b8c0bf",
    },
    typography: {
      headline: "grotesk",
      body: "sans",
      label: "mono",
    },
    shape: {
      effect: "glow",
      strokeWidth: 2,
      radius: 24,
    },
    asset: {
      effect: "halo",
      opacity: 1,
    },
    connector: {
      strokeWidth: 4.5,
      route: "curve",
    },
  },
];

const COLOR_ROLES = ["accent", "olive", "coral", "gold", "violet"];

function resolvePalette(palette = {}) {
  return {
    ...DEFAULT_PALETTE,
    ...palette,
  };
}

function resolvePreset(presetOrId) {
  if (typeof presetOrId === "object" && presetOrId?.id) {
    return presetOrId;
  }

  return VISUAL_QUALITY_PRESETS.find((preset) => preset.id === presetOrId) ?? VISUAL_QUALITY_PRESETS[0];
}

function colorForIndex(palette, index, offset = 0) {
  const role = COLOR_ROLES[(index + offset) % COLOR_ROLES.length];
  return palette[role] ?? palette.accent;
}

function softFillForIndex(palette, index) {
  const fills = [
    palette.accentSoft,
    "#edf4de",
    "#fde1d7",
    "#fff4df",
    "#eeeaff",
  ];

  return fills[index % fills.length];
}

function normalizeColor(value) {
  return String(value ?? "").trim().toLowerCase();
}

function isTextHeadline(node) {
  return node.type === "text" && (Number(node.fontSize) >= 26 || Number(node.fontWeight) >= 700);
}

function applyPresetToNode(node, preset, index, selectedIds = null) {
  if (selectedIds && !selectedIds.has(node.id)) {
    return node;
  }

  if (node.locked) {
    return node;
  }

  const palette = resolvePalette(preset.palette);

  if (node.type === "text") {
    const headline = isTextHeadline(node);
    const panelLabel = node.role === "panel-label";

    return {
      ...node,
      color: panelLabel ? palette.accent : headline ? palette.ink : palette.muted,
      fontFamily: panelLabel ? preset.typography.label : headline ? preset.typography.headline : preset.typography.body,
      fontWeight: panelLabel ? 800 : headline ? Math.max(Number(node.fontWeight) || 0, 740) : node.fontWeight ?? 520,
      lineHeight: headline ? 1.08 : node.lineHeight ?? 1.32,
      effect: node.effect === "none" || !node.effect ? "none" : node.effect,
    };
  }

  if (node.type === "shape") {
    const stroke = colorForIndex(palette, index);
    const fill = node.role === "panel-frame" ? "rgba(255, 255, 255, 0.58)" : softFillForIndex(palette, index);

    return {
      ...node,
      fill,
      stroke,
      color: palette.ink,
      strokeWidth: preset.shape.strokeWidth,
      radius: preset.shape.radius,
      effect: preset.shape.effect,
    };
  }

  if (node.type === "asset") {
    return {
      ...node,
      opacity: preset.asset.opacity,
      effect: preset.asset.effect,
    };
  }

  return node;
}

function applyPresetToConnector(connector, preset, index) {
  const palette = resolvePalette(preset.palette);
  const kindColor =
    connector.kind === "inhibition"
      ? palette.coral
      : connector.kind === "neutral"
        ? palette.olive
        : colorForIndex(palette, index);

  return {
    ...connector,
    stroke: kindColor,
    strokeWidth: preset.connector.strokeWidth,
    route: connector.route && connector.route !== "straight" ? connector.route : preset.connector.route,
  };
}

export function applyVisualQualityPreset(project, presetOrId, options = {}) {
  const preset = resolvePreset(presetOrId);
  const palette = resolvePalette(preset.palette);
  const selectedIds = options.nodeIds ? new Set(options.nodeIds) : null;
  const applyConnectors = !selectedIds;

  return {
    ...project,
    board: {
      ...project.board,
      background: palette.background,
    },
    palette: {
      ...palette,
      themeId: project.palette?.themeId ?? "",
      visualPresetId: preset.id,
    },
    visualStyle: {
      presetId: preset.id,
      title: preset.title,
      appliedAt: new Date().toISOString(),
    },
    nodes: (project.nodes ?? []).map((node, index) => applyPresetToNode(node, preset, index, selectedIds)),
    connectors: applyConnectors
      ? (project.connectors ?? []).map((connector, index) => applyPresetToConnector(connector, preset, index))
      : project.connectors ?? [],
  };
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function scoreFromRatio(ratio, floor = 35) {
  return clampScore(floor + Math.max(0, Math.min(1, ratio)) * (100 - floor));
}

function getPaletteColorSet(project) {
  const palette = resolvePalette(project.palette);
  return new Set(
    Object.values(palette)
      .filter(Boolean)
      .map(normalizeColor),
  );
}

function scorePalette(project) {
  const colorSet = getPaletteColorSet(project);
  const colorValues = [
    ...(project.nodes ?? []).flatMap((node) => [node.color, node.fill, node.stroke]),
    ...(project.connectors ?? []).map((connector) => connector.stroke),
  ]
    .filter(Boolean)
    .map(normalizeColor)
    .filter((value) => !value.startsWith("rgba("));

  if (!colorValues.length) {
    return {
      id: "palette",
      title: "Palette coherence",
      score: 72,
      detail: "No explicit style colors were found yet.",
    };
  }

  const matches = colorValues.filter((value) => colorSet.has(value)).length;

  return {
    id: "palette",
    title: "Palette coherence",
    score: scoreFromRatio(matches / colorValues.length, 42),
    detail: `${matches} of ${colorValues.length} styled color slots follow the active palette.`,
  };
}

function scoreTypography(project) {
  const textNodes = (project.nodes ?? []).filter((node) => node.type === "text");

  if (!textNodes.length) {
    return {
      id: "typography",
      title: "Typography restraint",
      score: 68,
      detail: "No editable text layers are present yet.",
    };
  }

  const families = new Set(textNodes.map((node) => node.fontFamily ?? "sans"));
  const sizes = new Set(textNodes.map((node) => Math.round(Number(node.fontSize) || 16)));
  const familyPenalty = Math.max(0, families.size - 3) * 12;
  const sizePenalty = Math.max(0, sizes.size - 5) * 6;
  const score = clampScore(100 - familyPenalty - sizePenalty);

  return {
    id: "typography",
    title: "Typography restraint",
    score,
    detail: `${families.size} font families and ${sizes.size} text sizes are in use.`,
  };
}

function scoreHierarchy(project) {
  const textNodes = (project.nodes ?? []).filter((node) => node.type === "text");

  if (!textNodes.length) {
    return {
      id: "hierarchy",
      title: "Editorial hierarchy",
      score: 58,
      detail: "Add a title or panel label to establish reading order.",
    };
  }

  const sizes = textNodes.map((node) => Number(node.fontSize) || 16);
  const maxSize = Math.max(...sizes);
  const minSize = Math.min(...sizes);
  const hasHeadline = maxSize >= 28 || textNodes.some((node) => Number(node.fontWeight) >= 750);
  const hasSupportCopy = textNodes.some((node) => (Number(node.fontSize) || 16) <= 18);
  const contrastScore = maxSize > minSize ? Math.min(30, (maxSize - minSize) * 1.6) : 0;
  const score = clampScore(42 + (hasHeadline ? 28 : 0) + (hasSupportCopy ? 18 : 0) + contrastScore);

  return {
    id: "hierarchy",
    title: "Editorial hierarchy",
    score,
    detail: hasHeadline
      ? "The figure has a visible headline layer and supporting copy."
      : "A stronger headline or panel label would improve first-glance clarity.",
  };
}

function scoreLayout(project) {
  const visibleNodes = (project.nodes ?? []).filter((node) => !node.hidden);

  if (!visibleNodes.length) {
    return {
      id: "layout",
      title: "Layout rhythm",
      score: 50,
      detail: "No visible layers are on the board yet.",
    };
  }

  const aligned = visibleNodes.filter((node) => {
    const x = Number(node.x) || 0;
    const y = Number(node.y) || 0;
    return Math.abs(x % 8) <= 1 && Math.abs(y % 8) <= 1;
  }).length;

  return {
    id: "layout",
    title: "Layout rhythm",
    score: scoreFromRatio(aligned / visibleNodes.length, 48),
    detail: `${aligned} of ${visibleNodes.length} visible layers sit on an 8 px design rhythm.`,
  };
}

function scoreConnectors(project) {
  const connectors = project.connectors ?? [];

  if (!connectors.length) {
    return {
      id: "connectors",
      title: "Connector clarity",
      score: 74,
      detail: "No connectors are present, which is fine for non-network figures.",
    };
  }

  const readable = connectors.filter((connector) => Number(connector.strokeWidth) >= 3).length;
  const semantic = connectors.filter((connector) => connector.kind).length;
  const routed = connectors.filter((connector) => connector.route && connector.route !== "straight").length;
  const score = scoreFromRatio((readable + semantic + routed) / (connectors.length * 3), 45);

  return {
    id: "connectors",
    title: "Connector clarity",
    score,
    detail: `${readable}/${connectors.length} are thick enough, ${semantic}/${connectors.length} have semantics, and ${routed}/${connectors.length} use routed paths.`,
  };
}

function scoreProvenance(project) {
  const assets = (project.nodes ?? []).filter((node) => node.type === "asset");

  if (!assets.length) {
    return {
      id: "provenance",
      title: "Asset provenance",
      score: 70,
      detail: "No asset layers are present yet.",
    };
  }

  const complete = assets.filter((node) => node.sourceLabel && (node.citation || node.licenseLabel)).length;

  return {
    id: "provenance",
    title: "Asset provenance",
    score: scoreFromRatio(complete / assets.length, 45),
    detail: `${complete} of ${assets.length} asset layers include source and citation or license context.`,
  };
}

function scoreExportReadiness(project) {
  const board = project.board ?? {};
  const hidden = (project.nodes ?? []).filter((node) => node.hidden).length;
  const largeEnough = Number(board.width) >= 1000 && Number(board.height) >= 700;
  const hiddenPenalty = Math.min(24, hidden * 4);
  const score = clampScore((largeEnough ? 94 : 68) - hiddenPenalty);

  return {
    id: "export",
    title: "Export readiness",
    score,
    detail: largeEnough
      ? `${board.width} x ${board.height} board with ${hidden} hidden layers.`
      : "The board is small for publication or slide export.",
  };
}

function gradeFromScore(score) {
  if (score >= 90) {
    return "Publication-ready";
  }

  if (score >= 78) {
    return "Strong draft";
  }

  if (score >= 64) {
    return "Needs polish";
  }

  return "Rough sketch";
}

function recommendPreset(project, checks) {
  const connectorCheck = checks.find((check) => check.id === "connectors");
  const assetCount = (project.nodes ?? []).filter((node) => node.type === "asset").length;
  const connectorCount = (project.connectors ?? []).length;

  if (project.board?.background && normalizeColor(project.board.background) === "#151a1f") {
    return "microscopy-noir";
  }

  if (connectorCount >= 4 || connectorCheck?.score < 72) {
    return "kinetic-signal";
  }

  if (assetCount >= 5) {
    return "clinical-glass";
  }

  return "editorial-ivory";
}

export function scoreVisualQuality(project) {
  const checks = [
    scorePalette(project),
    scoreTypography(project),
    scoreHierarchy(project),
    scoreLayout(project),
    scoreConnectors(project),
    scoreProvenance(project),
    scoreExportReadiness(project),
  ];
  const score = clampScore(checks.reduce((sum, check) => sum + check.score, 0) / checks.length);
  const weakest = [...checks].sort((a, b) => a.score - b.score)[0];

  return {
    score,
    grade: gradeFromScore(score),
    checks,
    weakestCheckId: weakest?.id ?? "",
    recommendedPresetId: recommendPreset(project, checks),
    summary: weakest
      ? `${weakest.title} is the next best polish lever. ${weakest.detail}`
      : "The figure is ready for an editorial pass.",
  };
}

function getCheck(assessment, id) {
  return assessment.checks.find((check) => check.id === id) ?? null;
}

function createAction(id, title, description, impact = "Medium") {
  return {
    id,
    title,
    description,
    impact,
  };
}

export function buildVisualPolishActions(project, assessment = scoreVisualQuality(project)) {
  const actions = [];
  const palette = getCheck(assessment, "palette");
  const layout = getCheck(assessment, "layout");
  const connectors = getCheck(assessment, "connectors");
  const hierarchy = getCheck(assessment, "hierarchy");
  const typography = getCheck(assessment, "typography");
  const provenance = getCheck(assessment, "provenance");
  const exportReadiness = getCheck(assessment, "export");
  const connectorCount = (project.connectors ?? []).length;

  if ((layout?.score ?? 100) < 82) {
    actions.push(
      createAction(
        "snap-rhythm",
        "Snap to 8 px rhythm",
        "Move unlocked visible layers onto a clean design grid without changing their size.",
        "High",
      ),
    );
  }

  if ((palette?.score ?? 100) < 92) {
    actions.push(
      createAction(
        "apply-preset",
        "Apply recommended visual system",
        "Normalize palette, type, object depth, and connector treatment with the recommended preset.",
        "High",
      ),
    );
  }

  if (connectorCount && (connectors?.score ?? 100) < 88) {
    actions.push(
      createAction(
        "reroute-connectors",
        "Clarify connector routes",
        "Upgrade straight thin connectors into thicker routed links while preserving semantics.",
        "High",
      ),
    );
  }

  if ((hierarchy?.score ?? 100) < 88) {
    actions.push(
      createAction(
        "ai-hierarchy",
        "Ask AI to sharpen hierarchy",
        "Generate an editable art-direction instruction for title, labels, callouts, and reading order.",
        "Medium",
      ),
    );
  }

  if ((typography?.score ?? 100) < 88) {
    actions.push(
      createAction(
        "ai-typography",
        "Ask AI to simplify labels",
        "Draft a typography and copy edit focused on fewer sizes, clearer labels, and calmer annotation density.",
        "Medium",
      ),
    );
  }

  if ((provenance?.score ?? 100) < 92) {
    actions.push(
      createAction(
        "review-provenance",
        "Review asset provenance",
        "Inspect imported or generated assets before export so the citation bundle stays publication-ready.",
        "Medium",
      ),
    );
  }

  if ((exportReadiness?.score ?? 100) < 90) {
    actions.push(
      createAction(
        "export-ready",
        "Prepare export target",
        "Move toward a manuscript, slide, or poster board size before final figure export.",
        "Low",
      ),
    );
  }

  if (!actions.length) {
    actions.push(
      createAction(
        "focus-canvas",
        "Enter focus canvas",
        "Hide the side panels and do a final visual balance pass on the composed figure.",
        "Low",
      ),
    );
  }

  return actions.slice(0, 5);
}

export function buildVisualAiBrief(project, assessment = scoreVisualQuality(project), options = {}) {
  const actions = buildVisualPolishActions(project, assessment);
  const checkLines = assessment.checks
    .map((check) => `- ${check.title}: ${check.score}/100. ${check.detail}`)
    .join("\n");
  const actionLines = actions
    .map((action) => `- ${action.title}: ${action.description}`)
    .join("\n");
  const selectedContext = options.selectionLabel
    ? `\nCurrent selection context: ${options.selectionLabel}.`
    : "";
  const presetLine = options.recommendedPresetTitle
    ? `\nRecommended visual system: ${options.recommendedPresetTitle}.`
    : "";

  return [
    "Improve this biomedical figure as an editorial scientific art director.",
    "Keep every claim scientifically cautious, keep all objects editable, and preserve asset provenance.",
    "Prefer concise labels, clear reading order, fewer competing colors, and publication-ready hierarchy.",
    selectedContext,
    presetLine,
    `\nCurrent project: ${project.name ?? "Untitled HelixCanvas figure"}.`,
    `Visual quality: ${assessment.score}/100 (${assessment.grade}).`,
    "Quality checks:",
    checkLines,
    "Recommended polish moves:",
    actionLines,
    "Return only changes that are safe for a figure editor: update labels, adjust visual style, add callouts or review comments, and focus useful library searches. Do not invent data, measured values, or unsupported biological conclusions.",
  ]
    .filter(Boolean)
    .join("\n");
}
