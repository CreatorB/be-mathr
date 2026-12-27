import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../site/", import.meta.url));

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

async function readJson(path) {
  return JSON.parse(await readFile(path, "utf8"));
}

function pngSize(buffer) {
  assert.ok(buffer.length >= 24, "berkas PNG terlalu pendek");
  assert.deepEqual(buffer.subarray(0, 8), PNG_SIGNATURE, "header berkas bukan PNG");
  assert.equal(buffer.subarray(12, 16).toString("ascii"), "IHDR", "blok IHDR PNG tidak ditemukan");
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20)
  };
}

test("manifest.webmanifest ada dan JSON valid", async () => {
  const path = join(root, "manifest.webmanifest");
  assert.ok(existsSync(path), "site/manifest.webmanifest tidak ditemukan");
  const manifest = await readJson(path);
  assert.equal(typeof manifest, "object");
});

test("manifest punya field wajib PWA", async () => {
  const manifest = await readJson(join(root, "manifest.webmanifest"));
  assert.equal(typeof manifest.name, "string");
  assert.ok(manifest.name.length > 0);
  assert.equal(manifest.short_name, "Be Mathr");
  assert.equal(typeof manifest.description, "string");
  assert.ok(manifest.description.length > 0);
  assert.equal(manifest.lang, "id");
  assert.equal(manifest.dir, "ltr");
  assert.equal(manifest.start_url, "./");
  assert.equal(manifest.scope, "./");
  assert.equal(manifest.display, "standalone");
  assert.equal(typeof manifest.orientation, "string");
  assert.ok(manifest.orientation.length > 0);
  assert.match(manifest.background_color, /^#[0-9a-f]{6}$/i);
  assert.match(manifest.theme_color, /^#[0-9a-f]{6}$/i);
  assert.equal(manifest.prefer_related_applications, false);
  assert.ok(Array.isArray(manifest.categories));
  assert.ok(manifest.categories.length > 0);
});

test("manifest punya ikon 192, 512, dan varian maskable", async () => {
  const manifest = await readJson(join(root, "manifest.webmanifest"));
  assert.ok(Array.isArray(manifest.icons));
  const sizes = manifest.icons.map((icon) => icon.sizes);
  assert.ok(sizes.includes("192x192"), "ikon 192x192 tidak ada");
  assert.ok(sizes.includes("512x512"), "ikon 512x512 tidak ada");
  const maskable = manifest.icons.filter((icon) => icon.purpose === "maskable");
  assert.equal(maskable.length >= 1, true, "ikon maskable tidak ada");
  for (const icon of manifest.icons) {
    assert.equal(icon.type, "image/png");
    assert.match(icon.src, /\.png$/);
  }
});

test("berkas ikon di site/icons benar-benar ada dan PNG sungguhan", async () => {
  const manifest = await readJson(join(root, "manifest.webmanifest"));
  const expected = new Map([
    ["icons/icon-180.png", 180],
    ["icons/icon-192.png", 192],
    ["icons/icon-512.png", 512],
    ["icons/icon-maskable-512.png", 512]
  ]);
  for (const [src, size] of expected) {
    const entry = manifest.icons.find((icon) => icon.src === src);
    assert.ok(entry, "manifest tidak menunjuk ikon " + src);
    assert.equal(entry.sizes, size + "x" + size, "ukuran ikon " + src + " di manifest tidak sesuai");
    const path = join(root, src);
    assert.ok(existsSync(path), "berkas ikon hilang: " + src);
    const buffer = await readFile(path);
    const dimensions = pngSize(buffer);
    assert.equal(dimensions.width, size, "lebar ikon " + src + " tidak sesuai");
    assert.equal(dimensions.height, size, "tinggi ikon " + src + " tidak sesuai");
  }
});

function precacheUrls(source) {
  const match = source.match(/const PRECACHE_URLS = \[([\s\S]*?)\];/);
  assert.ok(match, "sw.js tidak punya daftar PRECACHE_URLS");
  return [...match[1].matchAll(/"([^"]+)"/g)].map((entry) => entry[1]);
}

test("service worker ada dan mendaftarkan aset inti", async () => {
  const path = join(root, "sw.js");
  assert.ok(existsSync(path), "site/sw.js tidak ditemukan");
  const source = await readFile(path, "utf8");
  const core = [
    "./index.html",
    "./css/style.css",
    "./js/app.js",
    "./js/generator.js",
    "./js/share.js",
    "./i18n/id.json",
    "./i18n/en.json",
    "./favicon.svg"
  ];
  for (const asset of core) {
    assert.ok(source.includes(asset), "sw.js tidak mendaftarkan " + asset);
  }
  assert.ok(source.includes("CACHE_VERSION"), "sw.js tidak punya versi cache");
});

test("semua aset yang di-precache benar-benar ada di disk", async () => {
  const source = await readFile(join(root, "sw.js"), "utf8");
  const urls = precacheUrls(source);
  assert.ok(urls.length > 0);
  for (const url of urls) {
    if (url === "./") {
      assert.ok(existsSync(join(root, "index.html")), "berkas index.html hilang");
      continue;
    }
    const relative = url.replace(/^\.\//, "");
    assert.ok(existsSync(join(root, relative)), "aset di precache hilang: " + url);
  }
});

test("aset inti di precache wajib berhasil atau install digagalkan", async () => {
  const source = await readFile(join(root, "sw.js"), "utf8");
  assert.ok(source.includes("CRITICAL_URLS"), "sw.js tidak membedakan aset kritis");
  assert.ok(source.includes("Promise.all("), "aset kritis harus memakai Promise.all");
  assert.ok(source.includes("Promise.allSettled("), "aset opsional boleh memakai allSettled");
});

test("index.html menautkan manifest dan theme-color", async () => {
  const html = await readFile(join(root, "index.html"), "utf8");
  assert.ok(html.includes('rel="manifest"'));
  assert.ok(html.includes('href="manifest.webmanifest"'));
  assert.ok(html.includes('name="theme-color"'));
  assert.ok(html.includes('id="install-button"'));
  assert.ok(html.includes('data-i18n="install.button"'));
});

test("kunci i18n id dan en identik", async () => {
  const id = await readJson(join(root, "i18n", "id.json"));
  const en = await readJson(join(root, "i18n", "en.json"));
  const keys = (node, prefix = "") =>
    Object.keys(node).flatMap((key) => {
      const path = prefix ? prefix + "." + key : key;
      return typeof node[key] === "object" && node[key] !== null ? keys(node[key], path) : [path];
    });
  const idKeys = keys(id).sort();
  const enKeys = keys(en).sort();
  assert.deepEqual(idKeys, enKeys);
  assert.ok(idKeys.includes("install.button"));
  assert.ok(idKeys.includes("install.hint"));
  assert.notEqual(id.install.button, en.install.button);
  assert.notEqual(id.install.hint, en.install.hint);
});

test("tombol install tidak memakai teks bahasa Inggris mentah", async () => {
  const source = await readFile(join(root, "js", "app.js"), "utf8");
  assert.ok(source.includes("beforeinstallprompt"));
  assert.ok(source.includes("install-button"));
  assert.ok(source.includes("install-box"));
  assert.ok(!/"Install app"/.test(source), "teks tombol install harus lewat i18n");
});

test("service worker didaftarkan dari app.js dengan batas protokol", async () => {
  const source = await readFile(join(root, "js", "app.js"), "utf8");
  assert.ok(source.includes("navigator.serviceWorker.register"), "service worker tidak didaftarkan");
  assert.ok(source.includes("../sw.js"), "alamat service worker salah");
  assert.ok(source.includes('location.protocol !== "http:"'), "pendaftaran tidak dibatasi protokol");
});

test("kunci i18n yang dipakai index.html ada di kedua kamus", async () => {
  const html = await readFile(join(root, "index.html"), "utf8");
  const id = await readJson(join(root, "i18n", "id.json"));
  const en = await readJson(join(root, "i18n", "en.json"));
  const lookup = (dictionary, key) =>
    key.split(".").reduce((node, part) => (node ? node[part] : undefined), dictionary);
  const keys = new Set();
  for (const match of html.matchAll(/data-i18n(?:-aria|-title|-placeholder)?="([^"]+)"/g)) {
    keys.add(match[1]);
  }
  assert.ok(keys.size > 0);
  for (const key of keys) {
    assert.equal(typeof lookup(id, key), "string", "kunci " + key + " tidak ada di id.json");
    assert.equal(typeof lookup(en, key), "string", "kunci " + key + " tidak ada di en.json");
  }
});
