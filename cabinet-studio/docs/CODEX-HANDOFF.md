# CNC-6040 cabinet handoff — 2026-12-03

## Goal

Maintain a physical-first, dimensionally meaningful, version-controlled as-recorded and as-designed cabinet model. Rapidly document existing hardware instead of manually drafting a conventional schematic. Integrate with `Cdaprod/din-rail-component-library` for printable labels, dividers, spacers, carriers and adapters. Keep the application offline and portable. User wants Codex to pick up project state without reconstructing the conversation.

## Current evidence and decisions

Photos E01–E04 are included. E01 shows the upper AC section, middle DC fuse/terminal banks, both PSUs and VFD, lower X/Y/Z drivers and Doesbot with acrylic plate, lower duct, fan and connectors. E02 identifies CJX2-1810, F8-11, Kerwinn KWB8Z-63-H and two CNYH DZ47-63 C3 devices. E03 identifies Mornsun LI75-20B24R2S (24 V, 3.2 A), NVVV NDR-480-24 (24 V, 20 A), three large and four small fuse holders, five double-level blocks. E04 documents controller/driver area. These photos do not establish terminal continuity or safety ratings. Layout is approximated; all seeded dimensions, placements, terminal offsets and wiring are unverified.

User reported that the auxiliary contact is used in the E-stop latching circuit and the main contactor switches the larger PSU and VFD. No full conductor tracing or coil verification performed. Proposed independent Mornsun control domain remains supplied when K1 releases, while motion PSU and VFD input power are intended to be removed. This is a functional intent, NOT an approved E-stop implementation. No automatic reenergization or queued movement should occur on restoration; verify independently.

Proposed DC assignment (pending hardware verification): F01/F02/F03 X/Y/Z DM542T, F04 Doesbot, F05 24-to-5 V converter for ESP32, F06 latching circuit, F07 reserved. Two positive feed groups: F01–03 from NVVV, F04–06 from Mornsun, no post-fuse positive bridging. Five double-level terminals: TB01–03 driver branches, TB04–05 control branches, independent positive levels; separate return groups 0V-M and 0V-C. Any intentional 0V reference link depends on verified STEP/DIR topology, isolation and grounding design. No positive tie. Verify approved bridge ratings and aggregate current. The seeded graph contains only proposed DC distribution and through links; it intentionally leaves AC, latching output, PE, VFD, control-signal and field wiring incomplete.

Lower rail photographed: X/Y/Z drivers then controller. Proposed: X/Y/Z drivers → field signal terminal bank → Doesbot (retain orientation, move right). Board carrier must preserve USB plug and cable-duct clearance, support elevated mounting, and avoid conductor conflicts. Signal bank proposed six double levels; X and Y each have two switches, Z one, plus probe; confirm whether switches share axis input or require individual terminal assignments. Never infer passive/active sensor voltage. ESP32-C3 module is mounted on controller; XIAO ESP32-S3 is the handheld MPG, not a second cabinet gateway. Verify UART logic and USB backfeed. No actual pin positions are verified.

Related repositories: `Cdaprod/din-rail-component-library` (mechanical library, DR-001/003/004/005 prototypes, 006–008 planned; TH35-7.5 assumption), `Cdaprod/lolin-s2-mini-cnc-mpg-pendant-controller` (pendant/gateway), and existing Doesbot FreeCAD enclosure work. Use actual repository assets only after inspecting them. Do not claim that reference rectangles are exact manufacturer models. DR-005 labels and dividers are supplemental organizers, never certified end covers or insulation barriers.

## Open tasks (ordered)

1. Import the user's newest exported project JSON; preserve it in Git. Ask for measurements only where necessary: mounting area, rail origins/lengths, duct footprints, enclosure depth, existing device footprints, controller mounting height and connector access. Update verified flags only when evidence supplied.
2. Add photo overlay calibration (planar homography with measured reference corners, separate depth handling); persistent photo attachment/import. Add per-component evidence records and revision history. Current photo viewer is reference-only, no automatic scaling.
3. Add reusable manufacturer component catalog with measured pin locations, rated commercial parts and explicit provenance. Integrate existing mechanical STEP/geometry reports and label exports without importing GPL/noncommercial code unintentionally. Add physical rotation, rail mounting constraints, rail spacing and 3D clearance models. Current footprints are 2D, no orientation transforms.
4. Improve wire editor: select terminal labels at zoom, waypoint dragging, duct occupancy, labeled wire ends, terminal level/bridge visualization. Add netlist and schematic generation from verified topology. Do not hide unknowns or infer internal contact states.
5. Optional contactor/relay simulation with explicit component behavior, separate from verified wiring and no connection to real machinery. Model supply, coil, fuse, switches and contact state with clearly documented assumptions. Keep safety evaluation external.
6. Expand test coverage: physical pointer selection of small terminals, touch, file-origin storage, Safari, import corruption, graph integrity, label exports and verified-status provenance. Test 1:1 print with measured scale bar.

## First Codex instruction

