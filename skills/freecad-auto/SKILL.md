---
name: freecad-auto
description: FreeCAD, opened by itself. Use it when the person asks for FreeCAD, or wants a FreeCAD file, a technical drawing or a strength analysis. The first tool call may take up to two minutes while FreeCAD starts.
---

# FreeCAD, opened by itself

These are the tools of [freecad-mcp](https://github.com/neka-nat/freecad-mcp). This plugin only adds one thing: when FreeCAD is closed, it opens it and waits until it answers.

- The first tool call can take up to two minutes, because FreeCAD has to start. Do not call it a failure before that.
- Call `get_rpc_status` first. If it says that the GUI does not answer, tell the person to tick **Auto-Start Server** in FreeCAD's workbench **MCP Addon**, and stop.
- Lengths are millimetres. Inspect before you edit, and read an object back after you changed it.
- FreeCAD does not see the design that is open in Open Maker. Save it as STEP first, and open that file.
- FreeCAD stays open afterwards. The person closes it.
