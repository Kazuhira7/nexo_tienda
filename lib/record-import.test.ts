// Run: node --experimental-strip-types --test lib/record-import.test.ts
import "./ts-resolve.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import writeXlsxFile, { type SheetData } from "write-excel-file/node";
import readXlsxFile from "read-excel-file/node";

// Node needs the .ts extension; TypeScript (bundler resolution) types it without it.
const load = <T,>(path: string): Promise<T> => import(path);
const T = await load<typeof import("./sheet-table")>("./sheet-table.ts");
const B = await load<typeof import("./brand-import")>("./brand-import.ts");
const C = await load<typeof import("./customer-import")>("./customer-import.ts");
const E = await load<typeof import("./sheet-export")>("./sheet-export.ts");

type Table = import("./sheet-table").Table;

async function roundTrip(columns: import("./sheet-export").ExportColumn[], rows: import("./sheet-export").ExportValue[][]): Promise<Table> {
  const buffer = await writeXlsxFile(E.workbookData({ columns, rows }) as SheetData).toBuffer();
  const [sheet] = await readXlsxFile(buffer);
  return sheet.data as Table;
}

test("marcas: lo que se descarga se vuelve a subir igual", async () => {
  const table = await roundTrip(E.BRAND_COLUMNS, E.brandRows([
    { name: "Glam Express", contact_name: "María López", phone: "88880000", email: "maria@correo.com",
      space_fee: 1500, commission_rate: 12.5, fee_day: 15, fee_mode: "separate", active: true },
    { name: "Flor Boutique", contact_name: null, phone: null, email: null, space_fee: 0, commission_rate: 0, fee_day: 1, fee_mode: "discount", active: false },
  ]));
  const { headerIndex, mapping } = T.detectHeader(table, B.BRAND_FIELDS);
  assert.deepEqual(mapping, { name: 0, contact_name: 1, phone: 2, email: 3, space_fee: 4, commission_rate: 5, fee_day: 6, fee_mode: 7 });
  const parsed = B.parseBrandTable(table, headerIndex, mapping, "auto");
  assert.deepEqual(parsed.issues, []);
  assert.deepEqual(parsed.rows.map((r) => [r.name, r.phone, r.space_fee, r.commission_rate, r.fee_day, r.fee_mode]), [
    ["Glam Express", "88880000", 1500, 12.5, 15, "separate"],
    ["Flor Boutique", null, 0, 0, 1, "discount"],
  ]);
  assert.equal(B.planBrandImport(parsed, ["Glam Express", "Flor Boutique"]).toUpdate.length, 2);
});

test("clientes: lo que se descarga se vuelve a subir igual", async () => {
  const table = await roundTrip(E.CUSTOMER_COLUMNS, E.customerRows([
    { name: "Ana Martínez", phone: "88880000", email: null, notes: "Prefiere talla M" },
  ]));
  const { headerIndex, mapping } = T.detectHeader(table, C.CUSTOMER_FIELDS);
  const parsed = C.parseCustomerTable(table, headerIndex, mapping);
  assert.deepEqual(parsed.rows.map((r) => [r.name, r.phone, r.notes]), [["Ana Martínez", "88880000", "Prefiere talla M"]]);
  const plan = C.planCustomerImport(parsed, [{ id: "c1", name: "Ana Martínez", phone: "88880000" }]);
  assert.deepEqual(plan.toUpdate.map((u) => u.id), ["c1"]);
});

// ── Marcas ──

test("marcas: sinónimos y valores", () => {
  const table: Table = [
    ["Listado de emprendedoras"],
    ["Emprendimiento", "Responsable", "WhatsApp", "E-mail", "Cuota mensual (C$)", "Comisión %", "Día de cobro"],
    ["Glam Express", "María López", 88880000, "maria@correo.com", 1500, "20%", "quincena"],
    ["Flor Boutique", null, "8777-1234", null, null, null, "01"],
    ["Café Ñandaime", null, null, "no-es-correo", "mil", 0.2, "30"],
  ];
  const { headerIndex, mapping } = T.detectHeader(table, B.BRAND_FIELDS);
  assert.equal(headerIndex, 1);
  assert.deepEqual(mapping, { name: 0, contact_name: 1, phone: 2, email: 3, space_fee: 4, commission_rate: 5, fee_day: 6, fee_mode: null });
  const parsed = B.parseBrandTable(table, headerIndex, mapping, "auto");
  assert.deepEqual(parsed.rows[0], {
    line: 3, name: "Glam Express", contact_name: "María López", phone: "88880000", email: "maria@correo.com",
    space_fee: 1500, commission_rate: 20, fee_day: 15, fee_mode: null,
  });
  assert.deepEqual(parsed.rows[1], {
    line: 4, name: "Flor Boutique", contact_name: null, phone: "8777-1234", email: null,
    space_fee: null, commission_rate: null, fee_day: 1, fee_mode: null,
  });
  assert.equal(parsed.issues.length, 1);
  assert.match(parsed.issues[0].message, /correo/);
  assert.match(parsed.issues[0].message, /mensualidad/);
  assert.match(parsed.issues[0].message, /20 %/);
  assert.match(parsed.issues[0].message, /día de cobro/);
});

