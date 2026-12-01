#!/usr/bin/env node
/**
 * Deterministic Galgame PV Renderer (Headless Chromium + FFmpeg)
 *
 * Modes:
 *   --mode keyframes   Render representative keyframes per shot and stitch work/qa-contact-sheet.png
 *   --mode video       Stream all frames at exact fps into FFmpeg to produce H.264 MP4 (+ optional audio)
 */

import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync } from "node:fs";
import { mkdir, rm, stat } from "node:fs/promises";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import process from "node:process";
import { fileURLToPath, pathToFileURL } from "node:url";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
};

function parseArgs(argv) {
  const opts = {
    projectDir: null,
    mode: "keyframes",
    fps: null,
    audio: null,
    out: null,
    crf: 17,
  };
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === "--mode") opts.mode = argv[++i];
    else if (k === "--fps") opts.fps = Number(argv[++i]);
    else if (k === "--audio") opts.audio = argv[++i];
    else if (k === "--out") opts.out = argv[++i];
    else if (k === "--crf") opts.crf = Number(argv[++i]);
    else if (k.startsWith("--")) throw new Error(`Unknown option: ${k}`);
    else positional.push(k);
  }
  opts.projectDir = path.resolve(positional[0] || ".");
  return opts;
}

async function loadPuppeteer(projectDir) {
  const scriptDir = path.dirname(fileURLToPath(import.meta.url));
  const skillRoot = path.resolve(scriptDir, "..");
  const workspaceRoot = path.resolve(skillRoot, "..");

  try {
    const mod = await import("puppeteer");
    return mod.default || mod;
  } catch {
    // Fallback: search common workspace/project node_modules via createRequire + explicit entrypoints
  }

  const searchBases = [
    projectDir,
    skillRoot,
    workspaceRoot,
    path.join(workspaceRoot, "afternoon_program"),
  ];

  const req = createRequire(import.meta.url);
  if (process.env.PUPPETEER_MODULE_PATH && existsSync(process.env.PUPPETEER_MODULE_PATH)) {
    const mod = await import(pathToFileURL(process.env.PUPPETEER_MODULE_PATH).href);
    return mod.default || mod;
  }

  for (const base of searchBases) {
    try {
      const resolved = req.resolve("puppeteer", { paths: [base] });
      const mod = await import(pathToFileURL(resolved).href);
      return mod.default || mod;
    } catch {
      // try next base
    }
  }

  throw new Error(
    "Puppeteer not found. Install puppeteer in the project (`npm i puppeteer`) or set PUPPETEER_MODULE_PATH."
  );
}

function startStaticServer(rootDir) {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      try {
        const cleanUrl = decodeURIComponent((req.url || "/").split("?")[0]);
        const target = path.join(rootDir, cleanUrl === "/" ? "index.html" : cleanUrl);
        if (!target.startsWith(rootDir)) {
          res.writeHead(403);
          res.end("Forbidden");
          return;
        }
        const info = await stat(target);
        if (!info.isFile()) {
          res.writeHead(404);
          res.end("Not found");
          return;
        }
        const ext = path.extname(target).toLowerCase();
        res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
        createReadStream(target).pipe(res);
      } catch {
        res.writeHead(404);
        res.end("Not found");
      }
    });
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function stitchContactSheet(kfDir, outSheet) {
  const pyCode = `
import json, math, sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

kf_dir = Path(sys.argv[1])
out_path = Path(sys.argv[2])
entries = json.loads((kf_dir / "index.json").read_text(encoding="utf-8"))
cols = 3
tw, th, lh, pad = 560, 315, 38, 16
rows = max(1, math.ceil(len(entries) / cols))
canvas = Image.new("RGB", (cols * tw + (cols + 1) * pad, rows * (th + lh) + (rows + 1) * pad), (14, 16, 22))
draw = ImageDraw.Draw(canvas)
try:
    font = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 17)
except Exception:
    font = ImageFont.load_default()
for idx, e in enumerate(entries):
    r, c = divmod(idx, cols)
    x0 = pad + c * (tw + pad)
    y0 = pad + r * (th + lh + pad)
    with Image.open(kf_dir / e["file"]) as im:
        im = im.convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        canvas.paste(im, (x0, y0))
    draw.rectangle([x0, y0, x0 + tw, y0 + th], outline=(85, 95, 115), width=1)
    draw.text((x0 + 6, y0 + th + 9), e["label"][:62], fill=(242, 245, 252), font=font)
canvas.save(out_path)
print("Saved QA contact sheet:", out_path)
`;
  const res = spawnSync("python", ["-c", pyCode, kfDir, outSheet], { stdio: "inherit" });
  if (res.status !== 0) {
    console.warn("Warning: Could not stitch QA contact sheet via Python PIL.");
  }
}

