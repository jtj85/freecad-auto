<img src="icon.svg" width="96" alt="">

# freecad-auto

A plugin for [Open Maker](https://github.com/afterlight-engineering/open-maker) and other MCP clients. It opens FreeCAD by itself when your AI needs it, then connects through [freecad-mcp](https://github.com/neka-nat/freecad-mcp).

## What you need

- [FreeCAD](https://www.freecad.org), with the addon `FreeCADMCP` of freecad-mcp 0.1.35 in its `Mod` folder
- **Auto-Start Server** ticked in FreeCAD's workbench **MCP Addon**
- [Node.js](https://nodejs.org) 18 or newer, and [uv](https://docs.astral.sh/uv/)

## How it works

`freecad-auto.mjs` is a small MCP server with no dependencies. With the first tool call, and not before, it looks whether FreeCAD's RPC server answers on `127.0.0.1:9875`. If not, it opens FreeCAD and waits up to two minutes. From its start it runs `uvx freecad-mcp==0.1.35` and hands every message on unchanged. Only tool calls wait until FreeCAD answers.

FreeCAD stays open when the AI is done.

## Settings

| Variable | What it does | Default |
| --- | --- | --- |
| `FREECAD_EXE` | The FreeCAD program to open | Found by itself |
| `FREECAD_RPC_PORT` | The port of the addon's RPC server | `9875` |
| `FREECAD_AUTO_WAIT_MS` | How long to wait for FreeCAD | `120000` |
| `FREECAD_AUTO_PICTURES` | `1` adds a picture to every answer. Off, to save tokens | Off |

## Safety

Once allowed, freecad-mcp can run any Python in FreeCAD, so it can read, change and delete your files. The RPC server listens only on this computer.

## Licence

[MIT](LICENSE)
