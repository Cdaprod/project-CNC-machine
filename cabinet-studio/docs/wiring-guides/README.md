# Static wiring guides

Generated from the repository project JSON. Open any SVG directly in a browser or vector viewer; zoom without changing Cabinet Studio. Each includes a physical overview, complete included connection schedule and terminal locator. Proposed guides include planned records; recorded guides omit planned records and are NOT complete verified as-built wiring. Colors represent electrical function, not insulation. Overview labels are selectively placed to avoid clutter; every included connection is listed in the schedule. Drawn routing is provisional. No AC connections are inferred.

| Surface | Proposed layout | As recorded |
|---|---|---|
| Cabinet backplate | [SVG](backplate-planned.svg) | [SVG](backplate-recorded.svg) |
| Door · inside | [SVG](door-planned.svg) | [SVG](door-recorded.svg) |
| Connector plate · inside | [SVG](panel-a-planned.svg) | [SVG](panel-a-recorded.svg) |
| Spindle / auxiliary panel | [SVG](panel-b-planned.svg) | [SVG](panel-b-recorded.svg) |
| Machine field devices | [SVG](machine-planned.svg) | [SVG](machine-recorded.svg) |

Regenerate after editing or importing a project:

`node cabinet-studio/scripts/generate-guides.cjs`

Optional arguments: input JSON path, output directory. `python3 cabinet-studio/scripts/build.py` rebuilds the standalone HTML with the same renderer. Browser: Exports → Readable wiring guide SVG, or All guide sheets ZIP (includes current project JSON). Export project JSON offers Open, Download, Share and Copy source. Browsers cannot directly write to the repository; save/import exported files manually. Do not substitute old localStorage for a current JSON export. Reconcile exported changes before overwriting the repository project. These guides are not an authorization to energize equipment.

V0.2.5: Shared obstacle-aware routing and mirrored S0 operator; orange rings and ROUTE UNRESOLVED flag blocked connections. See [door alignment notes](../DOOR-ROUTING.md).

V0.2.6: physical wire/bridge overview uses dedicated fuse lanes and shared obstacle routing; internal graph links remain in schedules.

[Control / AC functional reference](control-ac-reference.svg) (not physical wire guide).

V0.2.8: AC candidate links shown in proposed guides only; blocked for installation. See [AC branch plan](../AC-BRANCH-PLAN.md).

V0.2.9: speculative AC overlay withdrawn; as-built observations and visible untraced breaker ends included.
