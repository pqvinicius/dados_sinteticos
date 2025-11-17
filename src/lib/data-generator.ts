import { Faker, en, pt_BR } from "@faker-js/faker";
import type { ColumnDefinition, ColumnType } from "./schema";

export type FakerInstance = Faker;

export const createFaker = (seed?: number) => {
  const instance = new Faker({
    locale: [pt_BR, en],
  });

  if (typeof seed === "number") {
    instance.seed(seed);
  }

  return instance;
};

const randomBetween = (faker: FakerInstance, min: number, max: number, decimals = 0) => {
  if (decimals === 0) {
    return faker.number.int({ min, max });
  }

  const value = faker.number.float({ min, max, fractionDigits: decimals });
  return Number(value.toFixed(decimals));
};

const generateCpf = (faker: FakerInstance) => {
  const numbers = Array.from({ length: 9 }, () => faker.number.int({ min: 0, max: 9 }));
  const calcDigit = (slice: number[]) => {
    const sum = slice.reduce((acc, num, idx) => acc + num * (slice.length + 1 - idx), 0);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  numbers.push(calcDigit(numbers));
  numbers.push(calcDigit(numbers));

  return numbers.join("");
};

const generateCnpj = (faker: FakerInstance) => {
  const weightsOne = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const weightsTwo = [6, ...weightsOne];
  const numbers = Array.from({ length: 12 }, () => faker.number.int({ min: 0, max: 9 }));

  const calcDigit = (weights: number[]) => {
    const sum = numbers.reduce((acc, num, idx) => acc + num * weights[idx], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  numbers.push(calcDigit(weightsOne));
  numbers.push(calcDigit(weightsTwo));

  return numbers.join("");
};

const randomDateBetween = (faker: FakerInstance, start?: string, end?: string) => {
  const startDate = start ? new Date(start) : faker.date.past({ years: 5 });
  const endDate = end ? new Date(end) : new Date();
  const startMs = startDate.getTime();
  const endMs = endDate.getTime();
  const result = faker.number.int({ min: startMs, max: endMs });
  return new Date(result);
};

const valueByType = (column: ColumnDefinition, faker: FakerInstance): unknown => {
  const opts = column.options ?? {};

  switch (column.type as ColumnType) {
    case "string":
      return faker.lorem.words({ min: 1, max: Math.min(3, (opts.maxWords ?? 3)) });
    case "texto_longo":
      return faker.lorem.paragraph({ min: 1, max: Math.min(4, (opts.maxWords ?? 4)) });
    case "integer":
      return randomBetween(faker, opts.min ?? 0, opts.max ?? 10_000);
    case "float":
      return randomBetween(faker, opts.min ?? 0, opts.max ?? 10_000, opts.decimals ?? 2);
    case "boolean":
      return faker.datatype.boolean();
    case "cpf":
      return generateCpf(faker);
    case "cnpj":
      return generateCnpj(faker);
    case "telefone":
      return faker.phone.number("+55 (##) ####-####");
    case "email":
      return faker.internet.email().toLowerCase();
    case "nome":
      return faker.person.fullName();
    case "data":
      return randomDateBetween(faker, opts.dateStart, opts.dateEnd).toISOString();
    case "endereco":
      return faker.location.streetAddress({ useFullAddress: true });
    case "categoria":
      if (opts.categories?.length) {
        return faker.helpers.arrayElement(opts.categories);
      }
      return faker.commerce.department();
    case "uuid":
      return faker.string.uuid();
    case "string_id":
      return faker.string.alphanumeric({ length: 12 }).toLowerCase();
    default:
      return faker.word.sample();
  }
};

export const generateRow = (columns: ColumnDefinition[], faker: FakerInstance) => {
  return columns.reduce<Record<string, unknown>>((acc, column) => {
    acc[column.name] = valueByType(column, faker);
    return acc;
  }, {});
};

export const generateBatch = (columns: ColumnDefinition[], count: number, seed?: number) => {
  const faker = createFaker(seed);
  return Array.from({ length: count }, () => generateRow(columns, faker));
};

const toCsvValue = (value: unknown) => {
  if (value === null || value === undefined) return "";
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  let str = value instanceof Date ? value.toISOString() : String(value);
  str = str.replace(/"/g, '""');
  if (str.search(/("|,|\n)/g) >= 0) {
    return `"${str}"`;
  }
  return str;
};

export const rowToCsv = (row: Record<string, unknown>, headers: string[]) => {
  return headers.map((header) => toCsvValue(row[header])).join(",");
};

export type ParquetField = {
  type: string;
  encoding?: string;
};

export const buildParquetSchema = (columns: ColumnDefinition[]) => {
  return columns.reduce<Record<string, ParquetField>>((acc, column) => {
    const mapping: Record<ColumnType, ParquetField> = {
      string: { type: "UTF8" },
      texto_longo: { type: "UTF8" },
      integer: { type: "INT64" },
      float: { type: "DOUBLE" },
      cpf: { type: "UTF8" },
      cnpj: { type: "UTF8" },
      telefone: { type: "UTF8" },
      email: { type: "UTF8" },
      nome: { type: "UTF8" },
      data: { type: "UTF8" },
      endereco: { type: "UTF8" },
      boolean: { type: "BOOLEAN" },
      categoria: { type: "UTF8" },
      uuid: { type: "UTF8" },
      string_id: { type: "UTF8" },
    };

    acc[column.name] = mapping[column.type] ?? { type: "UTF8" };
    return acc;
  }, {});
};

