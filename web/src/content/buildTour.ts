import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { parse as parseYaml } from "yaml";
import { createMarkdown, renderBlocks } from "./render.ts";
import type { Step, Tour, TourManifest, Track, TrackMeta } from "./types";

function readManifest(contentDir: string): TourManifest {
  const file = path.join(contentDir, "tour.yaml");
  const raw = fs.readFileSync(file, "utf8");
  const manifest = parseYaml(raw) as TourManifest;

  if (manifest.schema !== 1) {
    throw new Error(`${file}: unsupported schema ${String(manifest.schema)} (want 1)`);
  }
  if (!manifest.title || !manifest.tagline) {
    throw new Error(`${file}: title and tagline are required`);
  }
  if (!Array.isArray(manifest.tracks) || manifest.tracks.length === 0) {
    throw new Error(`${file}: at least one track is required`);
  }
  const ids = new Set<string>();
  for (const track of manifest.tracks) {
    if (!track.id || !track.dir || !track.title) {
      throw new Error(`${file}: every track needs id, title and dir`);
    }
    if (ids.has(track.id)) throw new Error(`${file}: duplicate track id ${track.id}`);
    ids.add(track.id);
  }
  return manifest;
}

function dateString(value: unknown): string | undefined {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "string" && value.trim()) return value.trim();
  return undefined;
}

function slugFromFilename(file: string): string {
  return path.basename(file, ".md").replace(/^\d+[-_]/, "");
}

function readStep(file: string, track: TrackMeta, order: number, manifest: TourManifest): Step {
  const raw = fs.readFileSync(file, "utf8");
  const parsed = matter(raw);
  const data = parsed.data as Record<string, unknown>;
  const md = createMarkdown();

  const id = typeof data.id === "string" && data.id ? data.id : slugFromFilename(file);
  const title = typeof data.title === "string" ? data.title : "";
  const summary = typeof data.summary === "string" ? data.summary : "";
  const minutes = typeof data.minutes === "number" ? data.minutes : 0;

  if (!title) throw new Error(`${file}: frontmatter is missing \`title\``);
  if (!summary) throw new Error(`${file}: frontmatter is missing \`summary\``);
  if (!Number.isFinite(minutes) || minutes <= 0) {
    throw new Error(`${file}: frontmatter needs a positive \`minutes\``);
  }

  const verifiedAgainst = {
    ...manifest.versions,
    ...((data["verified-against"] as Record<string, string> | undefined) ?? {}),
  };

  return {
    id,
    title,
    summary,
    minutes,
    track: track.id,
    order,
    lastVerified: dateString(data["last-verified"]),
    verifiedAgainst,
    blocks: renderBlocks(parsed.content, md),
  };
}

/**
 * Read the content directory and compile every step.
 *
 * Called from the Vite plugin at build time (and from tests). The result is
 * plain JSON, which is why the web app does not ship a Markdown parser.
 */
export function buildTour(contentDir: string): Tour {
  const manifest = readManifest(contentDir);
  const tracks: Track[] = [];
  const seen = new Set<string>();

  for (const meta of manifest.tracks) {
    const dir = path.join(contentDir, meta.dir);
    if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) {
      throw new Error(`${dir}: track directory does not exist`);
    }

    const files = fs
      .readdirSync(dir)
      .filter((name) => name.endsWith(".md"))
      .sort();

    if (files.length === 0) throw new Error(`${dir}: track has no steps`);

    const steps = files.map((name, index) => {
      const step = readStep(path.join(dir, name), meta, index, manifest);
      if (seen.has(step.id)) throw new Error(`${path.join(dir, name)}: duplicate step id ${step.id}`);
      seen.add(step.id);
      return step;
    });

    tracks.push({ ...meta, steps });
  }

  return {
    manifest,
    tracks,
    steps: tracks.flatMap((track) => track.steps),
  };
}
