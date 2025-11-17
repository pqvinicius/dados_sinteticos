import { prisma } from "./prisma";
import type { ColumnDefinition, PresetDTO } from "./schema";
import { assertPresetCapacity } from "./workspace-limits";

type CreatePresetInput = {
  name: string;
  description?: string;
  tags?: string[];
  schema: ColumnDefinition[];
};

const mapPreset = (preset: {
  id: string;
  name: string;
  description: string | null;
  tags: unknown;
  schema: unknown;
}): PresetDTO => ({
  id: preset.id,
  name: preset.name,
  description: preset.description ?? undefined,
  tags: (preset.tags as string[]) ?? [],
  schema: preset.schema as ColumnDefinition[],
});

export const PresetService = {
  async list(workspaceId: string): Promise<PresetDTO[]> {
    const presets = await prisma.preset.findMany({
      where: { workspaceId },
      orderBy: { updatedAt: "desc" },
    });

    return presets.map(mapPreset);
  },

  async get(id: string, workspaceId: string): Promise<PresetDTO | null> {
    const preset = await prisma.preset.findFirst({ where: { id, workspaceId } });
    if (!preset) return null;

    return mapPreset(preset);
  },

  async create(workspaceId: string, userId: string, input: CreatePresetInput): Promise<PresetDTO> {
    await assertPresetCapacity(workspaceId);
    const preset = await prisma.preset.create({
      data: {
        name: input.name,
        description: input.description,
        schema: input.schema,
        tags: input.tags ?? [],
        workspaceId,
        createdById: userId,
      },
    });

    return mapPreset(preset);
  },

  async update(id: string, workspaceId: string, data: Partial<CreatePresetInput>) {
    const existing = await prisma.preset.findFirst({ where: { id, workspaceId } });
    if (!existing) {
      throw new Error("Preset não encontrado");
    }
    const preset = await prisma.preset.update({
      where: { id },
      data,
    });

    return mapPreset(preset);
  },

  async remove(id: string, workspaceId: string) {
    const deleted = await prisma.preset.deleteMany({ where: { id, workspaceId } });
    if (deleted.count === 0) {
      throw new Error("Preset não encontrado");
    }
  },
};

