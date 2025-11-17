import { WorkspacePlan } from "@prisma/client";

import { prisma } from "@/lib/prisma";

import { PLAN_LIMITS } from "./workspace-plan";

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const normalizeWorkspaceLimits = (plan: WorkspacePlan) => {
  const defaults = PLAN_LIMITS[plan];
  return {
    maxPresets: defaults.maxPresets,
    maxRowsPerRun: defaults.maxRowsPerRun,
    dailyRowsLimit: defaults.dailyRowsLimit,
  };
};

export async function applyPlanLimits(workspaceId: string, plan: WorkspacePlan) {
  const limits = normalizeWorkspaceLimits(plan);
  await prisma.workspace.update({
    where: { id: workspaceId },
    data: limits,
  });
}

export async function assertPresetCapacity(workspaceId: string) {
  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: {
      maxPresets: true,
      plan: true,
    },
  });
  if (!workspace) {
    throw new Error("Workspace não encontrado");
  }

  const total = await prisma.preset.count({ where: { workspaceId } });
  if (total >= workspace.maxPresets) {
    throw new Error("Limite de presets atingido para o plano atual");
  }
}

export async function reserveRowsForGeneration(workspaceId: string, rows: number) {
  const today = startOfToday();

  await prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        id: true,
        plan: true,
        maxRowsPerRun: true,
        dailyRowsLimit: true,
        rowsUsedToday: true,
        rowsResetAt: true,
      },
    });

    if (!workspace) {
      throw new Error("Workspace não encontrado");
    }

    const needsReset = !workspace.rowsResetAt || workspace.rowsResetAt < today;
    const currentRows = needsReset ? 0 : workspace.rowsUsedToday;

    if (rows > workspace.maxRowsPerRun) {
      throw new Error("Quantidade solicitada excede o limite por execução do plano atual");
    }

    if (currentRows + rows > workspace.dailyRowsLimit) {
      throw new Error("Limite diário de linhas atingido. Considere atualizar seu plano.");
    }

    await tx.workspace.update({
      where: { id: workspaceId },
      data: {
        rowsUsedToday: currentRows + rows,
        rowsResetAt: today,
      },
    });
  });
}

export async function releaseReservedRows(workspaceId: string, rows: number) {
  await prisma.$transaction(async (tx) => {
    const workspace = await tx.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        rowsUsedToday: true,
      },
    });

    if (!workspace) return;

    const nextValue = Math.max(workspace.rowsUsedToday - rows, 0);
    await tx.workspace.update({
      where: { id: workspaceId },
      data: { rowsUsedToday: nextValue },
    });
  });
}

