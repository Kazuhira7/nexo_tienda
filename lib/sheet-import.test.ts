// Run: node --experimental-strip-types --test lib/sheet-import.test.ts
import "./ts-resolve.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import writeXlsxFile, { type SheetData } from "write-excel-file/node";
import readXlsxFile from "read-excel-file/node";

// Node needs the .ts extension; TypeScript (bundler resolution) types it without it.
const load = <T,>(path: string): Promise<T> => import(path);
const T = await load<typeof import("./sheet-table")>("./sheet-table.ts");
const I = await load<typeof import("./inventory-import")>("./inventory-import.ts");
const E = await load<typeof import("./sheet-export")>("./sheet-export.ts");

type Table = import("./sheet-table").Table;

const STORE = I.inventoryFields(false);
const COLLECTIVE = I.inventoryFields(true);

function parse(table: Table, useBrands = false, generateCodes = false) {
  const fields = useBrands ? COLLECTIVE : STORE;
  const { headerIndex, mapping } = T.detectHeader(table, fields);
  return I.parseInventoryTable(table, headerIndex, mapping, { useBrands, convention: "auto", generateCodes });
}

test("encuentra la fila de títulos debajo del título, el logo y filas vacías", () => {
  const table: Table = [
    ["FERRETERÍA EL MARTILLO", null, null],
    ["Inventario al 30 de noviembre", null, null],
    [null, null, null],
    ["Cód.", "Descripción", "P. Venta", "Existencia"],
    ["7501", "Martillo de uña 16 oz", 450, 12],
  ];
  const { headerIndex, mapping } = T.detectHeader(table, STORE);
  assert.equal(headerIndex, 3);
  // "Descripción" alone is the product name in many store files
  assert.deepEqual(mapping, { code: 0, name: 1, variant: null, price: 2, cost: null, stock: 3, description: null });
});

test("sinónimos con y sin tildes, mayúsculas y unidades entre paréntesis", () => {
  const map = (titles: string[], fields = STORE) => T.autoMapping(titles, fields);
  assert.deepEqual(
    map(["SKU", "Artículo", "Precio de venta (C$)", "Precio de compra", "Cantidad", "Notas"]),
    { code: 0, name: 1, variant: null, price: 2, cost: 3, stock: 4, description: 5 },
  );
  assert.deepEqual(
    map(["Código de barras", "Producto", "PVP", "Costo unitario", "Unidades", "Detalle"]),
    { code: 0, name: 1, variant: null, price: 2, cost: 3, stock: 4, description: 5 },
  );
  // "Costo al público" is the price, not the cost
  assert.equal(map(["Referencia", "Nombre", "Costo al público", "Costo"]).price, 2);
  assert.equal(map(["Referencia", "Nombre", "Costo al público", "Costo"]).cost, 3);
  assert.deepEqual(
    map(["Emprendedora", "codigo", "nombre", "valor", "existencias"], COLLECTIVE),
    { brand: 0, code: 1, name: 2, variant: null, price: 3, cost: null, stock: 4, description: null },
  );
  assert.equal(map(["Proveedor", "Producto"], COLLECTIVE).brand, 0);
  // A store has no brands: "marca" is not used
  assert.equal("brand" in map(["marca", "codigo"]), false);
});

test("las columnas sin nombre conocido quedan en «No usar» y se pueden elegir a mano", () => {
  const table: Table = [["Item", "Cosa", "Plata"], ["A1", "Blusa", 250]];
  const { mapping } = T.detectHeader(table, STORE);
  assert.deepEqual(mapping, { code: null, name: null, variant: null, price: null, cost: null, stock: null, description: null });
  assert.deepEqual(T.missingRequired(STORE, mapping), ["Nombre"]);
  const options = T.columnOptions(table, 0);
  assert.deepEqual(options.map((o) => o.label), ["A · Item", "B · Cosa", "C · Plata"]);
  assert.deepEqual(T.columnExamples(table, 0, 2), ["250"]);
  const parsed = I.parseInventoryTable(table, 0, { brand: null, code: 0, name: 1, variant: null, price: 2, cost: null, stock: null, description: null },
    { useBrands: false, convention: "auto", generateCodes: false });
  assert.equal(parsed.rows[0].price, 250);
});

test("los códigos de barras numéricos quedan como texto, sin notación científica ni .0", () => {
  const parsed = parse([
    ["codigo", "nombre", "precio"],
    [7501234567890, "Labial rojo", 250.5],
    [42, "Clavo", "45.50"],
    ["7.50123E+12", "Pintura", 980],
  ]);
  assert.deepEqual(parsed.rows.map((r) => r.code), ["7501234567890", "42"]);
  assert.equal(parsed.rows[1].price, 45.5);
  assert.equal(parsed.issues.length, 1);
  assert.match(parsed.issues[0].message, /notación científica/);
  assert.equal(T.cellText(1e15), "1000000000000000");
});

