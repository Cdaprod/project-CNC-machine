# DIN-rail terminal blocks: physical marker evidence

**Date:** 2026-12-26  
**Source:** owner-supplied photographs and field observations  
**Scope:** Cabinet Studio marker/CAD documentation only. No electrical commissioning or certified fit.

## Two photographed terminal-block families

The gray SIPUN double-level terminal shows four conductor-entry positions and two distinguishable internal metal paths in the disassembled photo. These are visual observations, not meter-tested continuity claims.

The black fuse-disconnect terminal is identified in the current cabinet discussion as a **Phoenix Contact PT 4-HESI family** component. Confirm its exact SKU and manufacturer stamp before asserting exact compatible marker accessories or releasing production CAD.

## Owner-verified correction: three black-terminal marker interfaces

**The PT 4-HESI-family fuse terminal has three owner-identified snap-retention sites**, not just the two lower/basal sites depicted in the earlier conceptual illustration. The additional **upper marker receiver is inserted from above, toward the DIN rail**. The owner's annotated screenshot identifies the omitted upper position. Record this independently with its own local transform, snap geometry, print orientation, and front-of-cabinet text orientation. Do not assume the top receiver uses the same snap-fit dimensions as the base receivers.

## Original photographic references

### IMG_1938.jpeg: Both terminal families on a DIN rail

![Both terminal families on a DIN rail](../evidence/originals/IMG_1938.jpeg)

Original owner file: `IMG_1938.jpeg`.

### IMG_1941.jpeg: SIPUN gray terminal entry details

![SIPUN gray terminal entry details](../evidence/originals/IMG_1941.jpeg)

Original owner file: `IMG_1941.jpeg`.

### IMG_1943.jpeg: SIPUN molded identification

![SIPUN molded identification](../evidence/originals/IMG_1943.jpeg)

Original owner file: `IMG_1943.jpeg`.

### IMG_1942.jpeg: SIPUN exposed internal pathways

![SIPUN exposed internal pathways](../evidence/originals/IMG_1942.jpeg)

Original owner file: `IMG_1942.jpeg`.

### IMG_1940.jpeg: Black fuse-disconnect terminal side profile

![Black fuse-disconnect terminal side profile](../evidence/originals/IMG_1940.jpeg)

Original owner file: `IMG_1940.jpeg`.

### IMG_1939.jpeg: Black terminal spring entry close-up

![Black terminal spring entry close-up](../evidence/originals/IMG_1939.jpeg)

Original owner file: `IMG_1939.jpeg`.

### IMG_1944.jpeg: Black terminal rear markings

![Black terminal rear markings](../evidence/originals/IMG_1944.jpeg)

Original owner file: `IMG_1944.jpeg`.

### IMG_1937.jpeg: Black terminal hinged housing

![Black terminal hinged housing](../evidence/originals/IMG_1937.jpeg)

Original owner file: `IMG_1937.jpeg`.

### IMG_1945.jpeg: Black terminal exposed internal pathways

![Black terminal exposed internal pathways](../evidence/originals/IMG_1945.jpeg)

Original owner file: `IMG_1945.jpeg`.

### IMG_1949.jpeg: Owner annotation of third top-down marker interface

![Owner annotation of third top-down marker interface](../evidence/originals/IMG_1949.jpeg)

Original owner file: `IMG_1949.jpeg`.


## Proposed integration (not yet implemented)

1. Keep marker **attachment geometry** on the terminal component type, including its receiver coordinates, insertion vector, local normal, validated dimensions, CAD source and confidence/provenance.
2. Keep **text and electrical identity** on the installed terminal instance / addressable connection point. Do not replace the existing terminal, net, wire or component IDs.
3. Resolve a separate marker placement and reading direction for every physical retention site, including the third top-down interface on the black unit.
4. Generate engraved or recessed lettering, symbols, individually addressable exports, and a snap-apart print layout from the authoritative Cabinet Studio JSON only after measured geometry has been supplied.
5. Follow `cabinet-studio/docs/INTEGRATION.md`: the reusable mechanical accessory generator belongs to `Cdaprod/din-rail-component-library`. Cabinet Studio remains the source for wiring/terminal identities and physical placement.
6. Require verified dimensional and print-fit tests for each terminal family before declaring a snap model production-ready.

**Important:** Drawings with arbitrary sample text such as 24V/F01 are illustrative and must not be interpreted as final assigned functions or a revised electrical netlist.

## Evidence provenance

Photographs `IMG_1937.jpeg` through `IMG_1945.jpeg`, plus annotated `IMG_1949.jpeg` supplied by the owner on 2026-12-26. Original files should be retained unchanged under `cabinet-studio/evidence/originals/` with an SHA-256 manifest. If the linked originals have not yet been uploaded, the image embeds remain unresolved; do not describe them as published evidence.
