import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { PresetService } from "@/lib/preset-service";
import { columnDefinitionSchema } from "@/lib/schema";
import { suggestedPresets } from "@/lib/templates";
import { getCurrentSession } from "@/lib/get-session";
import { getActiveWorkspaceId } from "@/lib/workspace";

export const runtime = "nodejs";

const createPresetSchema = z.object({
  name: z.string().min(3),
  description: z.string().optional(),
  tags: z.array(z.string()).optional(),
  schema: z.array(columnDefinitionSchema).min(1),
});

export async function GET() {
  const session = await getCurrentSession();
  let custom: Awaited<ReturnType<typeof PresetService.list>> = [];
  if (session?.user?.id) {
    const workspaceId =
      session.user.workspaceId ?? (await getActiveWorkspaceId(session.user.id));
    custom = await PresetService.list(workspaceId);
  }

  return NextResponse.json({
    builtIn: suggestedPresets,
    custom,
  });
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = await request.json();
  const payload = createPresetSchema.parse(body);

  const workspaceId =
    session.user.workspaceId ?? (await getActiveWorkspaceId(session.user.id));

  const preset = await PresetService.create(workspaceId, session.user.id, payload);

  return NextResponse.json(preset, { status: 201 });
}

