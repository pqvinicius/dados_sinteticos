import { NextRequest, NextResponse } from "next/server";
import { Readable, PassThrough } from "node:stream";
import { ParquetSchema, ParquetWriter } from "parquetjs-lite";

import {
  generatorRequestSchema,
  type GeneratorRequest,
} from "@/lib/schema";
import {
  buildParquetSchema,
  createFaker,
  generateRow,
  rowToCsv,
} from "@/lib/data-generator";
import { getCurrentSession } from "@/lib/get-session";
import { getActiveWorkspaceId } from "@/lib/workspace";
import { reserveRowsForGeneration, releaseReservedRows } from "@/lib/workspace-limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const CONTENT_TYPES = {
  csv: "text/csv; charset=utf-8",
  json: "application/json; charset=utf-8",
  parquet: "application/vnd.apache.parquet",
};

const encoder = new TextEncoder();

const streamTextFormats = (payload: GeneratorRequest) => {
  const { schema, rowCount, format, seed } = payload;
  const faker = createFaker(seed);
  const headers = schema.map((column) => column.name);

  const stream = new ReadableStream({
    async start(controller) {
      try {
        if (format === "json") {
          controller.enqueue(encoder.encode("["));
        }

        if (format === "csv") {
          controller.enqueue(encoder.encode(`${headers.join(",")}\n`));
        }

        for (let index = 0; index < rowCount; index += 1) {
          const row = generateRow(schema, faker);

          if (format === "json") {
            const chunk = encoder.encode(`${index ? "," : ""}${JSON.stringify(row)}`);
            controller.enqueue(chunk);
          } else {
            const csvLine = `${rowToCsv(row, headers)}\n`;
            controller.enqueue(encoder.encode(csvLine));
          }
        }

        if (format === "json") {
          controller.enqueue(encoder.encode("]"));
        }

        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return stream;
};

const streamParquet = async (payload: GeneratorRequest) => {
  const { schema, rowCount, seed } = payload;
  const faker = createFaker(seed);
  const parquetSchema = new ParquetSchema(buildParquetSchema(schema));
  const passThrough = new PassThrough();

  (async () => {
    try {
      const writer = await ParquetWriter.openStream(parquetSchema, passThrough);
      for (let index = 0; index < rowCount; index += 1) {
        const row = generateRow(schema, faker);
        await writer.appendRow(row);
      }
      await writer.close();
      passThrough.end();
    } catch (error) {
      passThrough.destroy(error as Error);
    }
  })();

  return Readable.toWeb(passThrough) as ReadableStream;
};

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const workspaceId =
    session.user.workspaceId ?? (await getActiveWorkspaceId(session.user.id));

  const body = await request.json();
  const payload = generatorRequestSchema.parse(body);

  const fileName = payload.fileName ?? `dataset-${Date.now()}.${payload.format}`;

  let reserved = false;
  try {
    await reserveRowsForGeneration(workspaceId, payload.rowCount);
    reserved = true;

    if (payload.format === "parquet") {
      const stream = await streamParquet(payload);
      return new NextResponse(stream, {
        headers: {
          "Content-Type": CONTENT_TYPES.parquet,
          "Cache-Control": "no-store",
          "Content-Disposition": `attachment; filename="${fileName}"`,
        },
      });
    }

    const stream = streamTextFormats(payload);

    return new NextResponse(stream, {
      headers: {
        "Content-Type": CONTENT_TYPES[payload.format],
        "Cache-Control": "no-store",
        "Transfer-Encoding": "chunked",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (error) {
    if (reserved) {
      await releaseReservedRows(workspaceId, payload.rowCount);
    }
    const message = error instanceof Error ? error.message : "Falha ao gerar dataset";
    const status = message.includes("limite") ? 429 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}

