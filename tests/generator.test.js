import test from "node:test";
import assert from "node:assert/strict";
import {
  buildOperatorQuestions,
  buildQuestions,
  buildChoices,
  evaluate,
  mulberry32,
  hashSeed,
  OPERATORS
} from "../site/js/generator.js";

test("jumlah soal per operator sesuai panjang range", () => {
  for (const operator of OPERATORS) {
    assert.equal(buildOperatorQuestions(operator, 1, 10).length, 10);
    assert.equal(buildOperatorQuestions(operator, 1, 100).length, 100);
    assert.equal(buildOperatorQuestions(operator, 5, 5).length, 1);
  }
});

test("semua operator aktif menghasilkan range kali empat soal", () => {
  const questions = buildQuestions({
    start: 1,
    end: 10,
    operators: OPERATORS,
    shuffleOperators: false,
    shufflePerOperator: {},
    seed: 7
  });
  assert.equal(questions.length, 40);
});

test("penjumlahan berurutan mulai dari operand pertama", () => {
  const questions = buildOperatorQuestions("add", 1, 4);
  assert.deepEqual(
    questions.map((question) => [question.a, question.b, question.answer]),
    [
      [1, 1, 2],
      [1, 2, 3],
      [1, 3, 4],
      [1, 4, 5]
    ]
  );
});

test("pengurangan tidak pernah negatif", () => {
  for (const start of [1, 2, 5]) {
    for (const end of [start, start + 3, start + 10]) {
      for (const question of buildOperatorQuestions("subtract", start, end)) {
        assert.ok(question.answer >= 0, "hasil pengurangan negatif");
        assert.equal(question.a - question.b, question.answer);
      }
    }
  }
});

test("pembagian selalu bulat dan pembagi tidak nol", () => {
  for (const start of [1, 2, 3, 7]) {
    for (const question of buildOperatorQuestions("divide", start, start + 5)) {
      assert.notEqual(question.b, 0);
      assert.equal(question.a / question.b, question.answer);
      assert.ok(Number.isInteger(question.answer));
    }
  }
});

test("perkalian menghasilkan tabel perkalian operand pertama", () => {
  const questions = buildOperatorQuestions("multiply", 3, 6);
  assert.deepEqual(
    questions.map((question) => [question.a, question.b, question.answer]),
    [
      [3, 3, 9],
      [3, 4, 12],
      [3, 5, 15],
      [3, 6, 18]
    ]
  );
});

test("pengacakan per operator mengubah urutan tapi bukan isi", () => {
  const base = {
    start: 1,
    end: 10,
    operators: ["add"],
    shuffleOperators: false,
    seed: 42
  };
  const ordered = buildQuestions({ ...base, shufflePerOperator: { add: false } });
  const shuffled = buildQuestions({ ...base, shufflePerOperator: { add: true } });
  const sorted = (list) =>
    list
      .map((question) => question.b)
      .slice()
      .sort((left, right) => left - right);
  assert.deepEqual(sorted(ordered), sorted(shuffled));
  assert.deepEqual(
    ordered.map((question) => question.b),
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
  );
});

test("pengacakan operator mengacak urutan kelompok", () => {
  const questions = buildQuestions({
    start: 1,
    end: 3,
    operators: ["add", "subtract", "multiply", "divide"],
    shuffleOperators: true,
    shufflePerOperator: {},
    seed: 99
  });
  assert.equal(questions.length, 12);
  const groups = new Set(questions.map((question) => question.op));
  assert.equal(groups.size, 4);
});

test("seed sama menghasilkan soal sama", () => {
  const settings = {
    start: 1,
    end: 12,
    operators: OPERATORS,
    shuffleOperators: true,
    shufflePerOperator: { add: true, subtract: true, multiply: true, divide: true },
    seed: 2024
  };
  const first = buildQuestions(settings);
  const second = buildQuestions(settings);
  assert.deepEqual(first, second);
});

test("pilihan ganda berisi jawaban benar dan tiga alternatif", () => {
  const question = { op: "add", a: 1, b: 2, answer: 3 };
  const { options, correctIndex } = buildChoices(question, 5, 4);
  assert.equal(options.length, 4);
  assert.equal(options[correctIndex], 3);
  assert.equal(new Set(options).size, 4);
  assert.ok(options.every((option) => Number.isInteger(option) && option >= 0));
});

test("pilihan ganda tidak memuat jawaban salah negatif", () => {
  for (let answer = 0; answer < 12; answer++) {
    const { options } = buildChoices({ op: "add", a: 1, b: 1, answer }, answer, 4);
    assert.ok(options.every((option) => option >= 0));
  }
});

test("penilaian jawaban Essay memakai angka", () => {
  assert.equal(evaluate({ answer: 7 }, "7"), true);
  assert.equal(evaluate({ answer: 7 }, 7), true);
  assert.equal(evaluate({ answer: 7 }, " 7 "), true);
  assert.equal(evaluate({ answer: 7 }, "8"), false);
  assert.equal(evaluate({ answer: 7 }, ""), false);
});

test("generator acak deterministik", () => {
  const first = mulberry32(1234);
  const second = mulberry32(1234);
  for (let index = 0; index < 20; index++) {
    assert.equal(first(), second());
  }
  assert.equal(hashSeed("abc"), hashSeed("abc"));
  assert.notEqual(hashSeed("abc"), hashSeed("abd"));
});
