import fs from "node:fs";
import path from "node:path";
import { rawDir } from "./config.mjs";

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

export function readJson(file, fallback = undefined) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch (error) {
    if (fallback !== undefined && error.code === "ENOENT") return fallback;
    throw error;
  }
}

export function writeJson(file, value) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

export function cachePath(name) {
  return path.join(rawDir, `${name}.json`);
}

export function readCache(name) {
  const file = cachePath(name);
  if (!fs.existsSync(file)) return undefined;
  return readJson(file);
}

export function writeCache(name, value) {
  writeJson(cachePath(name), value);
}

export function copyFixtureToCache(name, fixtureFile) {
  const value = readJson(fixtureFile);
  writeCache(name, value);
  return value;
}
