# As-built mains-to-door wiring walkthrough

Cabinet Studio v0.3.0 captures **installed conductor evidence** independently from the proposed electrical netlist. This is an observational record, not an instruction to change, energize, or approve mains wiring.

## Open the studio

Use **01 → Incoming wiring**. Each stage has an evidence state and editable notes; select **Open component** to navigate to the corresponding page. The 11 stages begin at the incoming cable and PE, then examine S0, Q0, AC terminals, QF1/QF2/QF3, K1/F8-11, the two PSUs, VFD, the hinge harness, and door equipment. Physical terminal-to-terminal relationships must never be inferred from component adjacency or insulation color.

The physically installed cabinet is authoritative. The 2026-12-04 cabinet and door photographs support **partial conductor paths** at QF2/QF3, the snap-on auxiliary and some door controls. Their remote endpoints remain unknown; this starter **does not claim that the electrical connections are verified**. Earlier speculative AC links W131–W155 remain withdrawn.

## Distinguish an observed conductor from an electrical connection

**Record visible conductor** creates or edits an entry in `asBuiltObservations`. It may have a verified identified `pin`, a provisional `localAnchor` relative to equipment, or a free `start` point. `drawnPath` is an array of absolute page-local millimetre points, representing only the *visible or documented* portion. The blue ring means the far end is open/unresolved. A record is **not a conductive graph edge** and does not participate in Trace.

The photo evidence may show that a conductor exits an assembly without establishing its contact number or destination. Do not assign a numbered NO/NC contact solely from relative photo position. When endpoints are established, use **Connect terminals** to create a *separate* graph connection, then set its status and evidence. This does not automatically remove the photographic annotation.

## Connect cabinet and door on different pages

1. Choose **Wiring** and select the identified source terminal on the **Cabinet backplate**.
2. Change the mounting-surface dropdown to **Door · inside**. The pending source stays in the inspector.
3. Select the destination terminal. The editor creates a single connection ID shared by both surfaces, initially with status **planned**.
4. On either page, click the wire's cross-page portal to jump to the other end. **Edit endpoints** also has independent **From surface** and **To surface** selectors.
5. **↔ Page / harness port** edits the provisional physical location where wiring leaves each drawing page. This is not an electrical terminal. In the wire inspector, **Waypoints** edits `surfaceRoutes[activeSurface]`, rather than silently sharing coordinates across pages.

The route engine attempts bounded orthogonal corridors to each surface's portal. It avoids known 2D component faces where possible; if it cannot find a valid path, the wire is marked **unrouted**, never drawn through obstacles as if confirmed. Wiring-duct segregation, bending radius, slack at the door hinge, minimum clearance, strain relief, 3D accessibility, conductor lengths and cable shielding require separate physical verification. The exported static SVGs and browser drawing use the same route engine.

## Evidence status, safety and open questions

- **Observed** means physically visible or owner reported, not continuity-verified.
- **Planned** means a proposed graph edge; the recorded view excludes it.
- **Verified** requires actual supporting evidence, measurements and appropriate qualified checks.
- QF1 is labelled Power Supply Breaker, but its exact application and visible DC rating require verification. QF2/QF3 C3 markings do not establish suitable protection for a high-input-current VFD.
- The reported meter arrangement is supply downstream of S0 and current measurement associated with incoming AC neutral, not DC negative. Sensor details and terminals are unidentified.
- K1 and attached F8-11 are one mechanical assembly; no arbitrary functional assignment of the contacts is made.
- PE remains independent from control and motion 0 V. A bond observed on the door does not prove measured earth continuity.

**Never use this drawing as an authorization to energize, or work on live circuitry.** An appropriately qualified person must isolate the cabinet, establish absence of voltage, identify installed endpoints and evaluate protection, insulation, wiring practices and stop behavior before operation.

## Developer checks

Run `node --test cabinet-studio/tests/*.cjs` from repository root or `node --test tests/*.cjs` inside `cabinet-studio`, then `python3 cabinet-studio/scripts/build.py` (or run from the studio directory with `python3 scripts/build.py`). Edit the template and project JSON, not the generated standalone `index.html`. Import/export the current browser project JSON before replacing an older local autosave. The migration adds only missing observation IDs, walkthrough stages and page ports, keeping unrelated user edits intact.

## v0.3.1: destination-specific harnesses

The default is As recorded, with proposed connections off. Each local/remote page pair has its own editable diagram port under `harnessPorts[local][remote]`. Old universal ports are retained as legacy data; migration never changes connection endpoints or observation records. Port locations are provisional, not measured. In grouped mode individual cross-page paths are hidden until selected or expanded; the numbered destination indicator is a navigation/display grouping only, not a conductor splice or confirmed common cable. Expand a group in the harness list to see terminal-to-terminal IDs, or use All individual cross-page wires. Trace dims unrelated graph paths. Wire inspector supports canvas waypoint placement/movement, copy drawn bends and reset to auto; nonorthogonal or blocked manual routes remain unresolved. Existing custom waypoints may need adjustment because their destination port changed. The exported guides show individual cross-page paths and their destination-specific ports.
