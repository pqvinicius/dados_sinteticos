import { describe, expect, test } from "vitest";

import { buildParquetSchema, createFaker, generateBatch, generateRow, rowToCsv } from "@/lib/data-generator";
import type { ColumnDefinition } from "@/lib/schema";

const baseSchema: ColumnDefinition[] = [
  { id: "id", name: "id", type: "uuid" },
  { id: "nome", name: "nome", type: "nome" },
  { id: "valor", name: "valor", type: "float", options: { min: 10, max: 999, decimals: 2 } },
];

describe("data-generator", () => {
  test("mantém consistência quando seed é igual", () => {
    const datasetA = generateBatch(baseSchema, 5, 42);
    const datasetB = generateBatch(baseSchema, 5, 42);
    expect(datasetA).toEqual(datasetB);
  });

  test("rowToCsv converte objeto respeitando cabeçalhos", () => {
    const row = { id: "1", nome: "Fulano", valor: 10.5 };
    const csv = rowToCsv(row, ["nome", "valor", "id"]);
    expect(csv).toBe("Fulano,10.5,1");
  });

  test("gera 1.000 linhas sem perdas", () => {
    const rows = generateBatch(baseSchema, 1_000, 10);
    expect(rows).toHaveLength(1_000);
    expect(rows[0]?.id).toBeTypeOf("string");
  });

  test("gera 100k linhas iterando em streaming", { timeout: 10_000 }, () => {
    const faker = createFaker(7);
    const schema: ColumnDefinition[] = [{ id: "num", name: "numero", type: "integer", options: { min: 0, max: 100 } }];
    for (let i = 0; i < 100_000; i += 1) {
      const row = generateRow(schema, faker) as { numero: number };
      expect(row.numero).toBeGreaterThanOrEqual(0);
    }
  });

  test("gera 1 milhão de linhas sem estourar memória", { timeout: 20_000 }, () => {
    const faker = createFaker(1);
    const schema: ColumnDefinition[] = [{ id: "flag", name: "ativo", type: "boolean" }];
    let trueCount = 0;
    for (let i = 0; i < 1_000_000; i += 1) {
      const row = generateRow(schema, faker) as { ativo: boolean };
      if (row.ativo) trueCount += 1;
    }
    expect(trueCount).toBeGreaterThan(0);
  });

  test("monta schema parquet com tipos corretos", () => {
    const parquetSchema = buildParquetSchema(baseSchema);
    expect(parquetSchema.id.type).toBe("UTF8");
    expect(parquetSchema.valor.type).toBe("DOUBLE");
  });
});

