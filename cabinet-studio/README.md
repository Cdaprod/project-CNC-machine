# Cabinet Studio

**V0.2.1 — Offline multi-surface cabinet editor · CNC-6040 starter project**

Open `index.html` in a desktop browser. The starter cabinet, component footprints, proposed wiring graph, and 26 reference image previews are already embedded. Full-resolution originals are retained in the repository. No account, package manager, external libraries, Docker or internet required. The HTML file can be copied independently of this repository.

![Cabinet Studio actual V0.1 desktop browser preview](docs/preview.png)

*Original V0.1 desktop screenshot. The current editor adds multi-surface placement and tracing; this historical screenshot is not a V0.2.1 browser verification.*

[Full photographic evidence catalog (26 distinct images)](evidence/README.md)

## Rail 1 as-built functional distribution (2026-12-28)

The owner-confirmed physical Rail 1 includes **three upstream Phoenix Contact double-level AC blocks (TBAC-L1–L3)** and **five downstream Phoenix Contact double-level AC blocks (TBAC-R1–R5)**, with **six observed wire ends per bank**, not six blocks per bank. All eight blocks reuse the same **provisional 7 × 70 mm and U.in/L.in/U.out/L.out four-pin geometry** as TB01; the exact Phoenix Contact part number, measurements and physical wire landing positions remain unverified. There are twelve provisional label inventory entries, six per bank.

