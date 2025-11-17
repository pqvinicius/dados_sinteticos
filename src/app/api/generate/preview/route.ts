import { NextRequest, NextResponse } from "next/server";

import { generateBatch } from "@/lib/data-generator";
import { previewRequestSchema } from "@/lib/schema";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.json();
  const payload = previewRequestSchema.parse(body);

  const rows = generateBatch(payload.schema, payload.rowCount, payload.seed);

  return NextResponse.json({
    preview: rows.slice(0, 100),
    total: rows.length,
  });
}

