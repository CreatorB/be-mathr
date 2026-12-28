import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../site/", import.meta.url));

function count(source, pattern) {
  return (source.match(pattern) || []).length;
}

async function readSite(relative) {
  return readFile(join(root, relative), "utf8");
}

test("hanya ada satu tombol tema di index.html", async () => {
  const html = await readSite("index.html");
  assert.equal(count(html, /id="theme-toggle-button"/g), 1, "tombol tema harus tepat satu");
  assert.equal(count(html, /class="theme-toggle"/g), 1, "kelas theme-toggle harus dipakai satu tombol");
  assert.equal(count(html, /data-theme-choice/g), 0, "pemilih tema lama masih ada");
  assert.equal(count(html, /<button[^>]*theme/gi), 1, "tombol tema lain masih ada");
});

test("tombol tema tunggal punya data-mode, aria-label, dan title", async () => {
  const html = await readSite("index.html");
  const button = html.match(/<button[^>]*id="theme-toggle-button"[^>]*>/);
  assert.ok(button, "tombol #theme-toggle-button tidak ditemukan");
  assert.match(button[0], /data-mode="system"/);
  assert.match(button[0], /aria-label="[^"]+"/);
  assert.match(button[0], /title="[^"]+"/);
  assert.ok(!button[0].includes("aria-pressed"), "tombol tunggal tidak memakai aria-pressed");
});

test("tombol tema memuat ikon sun, moon, dan system", async () => {
  const html = await readSite("index.html");
  assert.equal(count(html, /class="icon-sun"/g), 1);
  assert.equal(count(html, /class="icon-moon"/g), 1);
  assert.equal(count(html, /class="icon-system"/g), 1);
});

test("urutan putar mode tema system lalu light lalu dark", async () => {
  const source = await readSite("js/app.js");
  const modes = source.match(/const themeModes = \[([^\]]*)\];/);
  assert.ok(modes, "daftar mode tema tidak ditemukan di app.js");
  const list = modes[1]
    .split(",")
    .map((item) => item.trim().replace(/^"|"$/g, ""));
  assert.deepEqual(list, ["system", "light", "dark"]);
  assert.match(source, /themeModes\[\(themeModes\.indexOf\(state\.theme\) \+ 1\) % themeModes\.length\]/);
  assert.match(source, /elements\.themeButton\.addEventListener\("click"/);
  assert.match(source, /applyTheme\(next\)/);
});

test("tema tersimpan dibaca sebelum listener skema warna dipasang", async () => {
  const source = await readSite("js/app.js");
  const boot = source.match(/async function boot\(\) \{([\s\S]*?)\n\}/);
  assert.ok(boot, "fungsi boot tidak ditemukan di app.js");
  const body = boot[1];
  const seed = body.indexOf("state.theme = readStoredTheme();");
  const bind = body.indexOf("bind();");
  const apply = body.indexOf("applyTheme(state.theme);");
  assert.ok(seed !== -1, "state.theme belum diisi dari penyimpanan");
  assert.ok(bind !== -1 && apply !== -1, "applyTheme tidak dipanggil di boot");
  assert.ok(seed < bind, "tema harus dibaca sebelum bind() memasang listener");
  assert.ok(seed < apply, "tema harus diterapkan sebelum boot selesai");
  assert.ok(!/await loadLanguage\(state\.lang\);[\s\S]*applyTheme/.test(body), "tema tidak boleh bergantung pada gagalnya unduhan i18n");
});

test("kode lama pemilih tema sudah dibuang", async () => {
  const html = await readSite("index.html");
  const source = await readSite("js/app.js");
  const css = await readSite("css/style.css");
  assert.ok(!source.includes("data-theme-choice"), "app.js masih memakai data-theme-choice");
  assert.ok(!source.includes("themeChoice"), "app.js masih memakai themeChoice");
  assert.ok(!css.includes("[data-theme-choice]"), "style.css masih memakai data-theme-choice");
  assert.ok(!css.includes('.theme-toggle button[aria-pressed="true"]'), "CSS lama aria-pressed tema masih ada");
  assert.ok(!html.includes('data-i18n-aria="theme.label"'), "kunci i18n theme.label masih dipakai");
});

test("CSS tombol tema 44x44 dan ikon mengikuti data-mode", async () => {
  const css = await readSite("css/style.css");
  const button = css.match(/\.theme-toggle \{([^}]*)\}/);
  assert.ok(button, "aturan .theme-toggle tidak ditemukan");
  assert.match(button[1], /width: 44px;/);
  assert.match(button[1], /height: 44px;/);
  assert.match(css, /\.theme-toggle\[data-mode="dark"\] \.icon-moon \{/);
  assert.match(css, /\.theme-toggle\[data-mode="system"\] \.icon-system \{/);
  assert.match(css, /\.theme-toggle\[data-mode="system"\] \.icon-sun \{/);
});

test("kunci i18n tema tersedia di dua bahasa", async () => {
  const id = JSON.parse(await readSite("i18n/id.json"));
  const en = JSON.parse(await readSite("i18n/en.json"));
  assert.equal(typeof id.theme.button, "string");
  assert.equal(typeof en.theme.button, "string");
  assert.match(id.theme.button, /\{mode\}/);
  assert.match(en.theme.button, /\{mode\}/);
  assert.equal(id.theme.light, "Terang");
  assert.equal(id.theme.dark, "Gelap");
  assert.equal(id.theme.system, "Sistem");
  assert.equal(en.theme.light, "Light");
  assert.equal(en.theme.dark, "Dark");
  assert.equal(en.theme.system, "System");
  assert.equal(id.theme.label, undefined, "kunci theme.label sudah tidak dipakai");
  assert.equal(en.theme.label, undefined, "kunci theme.label sudah tidak dipakai");
});

test("penyimpanan tema tetap memakai be-mathr.theme", async () => {
  const html = await readSite("index.html");
  const source = await readSite("js/app.js");
  assert.ok(html.includes('localStorage.getItem("be-mathr.theme")'));
  assert.ok(source.includes('localStorage.getItem("be-mathr.theme")'));
  assert.ok(source.includes('store.set("theme", pref)'));
  assert.ok(source.includes('(prefers-color-scheme: dark)'));
});
