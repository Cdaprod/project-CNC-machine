# Cabinet Studio integration — 2026-12-03

This folder is the CNC machine-specific electrical cabinet workspace. Do not initialize a nested Git repository. The parent project-CNC-machine repository already holds the BOM, manuals, cabling notes, diagrams and existing photographs.

Open index.html offline. projects/cnc-6040.json is the authoritative authored project record, not a certified as-built wiring diagram. Export user changes before regenerating HTML. All seeded geometry and connectivity require field verification; proposed wiring must not be used as authorization to energize equipment.

## CAD/EDA interoperability

- FreeCAD: mechanical assembly, mounting plate, DIN rails, component STEP geometry and connector access envelopes. Use manufacturer STEP where exact and available, otherwise measured parametric proxies.
- KiCad: schematic symbols, stable pin IDs, netlist and electrical documentation; do not model the entire cabinet as a fake PCB.
- Cabinet Studio: coordinates, physical terminal mapping, conductor endpoints, explicit bridges, as-designed/as-recorded state and photo evidence.
- Keep the reusable mechanical accessory generator in Cdaprod/din-rail-component-library. Link its versioned assets; avoid duplicating its authority.
- Every component definition needs dimensions, mounting origin, terminal IDs and terminal coordinates; STEP alone is insufficient. Prefer stable model and instance IDs. Add verified model provenance and local transforms. Generate FreeCAD and KiCad artifacts from the same project graph; require explicit reconciliation of external edits.
- The current repository README contains historical component descriptions that differ from the latest photographed inventory. Do not silently overwrite or reconcile them; compare against nameplates and preserve the history.

## Import status

This review branch includes the exact standalone HTML, project JSON, template, agent docs, four embedded evidence JPEGs, and build helper. The complete original distribution additionally contains schema, seed helper, smoke test and preview image; those must be imported from the user's saved ZIP. The expanded local import package also contains all 23 available uploaded IMG files (22 unique byte sequences), and a SHA-256 manifest. The raw IMG archive is not yet on GitHub. This is a public repository; review workshop photographs (including one containing a face) before publishing the raw archive. No new nested repository or submodule is needed.

See docs/CODEX-HANDOFF.md for electrical commissioning blockers. Do not run seed.py against a project containing user edits.

## Evidence import status — supersedes earlier pending-image notes

V0.2.1 restores the original desktop PNG and 27 original uploaded image paths (26 distinct) with a manifest. Two non-machine/private images remain local. Evidence gallery previews are embedded. Schema, seed helper and browser smoke test still require import and update; the new version has not yet been browser-regression tested.


### V0.2.2 identification
Wire markers default to stable connection IDs. Physical insulation color and its evidence status are distinct from function colors. Terminal markers use component ID and pin ID. Marker CSV lists both ends of each physical wire and terminal CSV lists all addressable pins. E09 Working Copy screenshot is retired; preserve all other evidence IDs. Browser regression and measured wiring verification remain pending.
