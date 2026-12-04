# Control and AC functional reference

Owner supplied Eeschema screenshots (IMG_2147, IMG_5678, IMG_5679, IMG_5680, IMG_5681), door photo IMG_0179 and breaker/contactor photo IMG_0184, plus studio screenshots. Source images are not added to the public repository in this patch.

- The START NO contact and attached F8-11 NO contact are parallel; the STOP NC and E-stop NC follow in series. W106–W112 revised as proposed functional topology; existing A1 switched/A2 return convention retained (reference shows A2 switched/A1 return). Verify actual coil polarity and terminal labels. Reference has two series NC devices, only one physical E-stop identified; second device is unresolved. This is not a validated safety circuit.
- K1-AUX is an attached subcomponent, with stable terminal IDs; moves with K1 and cannot be independently dragged. 
- METER1 is owner-reported downstream of S0, before K1, monitoring mains neutral; no assumption of CT vs direct sensor or switched neutral. 
- AC protection and load switching are shown at functional level only in [control-ac-reference.svg](wiring-guides/control-ac-reference.svg). PSU-02 independent of K1, PSU-01 and VFD1 K1-switched intent. Actual wiring through Q0/QF1–3 not inferred. QF1 DC marking and C3 ratings of QF2/3 mean assignment requires verification; no use of C3 as VFD protection inferred. Verify VFD stop/disconnect design.
- The project JSON stores powerArchitecture separately from point-to-point connectivity. No mains connections added to the physical graph. Existing local edits migrate only when old latch endpoints/status/routes match; conflicts are flagged in Review. 
- All ten existing guides regenerated. Reference is baseline only, not a live schematic or electrical approval. No verification statuses promoted.

Trace mode now offers independent assumptions for NC contacts closed, START pressed and K1 energized. These are manual graph switches, not a powered simulation or proof of safe operation. Select a terminal after changing assumptions.
