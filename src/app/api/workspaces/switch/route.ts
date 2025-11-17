import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/lib/get-session";
import { switchActiveWorkspace } from "@/lib/workspace";

export const runtime = "nodejs";

const switchSchema = z.object({
  workspaceId: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = await request.json();
  const payload = switchSchema.parse(body);

  await switchActiveWorkspace(session.user.id, payload.workspaceId);

  return NextResponse.json({ ok: true });
}