function detectBrowserExecutable() {
  if (process.env.PUPPETEER_EXECUTABLE_PATH && existsSync(process.env.PUPPETEER_EXECUTABLE_PATH)) {
    return process.env.PUPPETEER_EXECUTABLE_PATH;
  }
  const candidates =
    process.platform === "win32"
      ? [
          "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
          "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
          path.join(process.env.LOCALAPPDATA || "", "Google\\Chrome\\Application\\chrome.exe"),
          "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
          "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
        ]
      : process.platform === "darwin"
        ? [
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
            "/Applications/Chromium.app/Contents/MacOS/Chromium",
          ]
        : [
            "/usr/bin/google-chrome",
            "/usr/bin/chromium",
            "/usr/bin/chromium-browser",
            "/usr/bin/microsoft-edge",
          ];
  for (const c of candidates) {
    if (c && existsSync(c)) return c;
  }
  return undefined;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const puppeteer = await loadPuppeteer(opts.projectDir);
  const { server, port } = await startStaticServer(opts.projectDir);

  const launchOpts = {
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  };
  const exe = detectBrowserExecutable();
  if (exe) launchOpts.executablePath = exe;

  const browser = await puppeteer.launch(launchOpts);

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:${port}/index.html?render=1`, { waitUntil: "networkidle0" });
    await page.evaluate(async () => {
      await window.PV_READY;
      await document.fonts.ready;
    });

    const meta = await page.evaluate(() => window.PVPlayer.getMeta());
    const width = meta.width || 1920;
    const height = meta.height || 1080;
    const fps = opts.fps || meta.fps || 30;
    if (width !== 1920 || height !== 1080) {
      await page.setViewport({ width, height, deviceScaleFactor: 1 });
    }

    const totalMs = await page.evaluate(() => window.PVPlayer.totalDuration());
    const shots = await page.evaluate(() => window.PVPlayer.getShots());

    if (opts.mode === "keyframes") {
      const kfDir = path.join(opts.projectDir, "work", "keyframes");
      await rm(kfDir, { recursive: true, force: true });
      await mkdir(kfDir, { recursive: true });

      const entries = [];
      let count = 0;
      for (const s of shots) {
        const dur = s.endMs - s.startMs;
        // Sample representative mid-frame (and 2nd frame for long/montage shots)
        const samplePoints =
          s.layout === "montage-flash" || s.layout === "ed-credits" || dur >= 5000
            ? [Math.round(s.startMs + dur * 0.35), Math.round(s.startMs + dur * 0.72)]
            : [Math.round(s.startMs + Math.min(dur * 0.55, Math.max(dur * 0.45, 700)))];

        for (const t of samplePoints) {
          count += 1;
          await page.evaluate(async (ms) => {
            window.PVPlayer.seek(ms);
            await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          }, t);
          const file = `kf-${String(count).padStart(3, "0")}-${s.id}.png`;
          await page.screenshot({ path: path.join(kfDir, file), type: "png" });
          entries.push({ file, label: `${s.id} [${s.layout}] @ ${(t / 1000).toFixed(2)}s` });
        }
      }

      const { writeFile } = await import("node:fs/promises");
      await writeFile(path.join(kfDir, "index.json"), JSON.stringify(entries, null, 2), "utf-8");
      const outSheet = opts.out
        ? path.resolve(opts.out)
        : path.join(opts.projectDir, "work", "qa-contact-sheet.png");
      stitchContactSheet(kfDir, outSheet);
      console.log(`Captured ${entries.length} QA keyframes in ${kfDir}`);
    } else if (opts.mode === "video") {
      const outPath = opts.out
        ? path.resolve(opts.out)
        : path.join(opts.projectDir, "output", "pv.mp4");
      await mkdir(path.dirname(outPath), { recursive: true });

      const totalFrames = Math.max(1, Math.ceil((totalMs / 1000) * fps));
      const audioPath = opts.audio
        ? path.resolve(opts.audio)
        : meta.audio?.src
          ? path.resolve(opts.projectDir, meta.audio.src)
          : null;

      const ffArgs = [
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-framerate",
        String(fps),
        "-i",
        "-",
      ];
      if (audioPath && existsSync(audioPath)) {
        ffArgs.push("-i", audioPath);
      }
      ffArgs.push(
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        String(opts.crf),
        "-preset",
        "medium",
        "-movflags",
        "+faststart"
      );
      if (audioPath && existsSync(audioPath)) {
        const fadeOutSec = (meta.audio?.fadeOutMs ?? 1200) / 1000;
        const totalSec = totalMs / 1000;
        const fadeStart = Math.max(0, totalSec - fadeOutSec).toFixed(3);
        ffArgs.push(
          "-c:a",
          "aac",
          "-b:a",
          "192k",
          "-af",
          `afade=t=out:st=${fadeStart}:d=${fadeOutSec.toFixed(3)}`,
          "-shortest"
        );
      }
      ffArgs.push(outPath);

      console.log(`Rendering ${totalFrames} frames (${width}x${height} @ ${fps}fps) -> ${outPath}`);
      const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "inherit", "pipe"] });
      let ffErr = "";
      ff.stderr.on("data", (d) => {
        ffErr += d.toString();
      });

      for (let f = 0; f < totalFrames; f++) {
        const ms = (f / fps) * 1000;
        await page.evaluate(async (t) => {
          window.PVPlayer.seek(t);
          await new Promise((r) => requestAnimationFrame(() => r()));
        }, ms);
        const buf = await page.screenshot({ type: "png" });
        if (!ff.stdin.write(buf)) {
          await new Promise((resolve) => ff.stdin.once("drain", resolve));
        }
        if (f % fps === 0 || f === totalFrames - 1) {
          process.stdout.write(`Frame ${f + 1}/${totalFrames}\r`);
        }
      }
      ff.stdin.end();
      process.stdout.write("\n");

      const exitCode = await new Promise((resolve) => ff.on("close", resolve));
      if (exitCode !== 0) {
        throw new Error(`FFmpeg failed (code ${exitCode}):\n${ffErr}`);
      }

      console.log(`Render complete -> ${outPath}`);
      spawnSync(
        "ffprobe",
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration,size:stream=codec_name,width,height,r_frame_rate",
          "-of",
          "default=noprint_wrappers=1",
          outPath,
        ],
        { stdio: "inherit" }
      );
    } else {
      throw new Error(`Unknown --mode: ${opts.mode}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