Open this repository, inspect AGENTS.md and the latest projects/cnc-6040.json, run the browser editor without adding dependencies, then continue from the handoff above. Do not recreate the project, overwrite user edits, or silently fill in measurements, electrical pins, or wiring. Prioritize a practical fast cabinet authoring workflow; use the existing DIN rail library as a reusable source of mechanical parts.

## 2026-12-03 multi-surface update
Read docs/MULTI-SURFACE.md. Preserve surface IDs, condition fields and new component/wire IDs; implement measured per-surface dimensions, evidence ingestion and safe merge of locally exported v1 project edits before replacing starter. Never mark inferred wiring verified.

## Evidence restoration (V0.2.1)
Preserve active evidence IDs E01–E27 (E09 retired) and `evidence/manifest.json`; all catalog entries now have original paths and SHA-256 checksums. Keep legacy evidence JPEGs for compatibility. Cached resized previews in `evidence/previews.json` enable offline HTML. Rebuilding does not replace original photographs or user-recorded geometry. `docs/preview.png` is the restored V0.1 screenshot; regenerate a real current screenshot after browser testing.


### V0.2.2 identification
Wire markers default to stable connection IDs. Physical insulation color and its evidence status are distinct from function colors. Terminal markers use component ID and pin ID. Marker CSV lists both ends of each physical wire and terminal CSV lists all addressable pins. E09 Working Copy screenshot is retired; preserve all other evidence IDs. Browser regression and measured wiring verification remain pending.

## 2026-12-07 spindle control proposal

VFD1 now exposes the sixteen photographed control-row labels, preserving existing power pin IDs. K2 is a proposed normally-open dry-contact interface; its placement and all pin offsets are illustrative. W-VFD-01 through 05 are planned-only (05 is a conditional internal contact), with no recorded conductor hue or gauge. Choose Proposed layout and Spindle / VFD filter; Trace can optionally assume K2 closed, never live state. The analog common is not PE or a PSU-return bond. No coil/driver/enable wire is asserted; Doesbot axis EN is not spindle enable. The owner photograph is not published. Reference: https://en.cs-lab.eu/wp-content/uploads/2022/02/a2-vfd-manual.pdf pp. 5, 11–12; board output pin order and behavior require physical verification. Existing browser/import state is migrated additively, skipping occupied terminals and user K2 IDs; fresh user export was not supplied. This is not commissioning authorization.

## 2026-12-07 bottom aviator panel

Owner confirms bottom placement; reference photos E06/E07/E17/E18/E21 were reviewed. Backplate uses independent diagram-only bottom transition ports per field connector (not measured hole locations), keeping the existing panel-a/panel-b identities and physical panel pin model. Bottom aviators focuses the field wiring, with expandable individual bundles and an inside projection below the board. Motor GX5 and limit GX3 endpoint graph preserved. W-SP-1A through 4B plus W-SP-PE model provisional U/V/W/PE; no verified pin or conductor assignment, pin 4 body continuity unresolved; separate rated PE termination required. VFD output cable must be segregated from low-voltage limit inputs. Existing manually routed cross-page wires keep their original portal. Existing local projects receive additive migration; if spindle endpoints already occupied, skip spindle proposal. Baseline unresolved backplate W012/W014 are unchanged. No actual user export, physical measurements or browser commissioning supplied.

## 2026-12-12 SIG common return

The proposed active SIG1–SIG4 bank uses three explicit 0V.out bridge edges (B-SIG-0V-1 through 3), one controller signal-ground feed W103 at SIG4, and four unchanged signal paths (blue proposed insulation). W053/W072/W089 are retired planned individual returns. SIG5/SIG6 remain unassigned. No ties to PE, supply returns, VFD common or isolated interfaces are added. Physical continuity, probe compatibility and bridge rating/fit remain unverified. Existing local/imported projects migrate only if the complete affected return network matches the old untouched baseline; otherwise retain local data and show a review conflict. No new user export supplied. Static SVG wiring guides regenerated; bridge paths offset 3 mm into the terminal bank for diagram clarity, not measured jumper geometry.

## 2026-12-12 remote VFD keypad

HMI1 is the proposed K8001UX keypad mounted to the right of the key latch in the inside-door view. Footprint 65 × 100 mm and placement are illustrative; no cutout, depth, mounting holes or clearance verified. VFD1 has ten new logical HMI.01–10 contacts, HMI1 J1.01–10, connected only by planned W-HMI-01–10 in dedicated H-VFD-HMI-01 hinge harness. The mapping is a proposed correspondence, not physical pin numbering or signal functions. Preserve separate mains, PE, spindle, SIG and analog control nets. Confirm manufacturer cable compatibility, insulation/isolation, length, mating orientation, flex/service loop, closed-door clearance and command-source behavior before installation. Keypad STOP is not E-stop. Existing local/imported projects migrate additively or report conflict; owner photos are not published. Exterior face preview is illustrative, not a cutout drawing.

The keypad routes preferentially use a shared diagram-only cable corridor to the hinge, without treating overlapping conductor paths as junctions. Proposed VFD header contacts are hidden on the recorded drawing. All ten guide sheets are regenerated.
