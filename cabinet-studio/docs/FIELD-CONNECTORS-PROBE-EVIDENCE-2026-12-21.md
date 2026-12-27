# CNC-6040 field-interface plan and owner photo evidence — 2026-12-21

## Scope and authority

Owner photos newly supplied in the ChatGPT session document the removable metal field-connector plate and a USB-C bulkhead lead. They establish physical appearance only, **not** pin continuity, conductor assignments, electrical connector ratings, verified shell bonding or confirmed pin counts for every socket.

These three uploaded original images remain conversation attachments, **not yet stored as binary Git blobs**. Their filenames, dimensions, byte sizes and SHA-256 digests below preserve provenance and identify the exact originals for repository ingestion. Connector data and decisions are documented here; do not misrepresent this manifest as binary image archival.

### Owner image inventory (exact original uploads)

| Stable evidence candidate | Original uploaded filename | Resolution | Bytes | SHA-256 | What the photo supports |
|---|---|---:|---:|---|---|
| E28 candidate | `IMG_1607(1).jpeg` | 864×1536 | 348289 | `d77e03d422c1eca386cd69fb1831563f4892e3bfc5286de564f73990d5a84495` | Obverse of removable metal connector panel, six clustered circular connectors, rightmost separate connector, label “Steppers X/Y/Z GX5”; close-view inspection of some connector mating faces. |
| E29 candidate | `IMG_1606(2).jpeg` | 864×1536 | 325987 | `175c70e48b1c3d4c0fc35d6a646aa42d1fee5a4be6db1e664ea14371367a17b1` | Reverse/alternate view of the same panel, circular connector solder pins, unpopulated blank area and mounting holes. No electrical pin-to-function mapping inferred. |
| E30 candidate | `IMG_1608(1).jpeg` | 864×1536 | 302718 | `0cb7bb8ee02c5bf564e8c9282c498720a9ce3fa23e220c55b419916501a68370` | Separate USB-C female panel-mount bulkhead with USB-C male pigtail. Connector compatibility with CTRL1 vs MCU1 still unverified. |

**GitHub evidence-ingestion follow-up:** after the original JPEG bytes are accessible to the GitHub Git-data API, commit to `cabinet-studio/evidence/originals/`, record Git blob SHA and paths in `evidence/manifest.json`, append E28–E30 to `projects/cnc-6040.json` as appropriate, refresh `evidence/previews.json`, and regenerate the portable `index.html`. Preserve existing E01–E27 identities. Do not infer image publication from the presence of metadata here.

## Existing panel — what is observed versus unknown

- The owner reports the X/Y/Z stepper GX5 connections and the grouped panel appears installed/mechanically assembled.
- Grouped connector faces suggest motor and limit families, but individual connector pinout, wire continuity and GX3 allocation require inspection against owner labels and DMM before assigning.
- The distinct rightmost connector is already physically fitted; **do not declare it unused or repurpose it as probe, pendant or spindle without identifying its current intended allocation**.
- Do not drill additional holes until panel outline, rear clearance, hole spacing and keyed mating connectors are confirmed.
- Avoid using interchangeable mating connectors for dissimilar high-voltage VFD motor output and low-voltage probe or control.

## Planned field-interface schedule (not as-built connections)

| Interface | Internal path | External form factor | Status |
|---|---|---|---|
| `J-PROBE` | Doesbot PB/Probe candidate → SIG04 signal; compatible controller probe return → SIG04 second level → isolated two-contact probe connector | Insulated 3.5 mm TS/mono panel jack **candidate**, or locking two-pin connector | Not installed/wired; confirm PB pin and signal reference first |
| `J-CTRL` | Doesbot RN/Run, HD/Hold, RS/Reset and verified common to independent pendant controls | Keyed multi-pin low-voltage connector; remote pendant may already have its own interface | Proposed; avoid consuming reserved MPG/handheld connectors |
| `J-COOL` | KR02 isolated contact → approved cooling equipment command input or separate rated switching hardware | Connector selected after pump voltage/current and pump location are known | Unassigned; no relay coil driver or motor feed assumed |
| `J-DUST` | KR03 isolated contact → extractor remote enable or separate appropriately rated contactor | Selected after machine/dust extractor control protocol and ratings are known | Unassigned; do not directly assume mains motor switching |
| `J-USB` | Intentional USB communications port of CTRL1 **or** MCU1; do not assume one is a transparent pass-through for the other | Supplied USB-C female bulkhead → USB-C male tail | Part physically in hand, not yet installed/verified against target device |

