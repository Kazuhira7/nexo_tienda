// Run: node --experimental-strip-types --test lib/csv.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
// @ts-expect-error -- Node's type stripping needs the extension; the Next build resolves it without one
import { parseNumber, readCsv, detectDelimiter } from "./csv.ts";

const money = { maxDecimals: 2 };
const units = { maxDecimals: 0 };

function value(raw: string, delimiter: "," | ";", opts = money) {
  const r = parseNumber(raw, delimiter, opts);
  assert.ok(r.ok, `"${raw}" (${delimiter}) should parse, got: ${r.ok ? "" : r.reason}`);
  return r.value;
}

function rejected(raw: string, delimiter: "," | ";", opts = money) {
  const r = parseNumber(raw, delimiter, opts);
  assert.equal(r.ok, false, `"${raw}" (${delimiter}) should be rejected, got ${r.ok ? r.value : ""}`);
}

test("detects the delimiter from the header", () => {
  assert.equal(detectDelimiter("marca;codigo;nombre;precio\n"), ";");
  assert.equal(detectDelimiter("\uFEFFmarca,codigo,nombre,precio\n"), ",");
  assert.equal(detectDelimiter("codigo"), ",");
});

test("reads quoted fields, BOM and CRLF with ';'", () => {
  const { rows, delimiter } = readCsv('\uFEFFcodigo;nombre;precio\r\nGE-001;"Blusa; talla S";250,50\r\n\r\n');
  assert.equal(delimiter, ";");
  assert.deepEqual(rows, [["codigo", "nombre", "precio"], ["GE-001", "Blusa; talla S", "250,50"]]);
});

test("honors Excel's sep= line", () => {
  const { rows, delimiter } = readCsv("sep=;\ncodigo;precio\nA1;1,5\n");
  assert.equal(delimiter, ";");
  assert.deepEqual(rows, [["codigo", "precio"], ["A1", "1,5"]]);
});

test("';' files use comma decimals and dot thousands", () => {
  assert.equal(value("250,50", ";"), 250.5);
  assert.equal(value("1.250,50", ";"), 1250.5);
  assert.equal(value("1.250", ";"), 1250);
  assert.equal(value("1.250.000,75", ";"), 1250000.75);
  assert.equal(value("C$ 1.250,50", ";"), 1250.5);
  assert.equal(value("250", ";"), 250);
  assert.equal(value(",5", ";"), 0.5);
});

test("',' files use dot decimals and comma thousands", () => {
  assert.equal(value("250.50", ","), 250.5);
  assert.equal(value("1,250.50", ","), 1250.5);
  assert.equal(value("1,250", ","), 1250);
  assert.equal(value("C$1,250.50", ","), 1250.5);
  assert.equal(value("US$ 12.99", ","), 12.99);
  assert.equal(value("1250.500", ","), 1250.5);
});

test("empty cells are null, not zero", () => {
  assert.equal(value("", ";"), null);
  assert.equal(value("  ", ","), null);
  assert.equal(value("C$", ","), null);
});

test("ambiguous or mixed-convention numbers are rejected instead of guessed", () => {
  rejected("1,250.50", ";");   // US style in a Spanish-locale file
  rejected("250.50", ";");     // dot decimals where comma is the decimal mark
  rejected("1.5", ";");
  rejected("1,250", ";");      // 1.25 or 1250?
  rejected("250,50", ",");     // comma decimals in a "," file
  rejected("1.250", ",");      // 1.25 or 1250?
  rejected("1.250,50", ",");
  rejected("1,25,0", ",");
  rejected("12,3456", ";");    // more than 2 decimals for money
  rejected("abc", ";");
  rejected("12a", ",");
  rejected("-5", ",");
  rejected("1..2", ",");
  rejected("250,", ";");
});

test("stock must be a whole number", () => {
  assert.equal(value("10", ";", units), 10);
  assert.equal(value("1.000", ";", units), 1000);
  assert.equal(value("1,000", ",", units), 1000);
  assert.equal(value("10,00", ";", units), 10);   // Excel cell format with decimals
  rejected("10,5", ";", units);
  rejected("2.5", ",", units);
  rejected("1,000", ";", units);                // 1 or 1000?
});
