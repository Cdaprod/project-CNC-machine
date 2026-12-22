# Cabinet Studio routing and layout review

## Baseline and changes

Main supplies the reviewed routing geometry. The PR moved the controller and signal bank, which invalidated some endpoints and caused the old route migration to archive otherwise usable paths. The current model restores unchanged endpoints and retains the router's obstacle and overlap validation. Changed paths remain eligible for automatic routing and visual review.

SIG7/8 and the two optional VFD feedthroughs have no assigned mounting location. They remain accessible in Component inventory. FAN01 remains unplaced and flags a possible duplicate of installed FAN1 pending owner identification. The converter DC1 has a provisional proposed position clear of the adjacent PSU footprint. No mounting dimensions are verified by this change.

Terminal labels are placed against a shared collision map before wire markers. Dense terminals remain available through the expandable terminal group. Select a terminal there to trace it. Zoom and selection provide additional canvas detail.

## Acceptance

The software checks geometry, endpoint identities, migration conflicts and generated HTML. Reviewed route overrides are still validated against current obstacles at render time. Compare desktop and iPhone Safari at matching zoom and viewport sizes, including the lower rail, VFD, door and connector panels. Inspect the wire paths and labels before merging. Physical fit, electrical ratings and wiring require independent verification.

The original owner comparison images and VFD manual are indexed in OWNER-EVIDENCE-MANIFEST.json. The manual's series-level reference is in A2-VFD-CONTROL-REFERENCE.md.