SIG01–03 are physically populated limit terminal blocks. SIG04–06 are physically mounted **empty**. The previous SIG04 probe proposal remains deliberately inactive (`removed` connections) pending owner-approved pinout. The earlier proposed SIG05/RN, SIG06/HD, SIG07/RS mapping is a future option, not a recorded connection, and SIG07 has **not** been installed.

## Recommended 3.5 mm touch-plate proposal

A standard passive, normally-open plate and tool clip needs exactly two electrically isolated conductors, typically controller PROBE signal and the controller's compatible signal reference. **Neither conductor should be joined to cabinet PE, VFD GND or grounded connector metal by assumption.**

Two-contact TS/mono candidate:

- TIP → probe signal candidate (`CTRL1.Probe` via `SIG04.SIG`).
- SLEEVE → controller-compatible probe return candidate (via `SIG04.0V`).
- No jack switch/shunt terminals used unless intentionally designed and verified.
- Select an **insulated-bushing** jack suited to metal enclosure mounting; verify no continuity from tip/sleeve to panel/chassis with plug inserted and removed.
- An ordinary jack may momentarily short contacts as the plug is inserted or removed, and can be dislodged by vibration or cable pull. Never connect/disconnect during probing/motion. Verify open/closed status without machine movement before any probing routine.
- For a three-wire powered/active probe, do not assume TS is sufficient; use a keyed three-plus-conductor connector appropriate to the actual probe supply and logic.

Mechanical concerns: choose a convenient protected panel location with strain relief, cable bend clearance, durable `PROBE` labeling and no high-voltage neighboring contacts.

## Next work — implementation fixes

1. Identify and document **every existing removable-panel connector** by hole position, connector family, pin count, physical keying and intended load. Use continuity testing while the cabinet is safely isolated to reconcile `J-MOT-X/Y/Z`, `J-LIM-X/Y/Z`, and the separate rightmost connector without relying on appearance.
2. Decide `J-PROBE` connector family: insulated 3.5 mm TS if only a removable passive two-wire touch plate; locking keyed two-pin if cable retention and repeated use outweigh convenience. Verify the actual probe type and pinout first.
3. Distinguish CTRL1's USB port from the ESP32-C3 HAT's USB-C port. A USB-C-male bulkhead pigtail cannot be assumed to mate with or act as the main controller USB without inspecting the host receptacle and serial/firmware role.
4. Keep SIG04–06 spare/empty in the active electrical graph until a specific interface is approved; do not reactivate historical probe wiring or add proposed bridges just because a connector is mounted.
5. Keep KR02/KR03 contacts independent and unbridged; determine cooling load and dust extractor interface before specifying external ports.
6. Archive the **original** E28–E30 photo bytes to GitHub and update the evidence manifest and offline preview build once a binary upload path is available.

## Finish — verification and acceptance

- Confirm actual contact numbers, mating view vs solder view and panel rear clearance.
- Confirm measured no-bond between panel/chassis and both probe conductors.
- Confirm probe logic high/low in safe non-motion diagnostics; validate aborted/disconnected behavior before any G38 probing.
- Verify any cooling/extractor branch has appropriately rated protective isolation and a safe-off default.
- Rebuild Cabinet Studio offline HTML, run regressions and check all proposed/recorded separation.
- Do not treat these plans as electrical installation or machine safety approval.
