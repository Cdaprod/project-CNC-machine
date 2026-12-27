# Cabinet Studio → ZBF6 physical-label manufacturing

See the [DIN rail component library's ZBF6 CAD authority](https://github.com/Cdaprod/din-rail-component-library/blob/feature/zbf6-cabinet-label-manufacturing/docs/zbf6-manufacturing.md).
This integration is based on the existing Cabinet Studio PR #5 project state:
https://github.com/Cdaprod/project-CNC-machine/pull/5

## In the offline Studio

1. Open the rebuilt standalone \`cabinet-studio/index.html\`.
2. Open **Exports → ZBF6 label manufacturing**.
3. Select only components whose physical holders accept these removable
   markers. Existing rows are suggested from Fxx fuse blocks, SIGx signal
   blocks, TBxx terminal blocks and KRxx relay groups; **selection does not
   assert compatibility**. Noninstalled/planned items are not selected by default.
4. Edit short printed text (up to eight characters), stacking group,
   and the top/bottom label-face orientation. Set max stack size, gap,
   face cant, plate spacing and integrated/slicer/none support strategy.
5. **Save + export JSON** for the complete manufacturing configuration or
   CSV for label assignments only. These settings are saved in the
   exported Cabinet Studio project JSON as \`zbf6Manufacturing\`.

The output \`cabinet-labels.json\` is a manufacturing manifest, NOT the
Cabinet Studio electrical project file. Its schema is version 1:
\`{schema_version:1, manufacturing:{...}, labels:[...]}\`.
Required CSV fields:
\`component,terminal,label,model,orientation,stack,position\`.

The present implementation never modifies terminal IDs, pin mapping,
connections, planned/recorded status, PE continuity or wiring routes.
The label sequence is grouped by explicit stack name and assigned
contiguous positions according to selected rows in the current inventory.
The physical fit of these labels is unverified.

## Build CAD with CadQuery/OpenCASCADE

Clone [Cdaprod/din-rail-component-library](https://github.com/Cdaprod/din-rail-component-library),
check out the pinned revision in
[\`manufacturing/zbf6-library.lock.json\`](../manufacturing/zbf6-library.lock.json),
and install that repository's \`requirements.txt\`.
The library contains the **losslessly archived original Onshape STEP**
and decodes it as part of generation. No STEP is duplicated in this repository.

\`\`\`sh
python cabinet-studio/scripts/generate-labels.py \
  --library-dir ../din-rail-component-library \
  --manifest cabinet-studio/exports/manufacturing/cabinet-labels.json \
  --output cabinet-studio/exports/manufacturing/zbf6
\`\`\`

Use the file downloaded from the Studio in place of the example pathname
and adjust the path according to your checkout. \`--library-dir\` is explicit
to avoid silently substituting unrelated 3D model geometry. The script
checks the lock-file source SHA-256 before using the library.

The generator returns \`cabinet-labels.step\`, \`cabinet-labels.stl\`,
\`build-plate.svg\`, and \`manufacturing-report.json\`. Every label stack
sits on a virtual Z=0 build plane: there is **no physical plate geometry**.
The library controls print-manufacturing geometry and validates reimported
OpenCASCADE BREP solids. OrcaSlicer's thin-wall behavior, adherence, and
print/installation suitability must still be reviewed independently.

## Traceability

The library side documents its [shared manifest contract](https://github.com/Cdaprod/din-rail-component-library/blob/feature/zbf6-cabinet-label-manufacturing/docs/zbf6-manufacturing.md).
Library's earlier DR-009 family remains distinct and unmodified.
The original STEP's SHA-256 and the pinned source revision are
recorded for reproducibility. Do not silently replace a
manufacturer-specific snap profile with DR-009 or generated approximations.
