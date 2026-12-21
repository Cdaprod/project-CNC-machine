# CTRL1 / HF41F relay reconciliation — PR #5

## Authoritative owner reference

Owner-attached corrected spatial map: [CTRL1 USB-up illustration](https://github.com/Cdaprod/project-CNC-machine/pull/5#issuecomment-7926816701).
The linked image is part of the PR discussion. It is **conceptual**; the FreeCAD master sketch and KiCad connector data are the dimensional and pin-identification sources once imported.

- Orientation: **USB exits toward the top** of the cabinet.
- R04: **UART interface and mounted ESP32-C3 HAT**, modeled as independently traceable `MCU1`, attached to `CTRL1`.
- R01 USB; R02 offline controller; R03 limits; R05/R06 axes; R07 adjacent header; R08 power/FAN/SPN; R09 VFD/laser; R10/R11 provisional accessory/reset features.
- The SVG-style board regions and pin anchor coordinates are illustrative 2D abstractions. All `verified` flags remain false. No 3D rendering or inferred wiring is required.

## Approved RAIL3 proposal

`DRV-X → DRV-Y → DRV-Z → PE-SIG → SIG01–06 → CTRL1 (+ MCU1 at R04) → KR01–03 → separate spindle-cable corridor`.

CTRL1 planned placement: x=245 mm, y=376 mm; approximate footprint 89×116 mm. KR01 x=342, KR02 x=358, KR03 x=374. **These are not measured clearances or installation approval.** Keep the VFD spindle power cable segregated; if relay contacts switch mains rather than low-voltage control, reassess their placement/insulation segregation.

## Stable electrical identities

| Purpose | Component | Terminals | Status |
|---|---|---|---|
| VFD run interface | KR01 (replaces virtual K2) | A1/A2; 11 COM, 12 NC, 14 NO | Proposed physical module |
| Spindle cooling command | KR02 | A1/A2; 11/12/14 | Function proposed, external endpoints unknown |
| Extraction command | KR03 | A1/A2; 11/12/14 | Function proposed, external endpoints unknown |
| Ground block left of SIG bank | PE-SIG | TOP.1/2; BOTTOM.1/2 | Owner reports installed; classification unverified |
| Limit terminals | SIG01–03 | SIG/0V in/out | Owner reports installed; continuity not verified |
| Spare field terminals | SIG04–06 | SIG/0V in/out | Owner reports installed and physically empty |

**Do not connect VFD GND, PSU return, cabinet PE and passive-input common together by proximity or shared terminology.**

The previously approved proposed VFD-run conductors **retain their IDs and labels**:

- `W-VFD-03` — `VFD1.GND → KR01.11`.
- `W-VFD-04` — `KR01.14 → VFD1.FWD`.
- `W-VFD-05` — hypothetical `KR01.11 → KR01.14` NO contact when explicitly assumed energized. **Internal trace only; not a conductor.**
- `W-KR01-NC` and `W-KR02/KR03-NO/NC` are similarly hypothetical, mutually exclusive internal contact states.

No coil or load-power wire is assigned to KR01–03. No removable relay bridges are assumed installed. F07 is a **candidate** auxiliary control fuse, not a wired branch.

## Doesbot native interface review

The owner-supplied Doesbot *4-Axis Grbl Controller Instruction* identifies: 24V FAN (listed 5 A max), 24V SPN (15 A max), 48V SPN (15 A max), 12V fan, 12V laser connectors (2P/3P/4P), and 1–10V VFD output.

**Documented presence is not a verified independent switched command.** Preserve the existing `W-VFD-01` and `W-VFD-02` analog speed/reference proposal. Confirm actual terminal polarity, voltage/common, board revision and firmware behavior before wiring. In particular:

- Does `M3 S...` / `M5` produce a stable binary signal or speed-dependent PWM at the proposed SPN port?
- Is FAN permanently powered, thermostat-driven or controlled by `M7/M8/M9`?
- Are laser and spindle PWM alternative modes of one output rather than independently available auxiliary channels?
- Is there a dedicated spindle-run, coolant and extractor output independent of axis EN?
- What is the actual switching circuit, suppression, relay-coil current, 24V-PSU capacity and E-stop permissive architecture?

No new `DO1`, GPIO assignment, microcontroller firmware behavior, output-driver device or relay coil wire is approved pending answers.

## Route preservation

Stable wire IDs, conductor colors, proposed/observed statuses and all unchanged routing overrides survive. Existing manually reviewed paths invalidated by CTRL1, MCU1 or SIG bank movement remain in `diagramRouting.supersededRoutes` with original endpoints and coordinates. Active overrides contain only paths still eligible for the current layout; other wires use the routing engine's automatic fallback. **Archiving is not a claim that those routes have passed visual re-review.**

The former SIG04 probe concept is retained in Git and in inactive (`removed`) historical records; `W103` is the single proposed SIG03 → CTRL1 SIG-GND return. B-SIG-0V-1/2 remain proposed; B-SIG-0V-3 is inactive.

## Finish — regression and acceptance

1. Run `python3 scripts/build.py` in `cabinet-studio`; generated `index.html` must embed exact project JSON and all 26 evidence previews. The PR's generated HTML is reconstructed from those same inputs.
2. Run `node --test tests/*.cjs` and `python3 -m unittest discover -s tests -p 'test_*.py'`.
3. In a desktop browser and iPhone Safari, test Proposed/As recorded, move CTRL1 and verify MCU1 follows, select its pins and existing `W129/W130` traces, filter spindle/VFD and select KR01.11/14, inspect NO/NC under both KR coil states, toggle wire layers, and export/import round-trip.
4. Review the affected automatic-routed wires against label collision, bend/crossover and duct constraints; convert acceptable routes into reviewed overrides as appropriate. No crossings are electrical junctions.
5. Validate controller FreeCAD/KiCad coordinates, relay socket terminal markings, dimensions, load currents and actual wiring **before** checking physical/electrical verified flags or merging.
6. The existing machine E-stop/K1 seal-in architecture is not certified by this diagram. Do not energize or alter cabinet wiring from this model alone.

The PR remains draft until these final checks are complete.
