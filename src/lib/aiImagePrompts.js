export const IMAGE_PROMPT_STYLE_PRESETS = {
  "publication-vector": {
    label: "Publication vector",
    lines: [
      "Visual mode: crisp publication-ready biomedical vector illustration.",
      "Use clean shapes, restrained gradients, strong figure-ground contrast, and editable-looking components.",
    ],
  },
  "graphical-abstract": {
    label: "Graphical abstract",
    lines: [
      "Visual mode: modern graphical abstract centerpiece.",
      "Use a bold editorial composition, generous negative space, and a polished scientific-magazine look.",
    ],
  },
  "mechanism-panel": {
    label: "Mechanism panel",
    lines: [
      "Visual mode: mechanistic pathway panel.",
      "Use clear compartments, directional flow, biomolecule silhouettes, and space for downstream labels.",
    ],
  },
  "microscopy-inspired": {
    label: "Microscopy inspired",
    lines: [
      "Visual mode: microscopy-inspired research visual.",
      "Use dark-field contrast, fluorescent channel aesthetics, and a clean panel-ready crop without fake scale bars.",
    ],
  },
};

const DEFAULT_STYLE_PRESET = "publication-vector";

const SCIENTIFIC_GUARDRAILS = [
  "Keep the visual useful as a figure component, not a complete paper figure unless explicitly requested.",
  "Do not invent unsupported claims, fake data, p-values, citations, gene labels, or clinical advice.",
  "Avoid watermarks, logos, signatures, UI chrome, and stock-photo text.",
  "Prefer clean composition, high readability, and tasteful modern biomedical design.",
  "If labels are requested, keep text sparse and large enough to edit around in the HelixCanvas scene.",
];

function normalizeText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

export function getImagePromptStylePreset(stylePreset) {
  return IMAGE_PROMPT_STYLE_PRESETS[stylePreset] ?? IMAGE_PROMPT_STYLE_PRESETS[DEFAULT_STYLE_PRESET];
}

export function buildBiomedicalImagePrompt({
  prompt,
  stylePreset = DEFAULT_STYLE_PRESET,
  context = "",
} = {}) {
  const userPrompt = normalizeText(prompt);
  const contextLine = normalizeText(context);
  const preset = getImagePromptStylePreset(stylePreset);

  return [
    "Create a biomedical research illustration asset for HelixCanvas.",
    "",
    "User request:",
    userPrompt,
    "",
    contextLine ? `Current figure context: ${contextLine}` : "",
    contextLine ? "" : "",
    ...preset.lines,
    "",
    "Scientific and design guardrails:",
    ...SCIENTIFIC_GUARDRAILS.map((line) => `- ${line}`),
  ]
    .filter((line, index, lines) => line || lines[index - 1] !== "")
    .join("\n")
    .trim();
}

export function scoreImagePrompt(prompt) {
  const normalized = normalizeText(prompt).toLowerCase();
  const checks = [
    {
      id: "subject",
      label: "Specific biological subject",
      passed: /\b(cell|protein|receptor|pathway|gene|assay|tissue|organelle|immune|cancer|neuron|retina|membrane)\b/.test(
        normalized,
      ),
    },
    {
      id: "style",
      label: "Visual style stated",
      passed: /\b(vector|graphical abstract|microscopy|publication|editorial|schematic|mechanistic)\b/.test(
        normalized,
      ),
    },
    {
      id: "composition",
      label: "Composition or placement guidance",
      passed: /\b(panel|inset|center|left|right|background|component|space|layout|crop)\b/.test(normalized),
    },
    {
      id: "guardrails",
      label: "Scientific guardrails",
      passed: /\b(no fake|avoid|do not|unsupported|watermark|clinical advice|p-values|citations)\b/.test(
        normalized,
      ),
    },
    {
      id: "workflow",
      label: "Reusable figure element",
      passed: /\b(reusable|editable|asset|figure element|component|transparent|canvas|helixcanvas)\b/.test(
        normalized,
      ),
    },
  ];
  const passedCount = checks.filter((check) => check.passed).length;

  return {
    score: Math.round((passedCount / checks.length) * 100),
    checks,
    missing: checks.filter((check) => !check.passed).map((check) => check.label),
  };
}

export function draftImagePrompt({
  prompt,
  stylePreset = DEFAULT_STYLE_PRESET,
  figureBrief = "",
  selectedLayer = "",
  canvasSummary = "",
} = {}) {
  const userPrompt = normalizeText(prompt);
  const brief = normalizeText(figureBrief);
  const selected = normalizeText(selectedLayer);
  const canvas = normalizeText(canvasSummary);
  const preset = getImagePromptStylePreset(stylePreset);
  const subject = userPrompt || brief || "a biomedical figure element";
  const contextParts = [selected ? `selected layer: ${selected}` : "", canvas ? `figure: ${canvas}` : ""].filter(
    Boolean,
  );

  return [
    `Create one reusable biomedical illustration asset: ${subject}.`,
    contextParts.length ? `Fit this into the current HelixCanvas context (${contextParts.join("; ")}).` : "",
    ...preset.lines,
    "Composition: clean isolated component, generous negative space, centered subject, no full manuscript panel unless requested.",
    "Scientific constraints: do not invent experimental data, p-values, citations, scale bars, drug efficacy, or clinical claims.",
    "Text constraints: avoid tiny embedded labels; leave room for editable HelixCanvas labels and callouts.",
    "Output feel: modern, tasteful, high-contrast, publication-ready, no watermark or logo.",
  ]
    .filter(Boolean)
    .join("\n");
}

export function buildImageWorkflowPrompt({
  prompt,
  stylePreset = DEFAULT_STYLE_PRESET,
  size = "1024x1024",
  quality = "medium",
  outputFormat = "png",
  context = "",
  model = "gpt-image-2",
} = {}) {
  return JSON.stringify(
    {
      endpoint: "POST /v1/images/generations",
      model,
      prompt: buildBiomedicalImagePrompt({ prompt, stylePreset, context }),
      size,
      quality,
      output_format: outputFormat,
      background: "auto",
      note: "Generated assets should be reviewed for scientific accuracy and stored with model, prompt, size, quality, and timestamp provenance.",
    },
    null,
    2,
  );
}
