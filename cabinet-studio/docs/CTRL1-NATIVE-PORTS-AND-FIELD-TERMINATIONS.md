# CNC-6040 controller and field termination inventory

## Scope and provenance

This change expands the owner-supplied Doesbot GRBL controller's **addressable logical port inventory**, connector catalog, candidate terminal schedule, and printable wire-marker references in Cabinet Studio. The owner reports a **15 mm front-door cutout and USB-C bulkhead intended for the Seeed XIAO ESP32-C3 gateway**, not the Doesbot's distinct native USB-B port. The reported dimension is the bore, **not** a verified exterior door coordinate or manufacturer mounting/depth specification.

The USB-up 2D controller layout and R04 UART HAT region remain illustrative. Photographs and manual labeling support *names of ports*, but do not establish individual contact-to-pin mapping, output PWM/binary behavior, GPIO safety, or return references.

## What the project now contains

- Existing component identities CTRL1, MCU1, SIG01–06, J-PROBE, J-PUMP, KR01–03 and all 165 previous electrical connection records are preserved.
- `J-USB-MCU` is a mechanically installed door USB-C bulkhead (provisional x/y, Ø15 mm cutout), with MCU1 `USB-C` as a dedicated port.
- `H-USB-MCU-01` is a **logical whole-cable harness inventory** only. It is not a netlist wire, does not represent shield, D+/D-, CC, VBUS or GND continuity, and cannot certify USB backfeed isolation.
- Additional planned hardware: `J-CTRL`, `J-DUST`, `SIG7`, `SIG8`, `TB-VFD01`, `TB-VFD02`, `FAN01`. `SIG7/8` positions **conflict with the current provisional CTRL1 envelope**; they are space reservations, *not* a fit plan. Do not drill or mount from these coordinates.
- `J-PROBE` is an insulated 3.5 mm TS jack *candidate*, with tip and sleeve aliases on its existing pins 1 and 2. Uninstalled, unverified.
- `J-PUMP` keeps its stable ID and gains the field schedule alias `J-COOL`, rather than being duplicated.
- The 28 new provisional logical ports include native USB-B, offline header, RS/PB/RN/HD, X/Y/Z +/- labels, FAN+, FAN-, SPN+, SPN-, 48V SPN group, PWM, FCES, laser 2P/3P/4P, 12V FAN and the gateway USB-C.
- The controller's pre-existing Xlim/Ylim/Zlim, Probe, VFD-10V?, VFD-GND? and STEP/DIR pin IDs remain unchanged, along with all previously proposed wire IDs.
- `portSchedule` tracks 19 possible controller/relay allocations without creating graph connectivity. `terminationCandidates` tracks 31 possible circuit identifiers and printable marker names, explicitly separate from the physical netlist.

### Cabinet Studio UI

**Controller ports / terminations** opens a browsable port allocation list with source components, intended destinations, unverifiable states, and unassigned contact inventory. Select **Inspect** to open the actual component and edit each port identifier in the existing terminal inspector. Export buttons produce:

- `port-schedule.csv`
- `candidate-wire-markers.csv` (**planning labels, not installed conductor labels**)
- `unassigned-ports.csv`

Existing `terminals.csv`, `marker-labels.csv` and `wires.csv` remain as actual model export features. Proposed candidate markers do **not** appear as installed/verified wires in those exports.

## Electrical segregation and safety

1. **SIG01–03** are owner-reported installed X/Y/Z limit terminals. **SIG04–06** are physically mounted but empty. SIG04 probe, SIG05 cycle start, SIG06 hold and proposed/uninstalled SIG07 reset are *candidate allocation only*. Existing historical removed probe wires remain inactive; do not reactivate by silently setting wire status.
2. **RS / Reset is not an emergency stop.** The K1/E-stop circuit requires independent qualified validation. Do not infer that GRBL reset removes motor power safely.
3. **FAN-/SPN- might be switched negative PWM**, not a shared PSU 0V. Coil A1/A2 connections, bridge topology, driver/transistor, polarity, surge suppression, control source and F07 protection are all unresolved. No jumper or auxiliary relay coil wire has been added.
4. VFD analog speed/reference proposals (W-VFD-01/02) remain separate from VFD FWD/GND proposed dry contact path (W-VFD-03/04 through KR01). **48V/24V DC spindle outputs do not connect to VFD FWD, GND or analog inputs by assumption.**
5. Existing KR02 cooling and KR03 extraction contacts are candidate *control outputs*. Do not wire a pump or dust extractor motor directly without verified motor-start/load ratings, protections and power segregation.
6. Laser/PWM/FCES pins are logical port-family entries; **not** fully measured electrical contacts. Do not share laser and spindle output channels until actual board and GRBL behavior are proven.
7. USB-C pigtail powers the MCU service device in some scenarios; verify no power backfeed into the gateway 5 V / control domain, flexible door service loop, strain relief, PCB clearance and appropriate panel bonding/isolation.
8. A 3.5 mm probe jack should have an insulated mounting bushing and tip/sleeve must not make inadvertent chassis bonds; verify with the enclosure de-energized and avoid inserting the plug during machine motion.

## Implementation fixes

- Logical port/group endpoints are selectable within the existing controller inspector; physical contact positions are unverified and their icon positions are schematic only.
- New field components and candidate labels are retained alongside earlier connector and relay identities.
- Previous user exports and autosaved projects receive an additive inventory migration. Existing user-customized pin IDs, verified pins and electrical conductor edges must not be overwritten.
- Generated offline `index.html` embeds the exact current JSON and photo previews. It must remain usable without a server or app account.

## Finish — acceptance

- Run `python3 scripts/build.py`; check no `index.html` diff remains after build.
- Run `node --test tests/*.cjs` and `python3 -m unittest discover -s tests -p 'test_*.py'`.
- Manually verify browser inspector, port schedule, CSV exports, planned and recorded page views, JSON save/import, and USB-C bulkhead display in door view.
- Compare native Doesbot pin naming/spacing with exact FreeCAD/KiCad drawings and controller manual. Verify the new SIG placement against measured rail and CTRL1 clearance.
- Confirm individual connector functions, control behavior and actual electrical return paths before adding active wire edges or claiming installation complete.
- No live electrical installation or machine operation is approved by this model. PR remains draft until physical and browser acceptance.
