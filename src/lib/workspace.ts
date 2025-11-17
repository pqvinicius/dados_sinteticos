import { WorkspacePlan, WorkspaceRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";
import { slugify } from "@/lib/utils";
import { PLAN_LIMITS } from "@/lib/workspace-plan";

type MinimalUser = {
  id: string;
  name?: string | null;
};

const generateUniqueSlug = async (base: string) => {
  const normalized = slugify(base || "workspace");
  let slug = normalized;
  let counter = 1;

  while (true) {
    const exists = await prisma.workspace.findUnique({ where: { slug } });
    if (!exists) {
      return slug;
    }
    slug = `${normalized}-${counter}`;
    counter += 1;
  }
};

const defaultWorkspaceName = (user: MinimalUser) => {
  const firstName = user.name?.split(" ")[0];
  return firstName ? `${firstName}'s Workspace` : "Meu workspace";
};

const planDefaults = (plan: WorkspacePlan = WorkspacePlan.FREE) => ({
  plan,
  ...PLAN_LIMITS[plan],
});

export async function ensureDefaultWorkspace(user: MinimalUser) {
  const existingMembership = await prisma.workspaceMember.findFirst({
    where: { userId: user.id },
    include: { workspace: true, user: true },
  });

  if (existingMembership) {
    if (!existingMembership.user.activeWorkspaceId) {
      await prisma.user.update({
        where: { id: user.id },
        data: { activeWorkspaceId: existingMembership.workspaceId },
      });
    }
    return existingMembership.workspace;
  }

  const workspace = await prisma.workspace.create({
    data: {
      name: defaultWorkspaceName(user),
      slug: await generateUniqueSlug(defaultWorkspaceName(user)),
      ...planDefaults(WorkspacePlan.FREE),
      ownerId: user.id,
      members: {
        create: {
          userId: user.id,
          role: WorkspaceRole.OWNER,
        },
      },
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { activeWorkspaceId: workspace.id },
  });

  return workspace;
}

export async function listUserWorkspaces(userId: string) {
  const memberships = await prisma.workspaceMember.findMany({
    where: { userId },
    include: {
      workspace: true,
      user: true,
    },
    orderBy: {
      workspace: { createdAt: "asc" },
    },
  });

  return memberships.map((membership) => ({
    id: membership.workspace.id,
    name: membership.workspace.name,
    slug: membership.workspace.slug,
    role: membership.role,
    plan: membership.workspace.plan,
    isActive: membership.workspaceId === membership.user.activeWorkspaceId,
  }));
}

export async function switchActiveWorkspace(userId: string, workspaceId: string) {
  const membership = await prisma.workspaceMember.findFirst({
    where: { userId, workspaceId },
  });

  if (!membership) {
    throw new Error("Você não faz parte deste workspace");
  }

  await prisma.user.update({
    where: { id: userId },
    data: { activeWorkspaceId: workspaceId },
  });
}

export async function createWorkspace(user: MinimalUser, name: string, plan: WorkspacePlan = WorkspacePlan.FREE) {
  const workspace = await prisma.workspace.create({
    data: {
      name,
      slug: await generateUniqueSlug(name),
      ...planDefaults(plan),
      ownerId: user.id,
      members: {
        create: {
          userId: user.id,
          role: WorkspaceRole.OWNER,
        },
      },
    },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { activeWorkspaceId: workspace.id },
  });

  return workspace;
}

export async function getActiveWorkspaceId(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { activeWorkspaceId: true },
  });

  if (user?.activeWorkspaceId) {
    return user.activeWorkspaceId;
  }

  const workspace = await ensureDefaultWorkspace({ id: userId });
  return workspace.id;
}

