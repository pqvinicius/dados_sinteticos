import { z } from "zod";

export const columnTypes = [
  { value: "string", label: "Texto curto", description: "Sequências genéricas" },
  { value: "integer", label: "Inteiro", description: "Números inteiros" },
  { value: "float", label: "Float", description: "Números decimais" },
  { value: "cpf", label: "CPF", description: "Documento brasileiro" },
  { value: "cnpj", label: "CNPJ", description: "Documento empresarial" },
  { value: "telefone", label: "Telefone", description: "Telefones nacionais" },
  { value: "email", label: "Email", description: "Endereços eletrônicos realistas" },
  { value: "nome", label: "Nome completo", description: "Pessoas fictícias" },
  { value: "data", label: "Data", description: "Datas com range configurável" },
  { value: "endereco", label: "Endereço", description: "Logradouros completos" },
  { value: "texto_longo", label: "Texto longo", description: "Parágrafos sintéticos" },
  { value: "boolean", label: "Boolean", description: "Verdades ou falsos" },
  { value: "categoria", label: "Categoria", description: "Listas customizadas" },
  { value: "uuid", label: "UUID", description: "Identificadores únicos" },
  { value: "string_id", label: "Slug", description: "IDs curtos" },
] as const;

export const columnTypeEnum = z.enum(columnTypes.map((c) => c.value) as [
  (typeof columnTypes)[number]["value"],
  ...(typeof columnTypes)[number]["value"][]
]);

export type ColumnType = z.infer<typeof columnTypeEnum>;

export type ColumnOptions = {
  min?: number;
  max?: number;
  decimals?: number;
  textLength?: number;
  dateStart?: string;
  dateEnd?: string;
  categories?: string[];
  nullable?: boolean;
  maxWords?: number;
};

export type ColumnDefinition = {
  id: string;
  name: string;
  type: ColumnType;
  description?: string;
  options?: ColumnOptions;
};

export type SchemaPreset = {
  id: string;
  name: string;
  description: string;
  tags: string[];
  columns: ColumnDefinition[];
};

export const columnOptionsSchema = z
  .object({
    min: z.number().optional(),
    max: z.number().optional(),
    decimals: z.number().min(0).max(10).optional(),
    textLength: z.number().min(1).max(1_000).optional(),
    dateStart: z.string().datetime().optional(),
    dateEnd: z.string().datetime().optional(),
    categories: z.array(z.string()).optional(),
    nullable: z.boolean().optional(),
    maxWords: z.number().min(1).max(500).optional(),
  })
  .partial()
  .optional();

export const columnDefinitionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  type: columnTypeEnum,
  description: z.string().optional(),
  options: columnOptionsSchema,
});

export const generatorRequestSchema = z.object({
  schema: z.array(columnDefinitionSchema).min(1),
  rowCount: z.number().min(1).max(1_000_000),
  format: z.enum(["csv", "json", "parquet"]),
  seed: z.number().int().nonnegative().optional(),
  fileName: z.string().optional(),
});

export type GeneratorRequest = z.infer<typeof generatorRequestSchema>;

export const previewRequestSchema = generatorRequestSchema
  .omit({ rowCount: true })
  .extend({
    rowCount: z.number().min(1).max(5_000).default(100),
  });

export type PreviewRequest = z.infer<typeof previewRequestSchema>;

export const presetSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string().nullish(),
  schema: z.array(columnDefinitionSchema),
  tags: z.array(z.string()).optional(),
});

export type PresetDTO = z.infer<typeof presetSchema>;

const randomId = () => {
  const globalCrypto = globalThis.crypto;
  if (globalCrypto?.randomUUID) {
    return globalCrypto.randomUUID();
  }

  return `col-${Math.random().toString(36).slice(2, 11)}`;
};

export const defaultColumn = (): ColumnDefinition => ({
  id: randomId(),
  name: "coluna_" + Math.floor(Math.random() * 99),
  type: "string",
  options: {
    textLength: 32,
  },
});