test("números de Excel tipados y texto con las reglas de siempre", () => {
  const num = (cell: import("./sheet-table").Cell, maxDecimals = 2) => T.cellNumber(cell, "auto", { maxDecimals });
  assert.deepEqual(num(250.50000000000003), { ok: true, value: 250.5 });
  assert.deepEqual(num("C$ 1,250.50"), { ok: true, value: 1250.5 });
  assert.deepEqual(num("1.250,50"), { ok: true, value: 1250.5 });
  assert.deepEqual(num(" US$ 12.99 "), { ok: true, value: 12.99 });
  assert.deepEqual(num(null), { ok: true, value: null });
  assert.equal(num("1,250").ok, false);          // 1.25 or 1250?
  assert.equal(num(12.345).ok, false);
  assert.equal(num(-3).ok, false);
  assert.equal(num(2.5, 0).ok, false);
  assert.deepEqual(num(10, 0), { ok: true, value: 10 });
  // CSV keeps the convention of its delimiter
  assert.deepEqual(T.cellNumber("1,250", ",", { maxDecimals: 2 }), { ok: true, value: 1250 });
});

test("se ignoran filas vacías, totales y títulos repetidos, y se cuentan", () => {
  const parsed = parse([
    ["codigo", "nombre", "precio", "stock"],
    ["A1", "Blusa", 250, 3],
    [null, null, null, null],
    ["codigo", "nombre", "precio", "stock"],
    ["A2", "Falda", 300, 2],
    [null, "TOTAL", 550, 5],
    ["Total:", null, null, 5],
    ["A3", "Total Gym (banda)", 120, 1],
  ]);
  assert.deepEqual(parsed.rows.map((r) => r.code), ["A1", "A2", "A3"]);
  assert.equal(parsed.skipped, 4);
  assert.deepEqual(parsed.issues, []);
});

test("genera códigos sin chocar con los que ya existen ni con los del archivo", () => {
  assert.equal(I.codePrefix("Glam Express"), "GE");
  assert.equal(I.codePrefix("Flor"), "FLO");
  assert.equal(I.codePrefix("Café de Ñandaime"), "CDN");
  assert.equal(I.codePrefix(""), "PRD");

  const parsed = parse([
    ["marca", "nombre", "precio"],
    ["Glam Express", "Labial", 250],
    ["Glam Express", "Rubor", 300],
    ["Flor", "Blusa", 680],
  ], true, true);
  assert.deepEqual(parsed.issues, []);
  assert.deepEqual(I.prefixesNeeded(parsed.rows, true), ["GE", "FLO"]);
  const assigned = I.assignGeneratedCodes(parsed.rows, true, ["GE-0001", "GE-0003", "GE-X", "FLO-0009"]);
  assert.equal(assigned, 3);
  assert.deepEqual(parsed.rows.map((r) => r.code), ["GE-0004", "GE-0005", "FLO-0010"]);
  assert.ok(parsed.rows.every((r) => r.new_only));

  // Store without brands: PRD-…, skipping a code that the file itself already uses
  const store = parse([["codigo", "nombre", "precio"], ["PRD-0001", "Martillo", 450], [null, "Clavo", 45]], false, true);
  I.assignGeneratedCodes(store.rows, false, []);
  assert.deepEqual(store.rows.map((r) => r.code), ["PRD-0001", "PRD-0002"]);
  assert.equal(store.rows[0].new_only, undefined);

  // A generated code never updates an existing product
  const plan = I.planImport(store, { existingCodes: ["PRD-0002"], brands: [], prefixCodes: [] }, false);
  assert.equal(plan.toCreate.length, 1);
  assert.equal(plan.toUpdate.length, 0);
  assert.match(plan.issues[0].message, /código generado/);
});

test("sin generar códigos, la fila sin código es un problema", () => {
  const parsed = parse([["codigo", "nombre", "precio"], [null, "Clavo", 45]]);
  assert.equal(parsed.rows.length, 0);
  assert.match(parsed.issues[0].message, /Falta el código/);
});

