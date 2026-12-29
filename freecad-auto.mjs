#!/usr/bin/env node
// freecad-auto: an MCP server that stands in front of freecad-mcp.
// It opens FreeCAD when it is closed, waits for the addon's RPC server, and hands every message on unchanged.
// Tool calls wait until FreeCAD answers; everything else (initialize, tools/list) passes at once.

import { spawn } from "node:child_process";
import { existsSync, readdirSync, statSync } from "node:fs";
import { connect } from "node:net";
import { homedir } from "node:os";
import { delimiter, join } from "node:path";

const PORT = Number(process.env.FREECAD_RPC_PORT || 9875);
const WAIT_MS = Number(process.env.FREECAD_AUTO_WAIT_MS || 120000);
// Pictures cost an AI many tokens. They are off unless FREECAD_AUTO_PICTURES=1; get_view works either way.
const BRIDGE = ["--exclude-newer", "2026-12-27T00:00:00Z", "freecad-mcp==0.1.35", ...(process.env.FREECAD_AUTO_PICTURES === "1" ? [] : ["--only-text-feedback"])];
const WINDOWS = process.platform === "win32";
const say = (words) => process.stderr.write(`freecad-auto: ${words}\n`);

/** Folders that match `parent/prefix*`, the newest first. */
function folders(parent, prefix) {
  try {
    return readdirSync(parent)
      .filter((name) => name.toLowerCase().startsWith(prefix.toLowerCase()))
      .map((name) => join(parent, name))
      .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs);
  } catch {
    return [];
  }
}

function onPath(name) {
  for (const folder of (process.env.PATH || "").split(delimiter)) {
    if (folder && existsSync(join(folder, name))) return join(folder, name);
  }
  return null;
}

function findFreecad() {
  if (process.env.FREECAD_EXE) return existsSync(process.env.FREECAD_EXE) ? process.env.FREECAD_EXE : null;
  if (!WINDOWS) return onPath("freecad") || onPath("FreeCAD");
  const local = process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local");
  const places = [
    ...folders(join(local, "Programs"), "FreeCAD"),
    ...folders(process.env.ProgramFiles || "C:\\Program Files", "FreeCAD"),
  ];
  for (const place of places) {
    const exe = join(place, "bin", "freecad.exe");
    if (existsSync(exe)) return exe;
  }
  return onPath("freecad.exe");
}

function findUvx() {
  const name = WINDOWS ? "uvx.exe" : "uvx";
  const found = onPath(name);
  if (found) return found;
  const local = process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local");
  const places = [join(homedir(), ".local", "bin"), ...folders(join(local, "Microsoft", "WinGet", "Packages"), "astral-sh.uv_")];
  for (const place of places) if (existsSync(join(place, name))) return join(place, name);
  return null;
}

/** Whether FreeCAD's RPC server takes a connection on this computer. */
function listening() {
  return new Promise((done) => {
    const socket = connect({ host: "127.0.0.1", port: PORT });
    const end = (yes) => { socket.destroy(); done(yes); };
    socket.setTimeout(1500, () => end(false));
    socket.once("connect", () => end(true));
    socket.once("error", () => end(false));
  });
}

/** Opens FreeCAD if its server does not answer, and waits for it. Never throws: says what went wrong. */
async function ready() {
  if (await listening()) return true;
  const exe = findFreecad();
  if (!exe) {
    say("FreeCAD was not found on this computer. Set FREECAD_EXE to its program.");
    return false;
  }
  say(`FreeCAD is closed. Opening ${exe}`);
  const child = spawn(exe, [], { detached: true, stdio: "ignore" }); // it stays open when this program ends
  child.on("error", (error) => say(`FreeCAD could not be started: ${error.message}`));
  child.unref();
  const until = Date.now() + WAIT_MS;
  while (Date.now() < until) {
    await new Promise((later) => setTimeout(later, 1500));
    if (await listening()) {
      say("FreeCAD answers.");
      return true;
    }
  }
  say(`FreeCAD is open, but its RPC server did not start within ${WAIT_MS / 1000} s. In FreeCAD choose the workbench "MCP Addon" and tick "Auto-Start Server".`);
  return false;
}

const uvx = findUvx();
if (!uvx) {
  say("uvx was not found. Install uv from docs.astral.sh/uv.");
  process.exit(1);
}

// The program is opened with the first tool call, and not before: an AI client starts every server it knows, also when it never uses it.
let whenReady = null;
const opened = () => (whenReady ??= ready());
const bridge = spawn(uvx, BRIDGE, { stdio: ["pipe", "inherit", "inherit"] });
bridge.on("error", (error) => { say(`freecad-mcp could not be started: ${error.message}`); process.exit(1); });
bridge.on("exit", (code) => process.exit(code ?? 0));
bridge.stdin.on("error", () => {});

// Messages come one in a line. They are handed on in the order in which they came.
let rest = "";
let line = Promise.resolve();
process.stdin.on("data", (piece) => {
  rest += piece;
  let end;
  while ((end = rest.indexOf("\n")) >= 0) {
    const message = rest.slice(0, end + 1);
    rest = rest.slice(end + 1);
    const waits = message.includes('"tools/call"');
    line = line.then(async () => {
      if (waits) await opened();
      bridge.stdin.write(message);
    });
  }
});
process.stdin.on("end", () => line.then(() => bridge.stdin.end()));
for (const signal of ["SIGINT", "SIGTERM"]) process.on(signal, () => bridge.kill());