test("marcas: día de cobro", () => {
  const day = (v: import("./sheet-table").Cell) => { const r = B.parseFeeDay(v); return r.ok ? r.value : "x"; };
  for (const v of [1, "1", "01", "1ro", "primero", "Primero de mes", "día 1", "Día 01"]) assert.equal(day(v), 1, String(v));
  for (const v of [15, "15", "quincena", "Quincena", "quince", "día 15", "el día 15"]) assert.equal(day(v), 15, String(v));
  for (const v of [null, "", "  "]) assert.equal(day(v), null);
  for (const v of [30, "30", "2", "lunes", 1.5]) assert.equal(day(v), "x", String(v));
});

test("marcas: se actualiza la que ya existe sin importar mayúsculas ni tildes", () => {
  const parsed = B.parseBrandTable([
    ["marca", "mensualidad"],
    ["glam  EXPRESS", 1500],
    ["Cafe Nandaime", null],
    ["Nueva Marca", 800],
    ["Nueva marca", 900],
  ], 0, { name: 0, contact_name: null, phone: null, email: null, space_fee: 1, commission_rate: null, fee_day: null, fee_mode: null }, "auto");
  const plan = B.planBrandImport(parsed, ["Glam Express", "Café Ñandaime"]);
  assert.deepEqual(plan.toUpdate.map((u) => u.current), ["Glam Express", "Café Ñandaime"]);
  assert.deepEqual(plan.toCreate.map((r) => r.name), ["Nueva Marca"]);
  assert.match(plan.issues[0].message, /fila 4/);
  // Empty cells keep what the brand has
  assert.deepEqual(B.brandUpdate(plan.toUpdate[1].row), {});
  assert.deepEqual(B.brandUpdate(plan.toUpdate[0].row), { space_fee: 1500 });
});

// ── Clientes ──

test("clientes: mismo teléfono o mismo nombre actualiza, no duplica", () => {
  const table: Table = [
    ["Cliente", "Celular", "Correo", "Dirección", "Observaciones"],
    ["Ana Martínez", "+505 8888-0000", null, "Bo. Monseñor Lezcano", "Prefiere talla M"],
    ["Juan Pérez", 87771111, null, null, null],
    ["Luis Gómez", null, "luis@correo.com", null, null],
    ["Rosa Díaz", "8555-2222", null, null, null],
    ["rosa diaz", null, null, null, null],
  ];
  const { headerIndex, mapping } = T.detectHeader(table, C.CUSTOMER_FIELDS);
  assert.deepEqual(mapping, { name: 0, phone: 1, email: 2, address: 3, notes: 4 });
  const parsed = C.parseCustomerTable(table, headerIndex, mapping);
  assert.equal(parsed.rows[0].notes, "Prefiere talla M · Dirección: Bo. Monseñor Lezcano");
  assert.equal(parsed.rows[1].phone, "87771111");
  // The second Rosa has no phone and the same name as a row above
  assert.equal(parsed.issues.length, 1);

  const plan = C.planCustomerImport(parsed, [
    { id: "c1", name: "Ana M.", phone: "88880000" },          // same phone, other spelling
    { id: "c2", name: "Juan Pérez", phone: "86660000" },      // same name, different phone: another person
    { id: "c3", name: "Luis Gomez", phone: null },            // same name without accents
  ]);
  assert.deepEqual(plan.toUpdate.map((u) => [u.row.name, u.id]), [["Ana Martínez", "c1"], ["Luis Gómez", "c3"]]);
  assert.deepEqual(plan.toCreate.map((r) => r.name), ["Juan Pérez", "Rosa Díaz"]);
  assert.deepEqual(C.customerUpdate(plan.toUpdate[1].row), { name: "Luis Gómez", email: "luis@correo.com" });
});

test("clientes: dos clientes con el mismo nombre y sin teléfono no se adivinan", () => {
  const parsed = C.parseCustomerTable([["nombre"], ["María López"]], 0, { name: 0, phone: null, email: null, address: null, notes: null });
  const plan = C.planCustomerImport(parsed, [{ id: "a", name: "María López", phone: null }, { id: "b", name: "Maria Lopez", phone: "8888" }]);
  assert.equal(plan.toUpdate.length, 0);
  assert.equal(plan.toCreate.length, 0);
  assert.match(plan.issues[0].message, /2 clientes/);
  assert.equal(C.phoneKey("+505 8888-0000"), "88880000");
});

test("marcas: cómo paga la mensualidad", () => {
  for (const [v, expected] of [["descuento", "discount"], ["Se descuenta de sus ventas", "discount"], ["aparte", "separate"],
    ["Depósito", "separate"], ["transferencia", "separate"], ["", null]] as const) {
    const r = B.parseFeeMode(v);
    assert.ok(r.ok, v);
    assert.equal(r.ok && r.value, expected, v);
  }
  assert.equal(B.parseFeeMode("quizás").ok, false);
});
