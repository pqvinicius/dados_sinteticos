"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2, Pencil, Trash } from "lucide-react";
import { toast } from "sonner";
import { signIn, useSession } from "next-auth/react";

import type { PresetDTO, SchemaPreset } from "@/lib/schema";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { suggestedPresets } from "@/lib/templates";

type PresetResponse = {
  builtIn: SchemaPreset[];
  custom: PresetDTO[];
};

export function PresetsShell() {
  const { data: session } = useSession();
  const [data, setData] = useState<PresetResponse>({ builtIn: suggestedPresets, custom: [] });
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<PresetDTO | null>(null);
  const [newName, setNewName] = useState("");
  const isAuthenticated = Boolean(session?.user);

  const fetchPresets = useCallback(() => {
    setLoading(true);
    fetch("/api/presets")
      .then((response) => response.json())
      .then((payload) => setData(payload))
      .catch(() => toast.error("Não foi possível carregar os presets"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    fetchPresets();
  }, [fetchPresets, isAuthenticated, session?.user?.workspaceId]);

  const requireAuth = () => {
    if (!isAuthenticated) {
      toast.error("Entre para gerenciar seus presets");
      signIn(undefined, { callbackUrl: "/presets" });
      return false;
    }
    return true;
  };

  const handleDelete = async (id: string) => {
    if (!requireAuth()) return;
    if (!confirm("Deseja excluir este preset?")) return;
    try {
      const response = await fetch(`/api/presets/${id}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Erro ao excluir");
      toast.success("Preset removido");
      fetchPresets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir");
    }
  };

  const handleRename = async () => {
    if (!editing) return;
    if (!requireAuth()) {
      setEditing(null);
      return;
    }

    try {
      const response = await fetch(`/api/presets/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName }),
      });
      if (!response.ok) throw new Error("Falha ao renomear");
      toast.success("Preset atualizado");
      setEditing(null);
      fetchPresets();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao renomear");
    }
  };

  const renderCard = (preset: SchemaPreset | PresetDTO, isBuiltIn = false) => (
    <Card key={preset.id} className="border border-border/60">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>{preset.name}</span>
          {!isBuiltIn && (
            <div className="flex gap-2">
              <Button
                size="icon"
                variant="ghost"
                onClick={() => {
                  setEditing(preset as PresetDTO);
                  setNewName(preset.name);
                }}
              >
                <Pencil className="size-4" />
              </Button>
              <Button size="icon" variant="ghost" onClick={() => handleDelete(preset.id)}>
                <Trash className="size-4 text-destructive" />
              </Button>
            </div>
          )}
        </CardTitle>
        <CardDescription>{preset.description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {"tags" in preset && preset.tags && preset.tags.length > 0
            ? preset.tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))
            : preset.columns.slice(0, 3).map((column) => (
                <Badge key={column.id} variant="outline">
                  {column.name}
                </Badge>
              ))}
        </div>
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>{preset.columns.length} colunas</span>
          <Link className="inline-flex items-center gap-1 text-primary" href={`/generator?preset=${preset.id}`}>
            Abrir no gerador <ArrowRight className="size-3.5" />
          </Link>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-12">
      <header className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Presets</p>
        <h1 className="text-3xl font-semibold">Esquemas prontos para reutilizar</h1>
        <p className="text-muted-foreground">
          Salve suas colunas favoritas em SQLite via Prisma e carregue em qualquer ambiente.
        </p>
      </header>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Sugestões do estúdio</h2>
          <span className="text-sm text-muted-foreground">{data.builtIn.length} templates</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">{data.builtIn.map((preset) => renderCard(preset, true))}</div>
      </section>

      <Separator />

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Meus presets</h2>
          {loading && <Loader2 className="size-4 animate-spin" />}
        </div>
        {!isAuthenticated ? (
          <Card>
            <CardContent className="flex flex-col gap-4 p-6 text-sm text-muted-foreground">
              Você precisa entrar para salvar presets personalizados.
              <Button variant="outline" className="w-fit" onClick={() => signIn(undefined, { callbackUrl: "/presets" })}>
                Entrar agora
              </Button>
            </CardContent>
          </Card>
        ) : data.custom.length === 0 ? (
          <Card>
            <CardContent className="flex h-32 items-center justify-center text-muted-foreground">
              Nenhum preset salvo ainda. Gere um esquema e salve no gerador.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">{data.custom.map((preset) => renderCard(preset))}</div>
        )}
      </section>

      <Dialog open={Boolean(editing)} onOpenChange={() => setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Renomear preset</DialogTitle>
          </DialogHeader>
          <Input value={newName} onChange={(event) => setNewName(event.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>
              Cancelar
            </Button>
            <Button onClick={handleRename}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

