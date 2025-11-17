import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { PresetService } from "@/lib/preset-service";
import { columnDefinitionSchema } from "@/lib/schema";
import { getCurrentSession } from "@/lib/get-session";
import { getActiveWorkspaceId } from "@/lib/workspace";

export const runtime = "nodejs";

const paramsSchema = z.object({
  id: z.string().min(1),
});

const updateSchema = z
  .object({
    name: z.string().min(3).optional(),
    description: z.string().optional(),
    tags: z.array(z.string()).optional(),
    schema: z.array(columnDefinitionSchema).optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: "Nenhuma alteração enviada",
  });

export async function GET(_: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }
  const { id } = paramsSchema.parse(await context.params);
  const workspaceId =
    session.user.workspaceId ?? (await getActiveWorkspaceId(session.user.id));
  const preset = await PresetService.get(id, workspaceId);
  if (!preset) {
    return NextResponse.json({ error: "Preset não encontrado" }, { status: 404 });
  }
  return NextResponse.json(preset);
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }
  const { id } = paramsSchema.parse(await context.params);
  const body = await request.json();
  const payload = updateSchema.parse(body);

  const workspaceId =
    session.user.workspaceId ?? (await getActiveWorkspaceId(session.user.id));
  const preset = await PresetService.update(id, workspaceId, payload);
  return NextResponse.json(preset);
}

export async function DELETE(_: NextRequest, context: { params: Promise<{ id: string }> }) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }
  const { id } = paramsSchema.parse(await context.params);
  const workspaceId =
    session.user.workspaceId ?? (await getActiveWorkspaceId(session.user.id));
  await PresetService.remove(id, workspaceId);
  return NextResponse.json({ ok: true });
}

