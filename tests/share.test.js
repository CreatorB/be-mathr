import test from "node:test";
import assert from "node:assert/strict";
import { encodeSettings, decodeSettings, DEFAULTS } from "../site/js/share.js";

const settings = {
  start: 1,
  end: 10,
  operators: ["add", "subtract"],
  mix: false,
  mode: "each",
  format: "choice",
  timer: "count",
  limit: 120
};

test("encode menulis parameter ringkas sesuai urutan", () => {
  const query = encodeSettings(settings, { correct: 8, total: 10 });
  assert.equal(
    query,
    "?from=1&to=10&ops=add,subtract&mix=0&mode=each&fmt=choice&timer=count&limit=120&score=8/10"
  );
});

test("encode tanpa skor tidak menulis parameter score", () => {
  const query = encodeSettings(settings, null);
  assert.ok(!query.includes("score="));
  assert.ok(query.startsWith("?from=1"));
});

test("encode menolak nilai rusak dan memakai bawaan", () => {
  const query = encodeSettings({
    start: "abc",
    end: 999,
    operators: ["add", "nope"],
    mix: "yes",
    mode: "middle",
    format: "voice",
    timer: "stopwatch",
    limit: 45
  });
  assert.equal(query, "?from=1&to=100&ops=add&mix=0&mode=each&fmt=choice&timer=up&limit=120");
});

test("putar balik setelan menghasilkan nilai yang sama", () => {
  const decoded = decodeSettings(encodeSettings(settings, { correct: 8, total: 10 }));
  assert.equal(decoded.start, 1);
  assert.equal(decoded.end, 10);
  assert.deepEqual(decoded.operators, ["add", "subtract"]);
  assert.equal(decoded.mix, false);
  assert.equal(decoded.mode, "each");
  assert.equal(decoded.format, "choice");
  assert.equal(decoded.timer, "count");
  assert.equal(decoded.limit, 120);
  assert.deepEqual(decoded.score, { correct: 8, total: 10 });
  assert.equal(decoded.recognized, true);
  assert.equal(decoded.applied, true);
});

test("putar balik setelan acak tetap konsisten", () => {
  const varied = {
    start: 3,
    end: 9,
    operators: ["multiply", "divide"],
    mix: true,
    mode: "end",
    format: "essay",
    timer: "up",
    limit: 300
  };
  const decoded = decodeSettings(encodeSettings(varied, { correct: 2, total: 7 }));
  assert.deepEqual(decoded.operators, ["multiply", "divide"]);
  assert.equal(decoded.mix, true);
  assert.equal(decoded.mode, "end");
  assert.equal(decoded.format, "essay");
  assert.equal(decoded.timer, "up");
  assert.equal(decoded.limit, 300);
  assert.deepEqual(decoded.score, { correct: 2, total: 7 });
});

test("parameter hilang memakai setelan bawaan", () => {
  const decoded = decodeSettings("");
  assert.equal(decoded.start, DEFAULTS.start);
  assert.equal(decoded.end, DEFAULTS.end);
  assert.deepEqual(decoded.operators, DEFAULTS.operators);
  assert.equal(decoded.mix, DEFAULTS.mix);
  assert.equal(decoded.mode, DEFAULTS.mode);
  assert.equal(decoded.format, DEFAULTS.format);
  assert.equal(decoded.timer, DEFAULTS.timer);
  assert.equal(decoded.limit, DEFAULTS.limit);
  assert.equal(decoded.score, null);
  assert.equal(decoded.recognized, false);
  assert.equal(decoded.applied, false);
});

test("nilai rusak ditolak dan tidak melempar galat", () => {
  const decoded = decodeSettings("?from=abc&to=ten&ops=nope&mix=maybe&mode=side&fmt=voice&timer=stopwatch&limit=45&score=many");
  assert.equal(decoded.start, DEFAULTS.start);
  assert.equal(decoded.end, DEFAULTS.end);
  assert.deepEqual(decoded.operators, DEFAULTS.operators);
  assert.equal(decoded.mix, DEFAULTS.mix);
  assert.equal(decoded.mode, DEFAULTS.mode);
  assert.equal(decoded.format, DEFAULTS.format);
  assert.equal(decoded.timer, DEFAULTS.timer);
  assert.equal(decoded.limit, DEFAULTS.limit);
  assert.equal(decoded.score, null);
  assert.equal(decoded.applied, false);
});

test("parameter tak dikenal diabaikan tanpa galat", () => {
  const decoded = decodeSettings("?lang=en&seed=42&utm=abc&from=5");
  assert.equal(decoded.start, 5);
  assert.equal(decoded.recognized, true);
  assert.equal(decoded.applied, true);
});

test("hanya parameter valid yang ditandai sebagai terisi", () => {
  const decoded = decodeSettings("?from=5&to=abc&ops=add&mode=side&timer=up");
  assert.deepEqual(Object.keys(decoded.fields).sort(), ["from", "ops", "timer"]);
  assert.equal(decoded.hasSettings, true);
  assert.equal(decoded.end, DEFAULTS.end);
  assert.equal(decoded.mode, DEFAULTS.mode);
});

test("tautan berisi skor saja tidak dikira membawa setelan", () => {
  const decoded = decodeSettings("?score=8/10");
  assert.deepEqual(decoded.score, { correct: 8, total: 10 });
  assert.equal(decoded.applied, true);
  assert.equal(decoded.hasSettings, false);
});

test("tautan rusak penuh tidak menimpa setelan pengguna", () => {
  const decoded = decodeSettings("?from=abc&to=zzz&ops=nope&timer=what");
  assert.equal(decoded.applied, false);
  assert.equal(decoded.recognized, true);
  assert.deepEqual(decoded.fields, {});
  assert.equal(decoded.hasSettings, false);
});

test("daftar operasi menyaring yang tidak dikenal dan mengulang", () => {
  const decoded = decodeSettings("?ops=add,add,bogus,subtract");
  assert.deepEqual(decoded.operators, ["add", "subtract"]);
});

test("rentang dibatasi dan ujung lebih kecil disamakan", () => {
  const decoded = decodeSettings("?from=500&to=2");
  assert.equal(decoded.start, 100);
  assert.equal(decoded.end, 100);
});

test("skor rusak tidak dipakai", () => {
  assert.equal(decodeSettings("?score=9").score, null);
  assert.equal(decodeSettings("?score=12/10").score, null);
  assert.equal(decodeSettings("?score=0/0").score, null);
  assert.deepEqual(decodeSettings("?score=0/10").score, { correct: 0, total: 10 });
});

test("encode menerima skor berupa teks", () => {
  assert.ok(encodeSettings(settings, "3/4").endsWith("&score=3/4"));
  assert.ok(!encodeSettings(settings, "abc").includes("score="));
});