test("un .xlsx real con título, varias hojas y celdas tipadas", async () => {
  const buffer = await writeXlsxFile([
    { sheet: "Notas", data: [[null]] },
    {
      sheet: "Inventario",
      data: [
        [{ value: "Colectivo Las Flores — inventario", fontWeight: "bold" }],
        [],
        ["Proveedor", "Cód. barras", "Artículo", "Precio venta", "Existencias"],
        ["Glam Express", 7501234567890, "Labial rojo", 250.5, 25],
        ["Flor Boutique", { value: "000123", type: String }, "Blusa floreada", { value: 680, format: "#,##0.00" }, 8],
        [null, null, "Total", 930.5, 33],
      ],
    },
  ]).toBuffer();
  const sheets = await readXlsxFile(buffer);
  const tables = sheets.map((s) => ({ name: s.sheet, table: s.data as Table }));
  assert.equal(T.firstSheetWithData(tables), 1);
  const parsed = parse(tables[1].table, true);
  assert.equal(parsed.skipped, 1);
  assert.deepEqual(parsed.rows.map((r) => [r.line, r.brand_name, r.code, r.name, r.price, r.stock_quantity]), [
    [4, "Glam Express", "7501234567890", "Labial rojo", 250.5, 25],
    [5, "Flor Boutique", "000123", "Blusa floreada", 680, 8],
  ]);
});

test("ida y vuelta: lo que se descarga se vuelve a subir y actualiza los mismos productos", async () => {
  const products = [
    { brand: "Glam Express", code: "7501234567890", name: "Labial rojo", price: 250.5, cost: 120, stock: 25, description: "Mate", active: true },
    { brand: "Flor Boutique", code: "000123", name: "Blusa", price: 680, cost: null, stock: 0, description: null, active: false },
  ];
  const data = E.workbookData({ columns: E.inventoryColumns(true), rows: E.inventoryRows(products, true) });
  const buffer = await writeXlsxFile(data as SheetData).toBuffer();
  const [sheet] = await readXlsxFile(buffer);
  const parsed = parse(sheet.data as Table, true);
  assert.deepEqual(parsed.issues, []);
  assert.deepEqual(parsed.rows.map((r) => [r.brand_name, r.code, r.name, r.price, r.cost, r.stock_quantity, r.description]), [
    ["Glam Express", "7501234567890", "Labial rojo", 250.5, 120, 25, "Mate"],
    ["Flor Boutique", "000123", "Blusa", 680, null, 0, null],
  ]);
  const plan = I.planImport(parsed, {
    existingCodes: ["7501234567890", "000123"],
    brands: [{ name: "Glam Express", active: true }, { name: "Flor Boutique", active: true }],
    prefixCodes: [],
  }, true);
  assert.equal(plan.toUpdate.length, 2);
  assert.equal(plan.toCreate.length, 0);
  assert.equal(plan.newBrands.length, 0);
});

test("nombre del archivo descargado", () => {
  assert.equal(E.exportFileName("inventario", "Glam Express Boutique", "2026-12-02"), "inventario-glam-express-boutique-2026-12-02.xlsx");
  assert.equal(E.exportFileName("inventario", "Ñandú & Cía.", "2026-12-02", "Flor Boutique"), "inventario-nandu-cia-flor-boutique-2026-12-02.xlsx");
  assert.equal(E.exportFileName("clientes", "", "2026-12-02"), "clientes-negocio-2026-12-02.xlsx");
});

test("un archivo por marca: todas las filas toman la marca elegida y el tono se suma al nombre", () => {
  const table: Table = [
    ["CÓDIGO", "PRODUCTO", "TONO", "PRECIO", "CANTIDAD"],
    ["EF003", "DIOR LIP OIL", "031 STRAWBERRY", 2035, 3],
    ["EF012", "FIJADOR DE DIOR", "", 1998, 1],
    ["EF014", "RHODE GLAZING MILK", "rhode glazing milk", 1961, 2],
  ];
  const { headerIndex, mapping } = T.detectHeader(table, COLLECTIVE);
  // No brand column: the importer asks for the brand instead of forcing a column
  assert.equal(mapping.brand, null);
  assert.equal(mapping.variant, 2);
  const parsed = I.parseInventoryTable(table, headerIndex, mapping,
    { useBrands: true, convention: "auto", generateCodes: false, fixedBrand: "  Esencia   Femenina " });
  assert.equal(parsed.issues.length, 0);
  assert.deepEqual(parsed.rows.map((r) => [r.brand_name, r.name]), [
    ["Esencia Femenina", "DIOR LIP OIL · 031 STRAWBERRY"],
    ["Esencia Femenina", "FIJADOR DE DIOR"],
    ["Esencia Femenina", "RHODE GLAZING MILK"],
  ]);
  assert.equal(parsed.columns.brand, true);
  // Without a chosen brand and without a column, each row says what is missing
  const none = I.parseInventoryTable(table, headerIndex, mapping, { useBrands: true, convention: "auto", generateCodes: false });
  assert.match(none.issues[0].message, /falta la marca/i);
});
