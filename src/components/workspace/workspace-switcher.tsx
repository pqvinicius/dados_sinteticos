"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronsUpDown, Loader2, PlusCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type WorkspaceItem = {
  id: string;
  name: string;
  slug: string;
  role: string;
  plan: string;
  isActive: boolean;
};

export function WorkspaceSwitcher() {
  const { data: session } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [workspaces, setWorkspaces] = useState<WorkspaceItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);

  const fetchWorkspaces = useCallback(async () => {
    if (!session?.user?.id) return;
    setLoading(true);
    try {
      const response = await fetch("/api/workspaces");
      if (!response.ok) throw new Error("Não foi possível carregar workspaces");
      const data = (await response.json()) as WorkspaceItem[];
      setWorkspaces(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao listar workspaces");
    } finally {
      setLoading(false);
    }
  }, [session?.user?.id]);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  if (!session?.user) {
    return null;
  }

  const current =
    workspaces.find((workspace) => workspace.isActive) ??
    workspaces.find((workspace) => workspace.id === session.user.workspaceId);

  const handleSwitch = async (workspaceId: string) => {
    setSwitching(workspaceId);
    try {
      const response = await fetch("/api/workspaces/switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId }),
      });
      if (!response.ok) throw new Error("Não foi possível alternar de workspace");
      setOpen(false);
      toast.success("Workspace atualizado");
      router.refresh();
      await fetchWorkspaces();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao alternar workspace");
    } finally {
      setSwitching(null);
    }
  };

  const handleCreate = async () => {
    const name = prompt("Nome do novo workspace");
    if (!name) return;
    try {
      const response = await fetch("/api/workspaces", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) throw new Error("Erro ao criar workspace");
      toast.success("Workspace criado");
      setOpen(false);
      router.refresh();
      await fetchWorkspaces();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível criar workspace");
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-[180px] justify-between"
        >
          <span className="truncate text-sm">
            {current ? current.name : "Selecionar workspace"}
          </span>
          {loading ? (
            <Loader2 className="size-3.5 animate-spin" />
          ) : (
            <ChevronsUpDown className="size-3.5 shrink-0 text-muted-foreground" />
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-0">
        <Command>
          <CommandInput placeholder="Buscar workspace..." />
          <CommandList>
            <CommandEmpty>Nenhum workspace encontrado.</CommandEmpty>
            <CommandGroup heading="Disponíveis">
              {workspaces.map((workspace) => (
                <CommandItem
                  key={workspace.id}
                  value={workspace.id}
                  onSelect={() => handleSwitch(workspace.id)}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="truncate">{workspace.name}</span>
                    {switching === workspace.id && (
                      <Loader2 className="size-3 animate-spin text-muted-foreground" />
                    )}
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
          <CommandSeparator />
          <button
            type="button"
            className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-primary hover:bg-muted"
            onClick={handleCreate}
          >
            <PlusCircle className="size-4" />
            Criar workspace
          </button>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

