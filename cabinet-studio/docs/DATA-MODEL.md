# Project model v1

- `schemaVersion: 1`, `units: "mm"`, `name`, `notes`.
- `cabinet`: width, height, depth in mm, verified boolean. Origin top-left inside mounting area; all positions are illustrative until measured.
- `components`: stable ID, name, kind, domain, status, x/y/w/h, optional depth, dimensionsVerified, placementVerified, evidence ID, notes, pins. `plannedPosition` (x/y) overrides only position in Proposed layout; other attributes are shared. Planned-only components hidden in As recorded. `label` displays name, `divider` is a mechanical footprint. Pin coordinates are local mm offsets. Do not assume a pin ID or position is manufacturer-verified. Use `verified: true` only after identification/measurement.
- `connections`: stable ID, two endpoints `{component,pin}`, kind `wire`, `bridge`, or `internal`, domain, status, color, gauge, label, notes, route array of absolute mm `[x,y]` waypoints. No implicit internal edges. Fuses have optional proposed internal links conditioned on intact fuse; graph traversal ignores dynamic states. Unknown electrical relationships remain absent. A connected component graph is NOT a circuit solver.
- `evidence`: ID, local relative JPEG path, description. Four starter images embedded into index.html on build. New evidence is currently added through repository files and JSON rather than browser upload. Exported JSON does not contain binary photographs.
- `decisions`: human-readable ID, text, status; preserved in export, shown in modal. Edit in JSON or Codex for structured updates. Notes editable in app.

Status semantics: planned = proposed, installed = hardware present, wired = physical connection reported/recorded, verified = inspected/tested by user or qualified person, unknown = unresolved, removed = historical exclusion. `reported` is permitted in decision records only. Use separate verification flags for physical geometry and terminals. Status is user-declared, not automatic certification. All seed wire edges are planned; no installed connection is asserted. The `as recorded` view only hides planned component instances; its coordinates remain estimates unless verified.

The app validates structure and endpoint references on JSON import. It performs a few graph and geometry checks, not a comprehensive schema validation or safety analysis. `schema.json` is intended for additional tooling.


## Selective diagram routing

Optional `diagramRouting` contains a `surface`, `view`, a map of wire IDs to full orthogonal model-mm polylines (`routes`), and their original terminal identities (`endpoints`). The CNC-6040 profile targets only the 23 reviewed proposed-backplate wires. The shared router computes its original batch first, then validates and applies only eligible overrides. Manual `route` and `surfaceRoutes` take precedence. Changed endpoint coordinates, endpoint identities, or obstructed corridors fall back to the original router. Existing projects lacking the profile receive the seed profile on migration. This profile is diagram-only, not cable installation guidance or an electrical clearance specification.

Crossings of independent visible conductors use a small visual gap on a selected route, not a graph edge or junction. Transition ports are still diagram destinations, not electrically connected conductors. Nearby labels reserve model-space collision boxes; offset labels may have thin leaders. The expanded preview reserves terminal text before wire markers, and both preview and SVG use the shared route and marker-placement functions. Very dense preview labels that cannot be placed remain discoverable via the existing wire/terminal tooltips and schedules.
