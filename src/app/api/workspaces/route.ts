import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { getCurrentSession } from "@/lib/get-session";
import { createWorkspace, listUserWorkspaces } from "@/lib/workspace";

export const runtime = "nodejs";

const createWorkspaceSchema = z.object({
  name: z.string().min(3),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const workspaces = await listUserWorkspaces(session.user.id);
  return NextResponse.json(workspaces);
}

export async function POST(request: NextRequest) {
  const session = await getCurrentSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  }

  const body = await request.json();
  const payload = createWorkspaceSchema.parse(body);
  const workspace = await createWorkspace(
    { id: session.user.id, name: session.user.name },
    payload.name,
  );

  return NextResponse.json(workspace, { status: 201 });
}