Owner-confirmed *functional* distribution: **cabinet AC bulkhead → S0 rotary disconnect → Q0 breaker → TBAC-L**, feeding **PSU-02** (independent control supply/latching circuit through K1's attached F8-11 auxiliary) and the **K1 main contactor input**. When K1 engages, its output feeds **TBAC-R → QF1 → PSU-01** and **TBAC-R → QF2/QF3 → existing FL1/VFD1 branch**. Incoming PE has a separate DIN-rail ground path. Upper/lower levels represent L/N and both banks have owner-reported bridging. **Exact bridge contact mapping, K1 pole wiring, protection suitability and line/neutral terminations have not been established as individual graph wires.** The existing pin-level `connections` graph is not extended with fabricated AC links.

In the standalone Studio, select **Rail 1 paths** to inspect hypothetical S0/K1 states and domain-separated AC, PE and 24 V functional reachability. Selecting an edge highlights its equipment in the proposed layout. This overlay is **not** the pin-level Wire/Trace tool, does not measure voltages and cannot energize any hardware. The source-of-truth is `projects/cnc-6040.json` → `rail1AsBuilt`, implemented by `scripts/rail1-trace.js` and tested by `tests/rail1-functional-trace.cjs`.

**Rail 2A → Rail 3:** W002/W003, W005/W006, and W008/W009 use the shared placement-relative **left-side driver supply corridor**, detouring TB02 past FL1 rather than routing TB03 to the right. The superseded right-side W008/W009 overlays are preserved for audit. `scripts/router.js` owns the route rule, and `tests/driver-supply-left.cjs` covers all six power conductors. Routing is a drawing preference, not proof of an installed wire path.

The generated [Rail 1 functional SVG](docs/rail1-functional.svg) is reproducible with `node scripts/render-rail1.cjs`. **Exports → Rail 1 AC candidates CSV** provides twelve short, provisional label texts (`IN-L`, `PS2-L`, etc.) without physical slot assignments. Source: `manufacturing/rail1-ac-label-candidates.csv`, reproducible with `node scripts/rail1-label-candidates.cjs`. These candidate rows are deliberately **not auto-enabled** for the ZBF6 printable manufacturing manifest until the owner approves each wire-to-label slot mapping.

Remaining owner evidence for physical pin-level completion: block/contact terminal numbers, which jumper bridges which level, twelve observed wire landings and K1 main pole wiring, relevant breaker ratings, and measured rail clearances. **No electrical installation, safety verification, manufacturing approval, production deployment, or physical cutover is implied.**

## Start here

1. Open `index.html` from the repository or extracted ZIP. On a Mac, use Chrome, Safari or Firefox. If file-origin storage or opening is restricted, run `python3 -m http.server 8765 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8765/`.
2. Select **Reference photographs** to review the supplied evidence.
3. Measure the actual mounting area (width, height, depth). The seeded 450 × 550 × 160 mm enclosure is a placeholder, NOT the measured enclosure. Enter your values and check Measured cabinet only after confirming them.
4. **As recorded** displays observed hardware. The placement is estimated until corrected. Select or drag a component; enter measured X/Y, width/height/depth in its inspector. Verify dimensions and recorded position independently. Coordinates originate at the mounting area's upper-left corner; +X right, +Y down.
5. **Proposed layout** displays the proposed field terminal bank and rightward controller relocation. Drag or edit proposed positions without changing the recorded positions. Component definitions (including dimensions and terminals) are shared across the two views.
6. **Wiring** displays graph edges. Choose two terminal dots, or use Connect terminals for precise endpoint selection. The proposed graph is hidden by default in As recorded and shown in Proposed layout. Dashed wires are proposals, not installed connections. Set status, wire gauge, label, display color and optional path waypoints in the connection inspector. Wire colors here encode logical domains and are NOT conductor-color instructions.
7. **Trace** traverses the visible recorded graph, including proposed internal links if enabled. It is not a voltage/current calculation or dynamic contactor simulation. Turn off proposed wiring to inspect recorded links alone.
8. **Review** highlights incomplete verification, overlaps, out-of-bounds placements and selected known dangerous graph relationships. It is intentionally not an electrical engineering or safety compliance tool.
9. **Export project JSON** after changes; save to `projects/cnc-6040.json` (replace the starter only once you deliberately accept the updated record). This is the durable handoff for Codex. Import it on another machine or in another browser. Autosave is best-effort per browser origin; it is not a substitute for exporting.

## Placement and mechanical organization

- Drag footprints with Placement selected; 1 mm snap is optional. Shift while dragging aligns the vertical center to the nearest modeled rail. This is a geometric convenience only, not a model-specific DIN clip fit check.
- To add a label, divider, rail, duct, terminal, or custom device, use **+ Component** and choose its type. Label components display their name; physical spacers/dividers are measured rectangles. Duplicate existing blocks to speed catalog creation.
- Terminal offsets are local millimetre coordinates relative to component upper-left. Enter terminal IDs, coordinates and verification flags; add extra terminals as needed. Editing a terminal ID updates its connections. To make major model edits (e.g. deleting a terminal), edit the JSON with Codex and reimport after validating endpoints.
- Wire paths default to orthogonal display routes, not automatic duct routing. Set explicit waypoints as `[[x1,y1],[x2,y2]]` in absolute cabinet coordinates. Path length is a 2D estimate, excludes depth and service slack, and is not a cut length.
- SVG exports use physical `mm` dimensions (including 18 mm border each side). A correctly calibrated printer at 100% can print a 1:1 drawing, possibly tiled across sheets. Confirm a known ruler dimension before using any print for layout. Screen zoom does not imply true physical screen scale.

## Exports

- JSON: authoritative user-edited project state, including planned and recorded positions and connectivity.
- Component CSV: inventory and selected-view coordinates.
- Wire CSV: endpoint IDs, connection kind, status, color, gauge, route length and notes.
- SVG: selected view, with scale encoded in physical units.
- Review report: review issues for the selected view.

## Project contents

```
index.html                    self-contained runnable application
index.template.html           editable source template (HTML/CSS/JS)
projects/cnc-6040.json        starter / working project authority
projects/schema.json          pending import / update for multi-surface fields
evidence/                     27 original image paths (26 unique), previews and manifest
docs/CODEX-HANDOFF.md         context, decisions, next tasks
docs/DATA-MODEL.md            data semantics and verification workflow
docs/preview.png              actual browser screenshot
scripts/build.py              embed current JSON + photos in index.html
scripts/seed.py               original fixture generator (pending import; do not overwrite edited state)
tests/smoke.py                original smoke test pending import and multi-surface update
AGENTS.md                     agent instructions
```

The starter uses original code, not a fork. The existing mechanical library remains a separate provider: <https://github.com/Cdaprod/din-rail-component-library>. No manufacturer CAD assets or third-party simulator source are bundled. No project license has been selected on the owner's behalf. The supplied cabinet photographs are private working evidence; review/remove them before publishing a public repository.

### Development

Python standard library only for generating HTML:

```sh
python3 scripts/build.py
```

This embeds `projects/cnc-6040.json` and the cached reference image previews into `index.html` (falling back to original files when no preview is available). Do not hand-edit the generated HTML; edit `index.template.html` and rebuild. Do not execute `scripts/seed.py` after user data has been recorded: it replaces the initial JSON fixture.

Original smoke-test command (requires Playwright, Chromium and importing the pending test file):

```sh
python3 -m pip install playwright
CHROMIUM=/path/to/chromium python3 tests/smoke.py
```

The smoke test injects the standalone HTML into a browser page; it exercises rendering, mouse drag, distinct recorded/proposed placement, undo/redo, terminal connection, review, embedded evidence, JSON export/import and SVG export. Direct file/localhost navigation was blocked by the build environment's browser policy, so file-origin persistence and Safari behavior were not verified. Local storage failure is handled by displaying an export reminder.

## Safety / limitations

This application is a documentation and placement tool, with a static connectivity graph. No exact cabinet dimensions, physical terminal pin locations, or complete installed wire connections have been verified in the starter. It does not simulate energized circuits, fault currents, coil/contact behavior, thermal effects, insulation distances or safety category performance. It cannot certify a cabinet or authorize energization. Do not use provisional diagrams as installation instructions. De-energize and verify isolation before inspection; follow manufacturer instructions and obtain qualified electrical review before commissioning. Physical components, breakers, fuses, contactor ratings, safety circuit and protective earth require independent verification.

## V0.2 multi-surface update

See [multi-surface documentation](docs/MULTI-SURFACE.md). Use the surface selector to inspect door, connector plates and machine field wiring. Cross-surface trace is global; NC assumptions are optional. Previous local autosaves are preserved separately.

## V0.2.1 evidence restoration

Restores the original `docs/preview.png` and archives the uploaded cabinet references with SHA-256 checksums. The standalone gallery embeds 26 image previews and links to originals. Existing V0.2 local edits are preserved; the evidence catalog is merged by original file path or known legacy alias, not by replacing the project. Original photograph metadata and physical verification remain distinct.

## V0.2.2 wire and terminal identification

Select Function colors or Conductor colors. Function colors distinguish power domains, motion phases, latch, limits, probe and PE; they are not physical conductor instructions. Physical conductor colors default to unknown unless observed or explicitly proposed. Green/yellow PE uses a striped display. Select Selected labels, All wire IDs, All terminal IDs, All labels, or No labels. Wire marker defaults to its stable W-number, and terminal markers are component:pin. Export wire schedule, terminal schedule and two-end marker-label CSV. Existing electrical endpoints remain unchanged. E09 Working Copy screenshot removed; previous saved catalogs filter that retired file.

## V0.2.3 — fuse branches and visible routing

The starter opens in Proposed layout / Wiring, with dashed proposed connections visible. Wires above parts is enabled by default; switch it off for the previous behind-footprint view. Automatic routing escapes external terminals and routes F01–F05 output-to-terminal links through the bank gap using staggered lanes. These are diagram paths, not measured cable routes. Fuse branches opens a clickable outgoing connection schedule; F07 remains deliberately spare. W129/W130 are proposed DC1-to-MCU1 output links, conditional on verifying regulated 5 V input and avoiding existing power/USB backfeed. Previous local project edits are not replaced; users of existing local saves may need to add those two proposed links manually or export/reconcile their state with the updated starter. No connections have been promoted to verified.

## V0.2.4 — static wiring guides

[Open the committed wiring guide index](docs/wiring-guides/README.md). Ten SVGs cover the five mounting surfaces in both layouts. They are independent of editor settings, with clear endpoint and terminal schedules. Exports → Readable wiring guide SVG or All guide sheets ZIP. The latter includes your current JSON. Export project JSON now also offers preview, share and copy-source fallbacks for embedded browsers. Working Copy's preview cannot write directly into the Git repository. Regenerate committed guides with `node cabinet-studio/scripts/generate-guides.cjs` from repository root after updating project JSON. Browser export does not mutate the model. Geometry and wiring remain provisional.

## V0.2.5

[Door alignment, obstacle routing and compact export](docs/DOOR-ROUTING.md). All 10 static guides regenerated. Export → Copy surface positions for a small placement-only handoff.

## V0.2.6 — conductor lane regression fix

[Routing and trace changes](docs/CONDUCTOR-LANES.md). Dedicated fuse lanes, thinner wires, circuit isolation and physical/internal display layers. All guides regenerated.

## V0.2.7 — control and AC reference

[Control and AC functional reference](docs/CONTROL-AC.md) · [SVG](docs/wiring-guides/control-ac-reference.svg). K1 auxiliary mechanically attached; seal-in graph revised to owner reference. Mains breaker assignments remain unverified.

## V0.2.8 — AC planning overlay and control routing

[AC branch planning and limitations](docs/AC-BRANCH-PLAN.md). Candidate QF paths are blocked for installation and excluded from continuity trace. All guides regenerated.

## V0.2.9 — as-built evidence correction

[Existing AC wiring evidence](docs/AC-BRANCH-PLAN.md). Speculative AC branch assignments withdrawn. Observed conductor ends and owner-reported relationships are documented separately from complete graph edges.

## v0.3.0 — as-built conductor routing and cross-page wiring

[**Mains-to-door walkthrough, evidence protocol, and cross-page operation**](docs/AS-BUILT-MAINS-TO-DOOR.md)

The toolbar now includes **01 → Incoming wiring**, an 11-stage observation workflow starting at mains entry; **Record visible conductor** draws a physically observed partial conductor without inventing remote connectivity; **↔ Page / harness port** allows editing the page transition used by cross-surface wires. In Wiring mode, select a terminal on the cabinet page, switch to Door · inside, and select its destination. A single wire ID exists on both surfaces, with independent route waypoints per page. Clicking the cross-page badge navigates to the opposite surface. Observations and proposed graph edges are separate; no new mains connectivity is asserted.

This version retains the existing saved project import/export flow and unverified terminal IDs. The standalone `index.html` is built from the authoritative `index.template.html` and `projects/cnc-6040.json` with `scripts/build.py`. Tests: `node --test tests/*.cjs` from `cabinet-studio`.

### v0.3.1 — readable destination harnesses

As recorded is the default. Cabinet-to-door, panel A and panel B have independent provisional page ports. Grouped cross-page paths expand on demand; select a wire to focus its endpoints and inspect its function and status. Tap amber waypoint handles to reposition existing manual route points. [Workflow and limitations](docs/AS-BUILT-MAINS-TO-DOOR.md).


## V0.3.2 — persistent SVG exports

Current view and readable guide SVGs can now be saved directly into [evidence/outputs](evidence/outputs/README.md) with deterministic names and overwrite behavior. Run `python3 scripts/serve.py` from `cabinet-studio`, or use a supported directory picker. Full-file clipboard fallback replaces chunking. The optional server is separate from the standalone editor and does not write project JSON or push Git. For iPhone Safari on a trusted LAN, see the output-folder instructions. Tests: `python3 -m unittest discover -s tests -p 'test_*.py'`.


## ZBF6 terminal label manufacturing

The standalone **Exports → ZBF6 label manufacturing** workflow provides
editable component selection, short printed IDs, top/bottom face orientation,
stack grouping, configurable max strip length, integrated micro-bridges
(including supports under both snap legs), optional face cant, and support
alternatives. Export `cabinet-labels.json` for full geometry settings or CSV
for assignment-only transfer. Settings persist in project exports as
`zbf6Manufacturing`, without changing wiring or terminal records.

[Complete workflow and pinned library dependency](docs/LABEL-MANUFACTURING.md) |
[CadQuery/OpenCASCADE label geometry authority](https://github.com/Cdaprod/din-rail-component-library/blob/feature/zbf6-cabinet-label-manufacturing/docs/zbf6-manufacturing.md).
The original STEP is stored once in the component library; generated files
contain no printable build plate. CAD validation is not slicer or fit approval.


### 2026-12-28 · Owner-proposed upstream AC pinout

The `rail1PinoutRevision=1` model translates the owner's switch, breaker and AC terminal photographs into **proposed—not installed or verified—wiring**: a schematic bulkhead at approximate `(0,25)`, S0's bottom T1/T2/T3 to upper L1/L2/L3 (third pole unused), Q0 DZ47N-63 dual top L1/L2 and bottom T1/T2, Q0 output to the bottom upper/live and lower/neutral positions of TBAC-L1, separate live/neutral bridges across TBAC-L1–L3, TBAC-L2 to PSU-02 (24 V, 3.2 A), and TBAC-L3 to upper CJX2-1810 K1 inputs 1L1 and 3L2. Incoming PE remains the existing PE-IN.PE → PE1.IN wire W118; the latter terminal is drawn at the bottom and J-AC-IN.PE is an internal proxy, not a duplicate conductor.

In Studio: select **Proposed layout**, enable **Proposed wiring**, use **AC circuit filter**, and select **Rail 1 paths** for hypothetical S0/Q0 and K1 conditional tracing. L and N have separate model colors and contact closures are only simulated, default open. Ten new pin-level AC wire records, four independent L/N bridge records, and eleven internal/proxy continuity records all remain `planned`, never `verified`. A legible, non-scale rendering is generated by `node scripts/render-rail1-pinout.cjs` into [docs/rail1-pinout.svg](docs/rail1-pinout.svg).

Old locally saved projects migrate only if legacy S0/Q0 terminals and PE1 landing are unmodified and no existing wires use those terminals. Custom state is retained with `rail1PinoutMigrationConflict` instead of overwritten. Owner review and qualified de-energized verification are still required for actual terminal numbering, protective-earth continuity, bridge hardware/ampacity, short-circuit protection, conductor size, routing clearance and control/stop behavior. This software is not an instruction to connect energized mains.

## 2026-12-31 · Proposed five-contact spindle aviation bulkhead

The already installed four-contact spindle connector is **not yet replaced**. The source model now documents a proposed five-contact upgrade: 1/U, 2/V, 3/W, 4/dedicated PE, 5/dedicated shield drain. The separate W-SP-5A internal shield-to-chassis bond and W-SP-5B field cable shield are planned only, not installed or verified. Shield field end is explicitly NOT bonded to the spindle case in the model. Chassis bonding must use a rated, dedicated termination; a PE1.CHASSIS reference does not authorize double-landing. Verify manufacturer pin numbering and connector ratings. A drain pin is not equivalent to a 360-degree EMC termination.

[Shareable complete proposed cabinet SVG](docs/cabinet-proposed-wiring-5pin.svg) includes all five surfaces and all 194 connection records; wire path geometry is schematic rather than physically verified. Generate with `node scripts/render-proposed-overview.cjs` and check with `node --test tests/spindle-five-pin.cjs`. Previous Rail 1/driver routes and conductor identities are preserved. Never use this export as authorization to energize equipment.
