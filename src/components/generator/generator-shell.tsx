"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Copy,
  Download,
  Loader2,
  MoreVertical,
  Plus,
  LogIn,
  RefreshCw,
  Save,
  Trash,
} from "lucide-react";
import { toast } from "sonner";
import { signIn, useSession } from "next-auth/react";

import { columnTypes, defaultColumn, type ColumnDefinition, type ColumnType } from "@/lib/schema";
import { suggestedPresets } from "@/lib/templates";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Switch } from "@/components/ui/switch";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";

type Format = "csv" | "json" | "parquet";

const formatLabels: Record<Format, string> = {
  csv: "Baixar CSV",
  json: "Baixar JSON",
  parquet: "Baixar Parquet",
};

type FileSystemWritableFileStream = {
  write(data: BufferSource | Blob | string): Promise<void>;
  close(): Promise<void>;
};

type FileSystemFileHandle = {
  createWritable(): Promise<FileSystemWritableFileStream>;
};

type SaveFilePicker = (options: { suggestedName?: string }) => Promise<FileSystemFileHandle>;

const getSaveFilePicker = (): SaveFilePicker | null => {
  if (typeof window === "undefined") return null;
  return (window as typeof window & { showSaveFilePicker?: SaveFilePicker }).showSaveFilePicker ?? null;
};

const streamResponseToFile = async (response: Response, fileName: string) => {
  const savePicker = getSaveFilePicker();
  if (savePicker && response.body) {
    const fileHandle = await savePicker({ suggestedName: fileName });
    const writable = await fileHandle.createWritable();
    const reader = response.body.getReader();
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        await writable.write(value);
      }
    }
    await writable.close();
    return;
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
};

