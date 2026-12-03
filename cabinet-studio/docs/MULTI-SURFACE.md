# Multi-surface cabinet update

2026-12-03. Five surfaces: backplate, door inside, connector plate A inside, spindle/aux panel, machine field devices. Positions and dimensions are placeholders. Door front photo is mirrored relative to rear; actual coordinates require measurement. Select an inventory entry to navigate to its surface. Cross-surface wires have endpoint stubs; click a wire and use Show from/to surface. No cut length is calculated for cross-surface wires. Trace traverses the global graph, not only the active view. NC contact edges are excluded unless the explicit NC assumption is enabled; START and K1 contacts remain excluded. Not a circuit simulator.

## Evidence
- IMG_0116.jpeg: inside door wiring and hinge; rear of switches/meter; green/yellow door bond.
- IMG_0117.jpeg: rear connector terminals and controller edge.
- IMG_0118.jpeg: outside plate, three GX5 and three empty cutouts, unidentified reversed connector.
- IMG_0120.jpeg: exterior rotary disconnect, I/O pushbutton, mushroom E-stop and AC meter.
- IMG_2AE1D56C-2E95-4500-A182-5F6A08391F1C.webp: door PE ring lug close-up.

The V0.2.1 evidence restoration now includes the referenced original image files and SHA-256 manifest. Owner reports cabinet and door grounding; PE block to left of S0. No measured earth continuity or 360-degree cable shield termination has been verified. PE and DC return remain distinct.

## Limits and motors
X/Y paired NC switches in series, Z one NC, GX3 1 signal / 2 return / 3 spare: all proposed, not installed wiring. Verify actual switches, GRBL input bias/inversion, pin numbering from keyed mating and solder faces. GX5 phase pairs 1/2 and 4/5 based on prior plan; polarity provisional; 3 unused. Spindle, pump, probe connector assignments remain provisional; unknown auxiliary connector not silently identified.

## Preservation
v2 uses a separate local storage key. A previous local autosave is preserved and can be exported using the header button before authoring the new starter. Older JSON can be imported as-is with an explicit warning; reconcile it with new additions before replacing authoritative repository JSON. All existing IDs retained. Export JSON before switching versions. Existing project seed generator should not overwrite this state.

## Editor refinements
Each mounting surface has separately editable width and height and measured flag. Review examines all surfaces and excludes cross-surface overlap comparisons. Trace displays reachable terminal counts by surface; select a surface button to follow a circuit. Wire exports include conditional-contact metadata. The evidence selector contains E05–E10 references; extract the separate evidence archive at repository root for the files, or run scripts/build.py after extraction to embed them. Missing evidence files are reported without blocking rebuild.

## Evidence restoration (V0.2.1)
All active E01–E27 references (excluding retired E09) are backed by repository originals. `evidence/manifest.json` tracks byte checksums and the one duplicate alias. Standalone embedded previews and original links are available. The historical V0.1 preview is restored; a new multi-surface browser screenshot remains pending.


### V0.2.2 identification
Wire markers default to stable connection IDs. Physical insulation color and its evidence status are distinct from function colors. Terminal markers use component ID and pin ID. Marker CSV lists both ends of each physical wire and terminal CSV lists all addressable pins. E09 Working Copy screenshot is retired; preserve all other evidence IDs. Browser regression and measured wiring verification remain pending.
