import { ColumnDefinition, SchemaPreset } from "./schema";

const randomId = () => {
  const globalCrypto = globalThis.crypto;
  if (globalCrypto?.randomUUID) {
    return globalCrypto.randomUUID();
  }

  return `col-${Math.random().toString(36).slice(2, 11)}`;
};

const createColumn = (partial: Partial<ColumnDefinition>): ColumnDefinition => ({
  id: partial.id ?? randomId(),
  name: partial.name ?? "coluna",
  type: partial.type ?? "string",
  options: partial.options,
});

export const suggestedPresets: SchemaPreset[] = [
  {
    id: "clientes",
    name: "Clientes",
    description: "Cadastro completo de clientes B2C",
    tags: ["crm", "marketing"],
    columns: [
      createColumn({ name: "cliente_id", type: "uuid" }),
      createColumn({ name: "nome_completo", type: "nome" }),
      createColumn({ name: "email", type: "email" }),
      createColumn({ name: "cpf", type: "cpf" }),
      createColumn({ name: "telefone", type: "telefone" }),
      createColumn({ name: "cidade", type: "string" }),
      createColumn({
        name: "segmento",
        type: "categoria",
        options: { categories: ["Retail", "Enterprise", "SMB", "Startup"] },
      }),
      createColumn({ name: "data_cadastro", type: "data" }),
      createColumn({
        name: "ativo",
        type: "boolean",
      }),
    ],
  },
  {
    id: "pedidos",
    name: "Pedidos",
    description: "Pedidos com itens financeiros",
    tags: ["ecommerce", "financeiro"],
    columns: [
      createColumn({ name: "pedido_id", type: "uuid" }),
      createColumn({ name: "cliente_id", type: "uuid" }),
      createColumn({ name: "status", type: "categoria", options: { categories: ["novo", "pago", "enviado", "cancelado"] } }),
      createColumn({ name: "valor_total", type: "float", options: { min: 20, max: 2000, decimals: 2 } }),
      createColumn({ name: "quantidade_itens", type: "integer", options: { min: 1, max: 12 } }),
      createColumn({ name: "data_pedido", type: "data" }),
      createColumn({ name: "canal", type: "categoria", options: { categories: ["web", "loja", "marketplace"] } }),
    ],
  },
  {
    id: "produtos",
    name: "Produtos",
    description: "Catálogo com estoque e precificação",
    tags: ["catalogo"],
    columns: [
      createColumn({ name: "sku", type: "string_id" }),
      createColumn({ name: "nome", type: "string" }),
      createColumn({
        name: "categoria",
        type: "categoria",
        options: {
          categories: ["Eletrônicos", "Casa", "Moda", "Esporte", "Beleza"],
        },
      }),
      createColumn({ name: "preco", type: "float", options: { min: 9, max: 5000, decimals: 2 } }),
      createColumn({ name: "estoque", type: "integer", options: { min: 0, max: 5000 } }),
      createColumn({ name: "descricao", type: "texto_longo", options: { maxWords: 40 } }),
      createColumn({ name: "ativo", type: "boolean" }),
    ],
  },
  {
    id: "funcionarios",
    name: "Funcionários",
    description: "Estrutura HR completa",
    tags: ["rh"],
    columns: [
      createColumn({ name: "matricula", type: "string_id" }),
      createColumn({ name: "nome", type: "nome" }),
      createColumn({ name: "email_corporativo", type: "email" }),
      createColumn({ name: "cpf", type: "cpf" }),
      createColumn({ name: "cargo", type: "string" }),
      createColumn({
        name: "departamento",
        type: "categoria",
        options: { categories: ["Tech", "Produto", "Marketing", "Financeiro", "RH"] },
      }),
      createColumn({ name: "salario", type: "float", options: { min: 2500, max: 25000, decimals: 2 } }),
      createColumn({ name: "data_admissao", type: "data" }),
      createColumn({ name: "gestor", type: "boolean" }),
    ],
  },
  {
    id: "transacoes",
    name: "Transações Financeiras",
    description: "Dataset para modelos antifraude",
    tags: ["financeiro", "fraude"],
    columns: [
      createColumn({ name: "transacao_id", type: "uuid" }),
      createColumn({ name: "cliente_id", type: "uuid" }),
      createColumn({ name: "valor", type: "float", options: { min: 1, max: 10000, decimals: 2 } }),
      createColumn({
        name: "moeda",
        type: "categoria",
        options: { categories: ["BRL", "USD", "EUR"] },
      }),
      createColumn({ name: "canal", type: "categoria", options: { categories: ["app", "web", "pos"] } }),
      createColumn({ name: "risco", type: "categoria", options: { categories: ["baixo", "medio", "alto"] } }),
      createColumn({ name: "aprovada", type: "boolean" }),
      createColumn({ name: "data_transacao", type: "data" }),
    ],
  },
];