export function GeneratorShell() {
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [columns, setColumns] = useState<ColumnDefinition[]>([defaultColumn()]);
  const [rowCount, setRowCount] = useState(10_000);
  const [seed, setSeed] = useState<number | undefined>(undefined);
  const [fileName, setFileName] = useState("dados-sinteticos");
  const [isPreviewLoading, setPreviewLoading] = useState(false);
  const [previewRows, setPreviewRows] = useState<Record<string, unknown>[]>([]);
  const [downloadFormat, setDownloadFormat] = useState<Format>("csv");
  const [downloading, setDownloading] = useState<Format | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [presetName, setPresetName] = useState("");
  const [presetDescription, setPresetDescription] = useState("");
  const [isSavingPreset, setSavingPreset] = useState(false);
  const isAuthenticated = Boolean(session?.user);

  const isSchemaValid = useMemo(() => columns.every((column) => column.name.trim().length > 0), [columns]);

  const headers = useMemo(
    () => (previewRows[0] ? Object.keys(previewRows[0]) : columns.map((column) => column.name)),
    [previewRows, columns],
  );

  const applyPreset = useCallback(
    (presetId: string) => {
      const preset = suggestedPresets.find((item) => item.id === presetId);
      if (preset) {
        setColumns(preset.columns);
        toast.success(`Preset ${preset.name} carregado`);
        return;
      }

      if (!isAuthenticated) {
        toast.error("Faça login para carregar este preset");
        return;
      }

      fetch(`/api/presets/${presetId}`)
        .then((res) => {
          if (!res.ok) throw new Error("Preset não encontrado");
          return res.json();
        })
        .then((payload) => {
          setColumns(payload.schema);
          toast.success(`Preset ${payload.name} carregado`);
        })
        .catch((error) => toast.error(error.message));
    },
    [isAuthenticated],
  );

  useEffect(() => {
    const presetFromUrl = searchParams.get("preset");
    if (presetFromUrl) {
      applyPreset(presetFromUrl);
    }
  }, [searchParams, applyPreset]);

  const updateColumn = (id: string, patch: Partial<ColumnDefinition>) => {
    setColumns((current) => current.map((column) => (column.id === id ? { ...column, ...patch } : column)));
  };

  const updateOptions = (id: string, options: ColumnDefinition["options"]) => {
    setColumns((current) =>
      current.map((column) => (column.id === id ? { ...column, options: { ...column.options, ...options } } : column)),
    );
  };

  const duplicateColumn = (id: string) => {
    setColumns((current) => {
      const column = current.find((col) => col.id === id);
      if (!column) return current;
      const copy: ColumnDefinition = {
        ...column,
        id: crypto.randomUUID(),
        name: `${column.name}_copy`,
      };
      const index = current.findIndex((col) => col.id === id);
      const next = [...current];
      next.splice(index + 1, 0, copy);
      return next;
    });
    toast.info("Coluna duplicada");
  };

  const removeColumn = (id: string) => {
    setColumns((current) => current.filter((column) => column.id !== id));
  };

  const handlePreview = async () => {
    setPreviewLoading(true);
    try {
      const response = await fetch("/api/generate/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schema: columns,
          rowCount: Math.min(500, rowCount),
          seed,
          format: downloadFormat,
        }),
      });
      if (!response.ok) throw new Error("Erro ao gerar preview");
      const payload = await response.json();
      setPreviewRows(payload.preview);
      toast.success("Preview atualizado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao gerar preview");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleDownload = async (format: Format) => {
    setDownloading(format);
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schema: columns,
          rowCount,
          seed,
          format,
          fileName: `${fileName || "dataset"}.${format}`,
        }),
      });

      if (!response.ok) {
        throw new Error("Não foi possível iniciar o download");
      }

      await streamResponseToFile(response, `${fileName || "dataset"}.${format}`);
      toast.success("Download iniciado");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Falha ao exportar dataset");
    } finally {
      setDownloading(null);
    }
  };

  const handleSavePreset = async () => {
    if (!isAuthenticated) {
      signIn(undefined, { callbackUrl: "/generator" });
      return;
    }
    if (!presetName.trim()) {
      toast.error("Informe um nome para o preset");
      return;
    }
    setSavingPreset(true);
    try {
      const response = await fetch("/api/presets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: presetName,
          description: presetDescription,
          schema: columns,
        }),
      });
      if (!response.ok) throw new Error("Não conseguimos salvar o preset");
      toast.success("Preset salvo");
      setSaveDialogOpen(false);
      setPresetName("");
      setPresetDescription("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erro ao salvar preset");
    } finally {
      setSavingPreset(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Gerador em tempo real</p>
          <h1 className="text-3xl font-semibold">Monte o esquema e exporte agora</h1>
          <p className="text-muted-foreground">
            Autocomplete de tipos, duplicação instantânea e preview com até 5.000 linhas.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button variant="outline" onClick={() => setColumns((cols) => [...cols, defaultColumn()])}>
            <Plus className="mr-2 size-4" />
            Adicionar coluna
          </Button>
          {isAuthenticated ? (
            <Dialog open={saveDialogOpen} onOpenChange={setSaveDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="default">
                  <Save className="mr-2 size-4" />
                  Salvar preset
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Salvar esquema como preset</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label>Nome</Label>
                    <Input value={presetName} onChange={(event) => setPresetName(event.target.value)} />
                  </div>
                  <div>
                    <Label>Descrição</Label>
                    <Textarea
                      value={presetDescription}
                      onChange={(event) => setPresetDescription(event.target.value)}
                      rows={3}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setSaveDialogOpen(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSavePreset} disabled={isSavingPreset}>
                    {isSavingPreset && <Loader2 className="mr-2 size-4 animate-spin" />}
                    Salvar
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : (
            <Button variant="default" onClick={() => signIn(undefined, { callbackUrl: "/generator" })}>
              <LogIn className="mr-2 size-4" />
              Entrar para salvar
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {suggestedPresets.map((preset) => (
          <Button key={preset.id} variant="secondary" size="sm" onClick={() => applyPreset(preset.id)}>
            {preset.name}
          </Button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[2fr,1fr]">
        <Card className="border-border/70">
          <CardHeader>
            <CardTitle>Esquema</CardTitle>
            <CardDescription>Use tipos com autocomplete e configure ranges.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {columns.map((column) => (
              <ColumnCard
                key={column.id}
                column={column}
                onChange={updateColumn}
                onOptionsChange={updateOptions}
                onDuplicate={duplicateColumn}
                onRemove={removeColumn}
              />
            ))}
          </CardContent>
        </Card>

        <Card className="border-border/70">
          <CardHeader>
            <CardTitle>Execução</CardTitle>
            <CardDescription>Controle volume, seed e downloads.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Quantidade de linhas</Label>
              <Input
                type="number"
                min={1}
                max={1_000_000}
                value={rowCount}
              onChange={(event) => {
                const nextValue = Number(event.target.value);
                setRowCount(Number.isNaN(nextValue) ? 0 : nextValue);
              }}
              />
              <p className="text-xs text-muted-foreground">Streaming suportado até 1M linhas.</p>
            </div>

            <div className="space-y-2">
              <Label>Semente (opcional)</Label>
              <Input
                type="number"
                placeholder="Ex: 42"
                value={seed ?? ""}
                onChange={(event) => setSeed(event.target.value ? Number(event.target.value) : undefined)}
              />
            </div>

            <div className="space-y-2">
              <Label>Nome do arquivo</Label>
              <Input value={fileName} onChange={(event) => setFileName(event.target.value)} />
            </div>

            <div className="rounded-xl border border-dashed border-border/60 p-4">
              <p className="text-sm font-semibold">Streaming ativo</p>
              <p className="text-xs text-muted-foreground">
                A API envia dados chunk a chunk. Downloads usam Response.body para evitar bloqueios.
              </p>
            </div>

            <div className="flex flex-col gap-3">
              {(Object.keys(formatLabels) as Format[]).map((format) => (
                <Button
                  key={format}
                  variant={format === "parquet" ? "outline" : "default"}
                  className="justify-between"
                  disabled={!isSchemaValid || downloading === format}
                  onClick={() => {
                    setDownloadFormat(format);
                    handleDownload(format);
                  }}
                >
                  <span className="flex items-center gap-2">
                    {downloading === format ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Download className="size-4" />
                    )}
                    {formatLabels[format]}
                  </span>
                  <ArrowRight className="size-4" />
                </Button>
              ))}
            </div>

            <Button
              variant="ghost"
              className="w-full"
              disabled={!isSchemaValid || isPreviewLoading}
              onClick={handlePreview}
            >
              {isPreviewLoading ? <Loader2 className="mr-2 size-4 animate-spin" /> : <RefreshCw className="mr-2 size-4" />}
              Atualizar preview
            </Button>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/70">
        <CardHeader>
          <CardTitle>Preview</CardTitle>
          <CardDescription>Primeiras {previewRows.length || 0} linhas</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {previewRows.length ? (
            <Table>
              <TableHeader>
                <TableRow>
                  {headers.map((header) => (
                    <TableHead key={header}>{header}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewRows.slice(0, 25).map((row, index) => (
                  <TableRow key={index}>
                    {headers.map((header) => (
                      <TableCell key={header}>
                        <span className="font-mono text-xs">{String(row[header] ?? "")}</span>
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="flex h-32 flex-col items-center justify-center text-sm text-muted-foreground">
              Nenhum preview ainda. Gere um preview para validar as colunas.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

type ColumnCardProps = {
  column: ColumnDefinition;
  onChange: (id: string, patch: Partial<ColumnDefinition>) => void;
  onOptionsChange: (id: string, patch: ColumnDefinition["options"]) => void;
  onDuplicate: (id: string) => void;
  onRemove: (id: string) => void;
};

function ColumnCard({ column, onChange, onOptionsChange, onDuplicate, onRemove }: ColumnCardProps) {
  return (
    <Card className="border border-border/60">
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center gap-2">
          <div className="flex-1 space-y-2">
            <Label>Nome da coluna</Label>
            <Input value={column.name} onChange={(event) => onChange(column.id, { name: event.target.value })} />
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost">
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onDuplicate(column.id)}>
                <Copy className="mr-2 size-4" /> Duplicar
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => onRemove(column.id)} className="text-destructive">
                <Trash className="mr-2 size-4" /> Remover
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="space-y-2">
          <Label>Tipo de dado</Label>
          <TypeSelect
            value={column.type}
            onChange={(type) => {
              onChange(column.id, { type });
            }}
          />
        </div>

        <ColumnOptions column={column} onOptionsChange={onOptionsChange} />
      </CardContent>
    </Card>
  );
}

type TypeSelectProps = {
  value: ColumnType;
  onChange: (value: ColumnType) => void;
};

function TypeSelect({ value, onChange }: TypeSelectProps) {
  const [open, setOpen] = useState(false);
  const current = columnTypes.find((type) => type.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" className="w-full justify-between">
          {current ? (
            <>
              <span>
                {current.label} <span className="block text-xs text-muted-foreground">{current.description}</span>
              </span>
            </>
          ) : (
            "Selecionar tipo"
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0">
        <Command>
          <CommandInput placeholder="Buscar tipo..." />
          <CommandList>
            <CommandEmpty>Nenhum tipo encontrado.</CommandEmpty>
            <CommandGroup>
              {columnTypes.map((type) => (
                <CommandItem
                  key={type.value}
                  value={type.value}
                  onSelect={(currentValue) => {
                    onChange(currentValue as ColumnType);
                    setOpen(false);
                  }}
                >
                  <Badge variant={value === type.value ? "default" : "outline"}>{type.label}</Badge>
                  <span className="ml-2 text-xs text-muted-foreground">{type.description}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

type ColumnOptionsProps = {
  column: ColumnDefinition;
  onOptionsChange: (id: string, patch: ColumnDefinition["options"]) => void;
};

function ColumnOptions({ column, onOptionsChange }: ColumnOptionsProps) {
  const opts = column.options ?? {};

  if (["integer", "float"].includes(column.type)) {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label>Min</Label>
          <Input
            type="number"
            value={opts.min ?? ""}
            onChange={(event) =>
              onOptionsChange(column.id, {
                min: event.target.value === "" ? undefined : Number(event.target.value),
              })
            }
          />
        </div>
        <div>
          <Label>Max</Label>
          <Input
            type="number"
            value={opts.max ?? ""}
            onChange={(event) =>
              onOptionsChange(column.id, {
                max: event.target.value === "" ? undefined : Number(event.target.value),
              })
            }
          />
        </div>
        {column.type === "float" && (
          <div>
            <Label>Decimais</Label>
            <Input
              type="number"
              value={opts.decimals ?? 2}
              onChange={(event) =>
                onOptionsChange(column.id, {
                  decimals: event.target.value === "" ? undefined : Number(event.target.value),
                })
              }
            />
          </div>
        )}
      </div>
    );
  }

  if (column.type === "data") {
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        <div>
          <Label>Início</Label>
          <Input
            type="date"
            value={opts.dateStart?.slice(0, 10) ?? ""}
            onChange={(event) =>
              onOptionsChange(column.id, {
                dateStart: event.target.value ? new Date(event.target.value).toISOString() : undefined,
              })
            }
          />
        </div>
        <div>
          <Label>Fim</Label>
          <Input
            type="date"
            value={opts.dateEnd?.slice(0, 10) ?? ""}
            onChange={(event) =>
              onOptionsChange(column.id, {
                dateEnd: event.target.value ? new Date(event.target.value).toISOString() : undefined,
              })
            }
          />
        </div>
      </div>
    );
  }

  if (column.type === "categoria") {
    return (
      <div className="space-y-2">
        <Label>Opções (uma por linha)</Label>
        <Textarea
          rows={3}
          value={(opts.categories ?? []).join("\n")}
          onChange={(event) => onOptionsChange(column.id, { categories: event.target.value.split("\n").filter(Boolean) })}
        />
      </div>
    );
  }

  if (["string", "texto_longo"].includes(column.type)) {
    return (
      <div className="flex items-center justify-between">
        <div>
          <Label>Variar tamanho</Label>
          <p className="text-xs text-muted-foreground">Limite de palavras</p>
        </div>
        <Input
          type="number"
          className="w-24"
          value={opts.maxWords ?? 5}
          onChange={(event) =>
            onOptionsChange(column.id, { maxWords: event.target.value === "" ? undefined : Number(event.target.value) })
          }
        />
      </div>
    );
  }

  if (column.type === "boolean") {
    return (
      <div className="flex items-center justify-between">
        <div>
          <Label>Permitir nulos?</Label>
          <p className="text-xs text-muted-foreground">25% dos registros podem ser vazios.</p>
        </div>
        <Switch
          checked={Boolean(opts.nullable)}
          onCheckedChange={(checked) => onOptionsChange(column.id, { nullable: checked })}
        />
      </div>
    );
  }

  return null;
}

