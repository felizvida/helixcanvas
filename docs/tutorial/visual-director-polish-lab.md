# Visual Director Polish Lab

This lab teaches the new canvas-first and Visual Director workflow on a real biological figure: EGFR to ERK signaling in non-small-cell lung cancer.

Use it after completing the main EGFR tutorial, or as a 15 minute standalone exercise for learning how to turn a usable draft into a calmer publication-ready composition.

## Biological Goal

Create a mechanism figure that explains ligand-triggered EGFR signaling, MAPK relay, ERK nuclear entry, and immediate-early transcription. The design goal is not decoration. The figure should help a reader see the receptor-to-nucleus story in one pass while preserving asset provenance.

Open the example locally:

```text
http://127.0.0.1:4173/?example=egfr-mapk-nsclc&focus=workspace
```

Reference artifacts:

- [EGFR SVG figure](./egfr-mapk-nsclc.svg)
- [Editable project file](./egfr-to-erk-signaling-in-nsclc.helixcanvas.json)
- [Citation bundle](./egfr-mapk-nsclc.citations.txt)

## Step 1: Enter The Canvas-First Workspace

1. Open the EGFR example.
2. Click `Focus canvas`.
3. Zoom until the receptor, relay, nucleus, and outcome cards are visible together.
4. Read the visual-quality strip above the board.

What to look for:

- Does the score identify a real visual weakness?
- Is the weakest category about layout rhythm, palette, connector clarity, hierarchy, or provenance?
- Can you explain the biological story without opening the inspector?

## Step 2: Use Smart Editing Moves

Practice the BioRender-style editing feel without flattening the figure:

1. Shift-click two or more pathway cards.
2. Click `Smart tidy`.
3. Try `Snap rhythm`.
4. Select a connector and change its route to `Curve`, or use the Visual Director `Clarify connector routes` action if it appears.
5. Drag the connector bend handle to make the pathway relationship read cleanly.

Expected result:

- Cards should sit on a calmer rhythm.
- Connectors should be easier to follow.
- The figure should still be fully editable.

## Step 3: Apply A Visual System

1. Open the `Visual director` panel.
2. Review the recommended visual system.
3. Click `Apply recommended visual system`, or choose one manually:

- `Editorial Ivory` for manuscript-ready restraint.
- `Kinetic Signal` for signaling and perturbation energy.
- `Clinical Glass` for translational workflows.
- `Microscopy Noir` for high-contrast teaching or poster visuals.

After applying the system, inspect:

- text hierarchy
- card styling
- connector weight
- asset effects
- board background
- citation and source metadata

The goal is a stronger figure, not a flattened image.

## Step 4: Use AI As A Design Assistant

If `OPENAI_API_KEY` is configured:

1. Click `AI art edit`.
2. Review the changes the AI applies.
3. Reject or undo anything that invents biology, unsupported data, or misleading interpretation.
4. Run `AI critique` only after you have made manual improvements.

If AI is not configured:

1. Click `Copy AI brief`.
2. Paste the brief into a local note, issue, pull request, or external review process.
3. Use it as a checklist for manual edits.

The AI design brief is constrained to safe figure-editor changes: label edits, style changes, callouts, review comments, and library search focus. It should not create data or unsupported claims.

## Step 5: Export And Review

1. Save a snapshot named `Before visual polish`.
2. Apply one Visual Director action.
3. Save a second snapshot named `After visual polish`.
4. Compare the snapshots.
5. Export SVG for manuscript editing.
6. Export PNG for slides.
7. Copy the citation bundle.

Final review questions:

- Can a reader understand the receptor-to-nucleus sequence in five seconds?
- Are connectors visually meaningful, not just decorative?
- Are all open-library, imported, or generated assets source-labeled?
- Did AI assist the design without becoming the evidence?
- Is the final output still editable?

## Extension Exercise

Create an inhibitor-treated comparison:

1. Duplicate the receptor-region fragment.
2. Relabel the duplicate as an inhibitor-treated state.
3. Add an inhibition connector or callout.
4. Use `Smart tidy` and `Snap rhythm`.
5. Apply `Editorial Ivory` or `Kinetic Signal`.
6. Add one review comment asking whether the inhibitor claim needs experimental confirmation.

Export the updated SVG and citation bundle. The result should be a real biological comparison figure, not a generic pathway poster.
