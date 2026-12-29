---
name: freecad-auto
description: FreeCAD, opened by itself. Use it when the person asks for FreeCAD, or wants a FreeCAD file, a technical drawing or a strength analysis. The first tool call may take up to two minutes while FreeCAD starts.
---

# FreeCAD, opened by itself

These are the tools of freecad-mcp 0.1.35. FreeCAD opens by itself with your first tool call: wait up to two minutes before you call that a failure. It stays open afterwards, and the person closes it.

## Order of work

1. `list_documents`, then `get_objects` on the one you use. If there is none, `create_document` with a clear name. Use the exact names that come back.
2. Plan first: millimetres and degrees, the base on Z = 0, symmetric parts centred on the origin.
3. Build with `create_object`: primitives (`Part::Box`, `Part::Cylinder`, `Part::Cone`, `Part::Sphere`, `Part::Tube`) and booleans (`Part::Cut`, `Part::Fuse`, `Part::Common`). Give sizes and `Placement` in the same call. A boolean names its two solids: `{"Base": "Plate", "Tool": "Hole"}`. A box grows from its corner, a cylinder along +Z from its base.
4. Change with `edit_object`. Don't delete and redraw.
5. `execute_code` only for what these can't do: sketches, pads, pockets, saving, exporting. Keep the script short and print what you need. It has FreeCAD's full rights, so touch no file that the person did not name.
6. Check with `get_object` after a change.
7. Save with `doc.saveAs(path)`, and export STEP and STL into the person's Downloads folder under a new name. Tell them the full path. Then show it in Open Maker: if you have a tool `bring_part`, give it the STEP file's full path, then call `draw` with a program whose `build(p)` returns `brought("the name it gave")`, or a dict of several such parts. Without that tool, skip that. Never write over a file of theirs without asking.

## Few tokens

- Pictures are switched off, so answers are text. Call `get_view` once, when the part is done, or when a number looks wrong.
- Set several properties in one `edit_object`, and make several objects in one short `execute_code`.
- Don't list again what you just made.

## When it fails

- Read `mutation_outcome` before you try again. With `still_running` and a `task_id`, ask `get_task_status`: trying again blindly doubles the geometry.
- `SCRIPT_BUSY`: wait, and try once more.
- No answer after two minutes: `get_rpc_status`. If the GUI doesn't answer, tell the person to tick **Auto-Start Server** in FreeCAD's workbench **MCP Addon**, and stop.
- A force needs its unit: `"1000 N"`.

FreeCAD does not see the design that is open in Open Maker. Save that as STEP first, and open the file.
