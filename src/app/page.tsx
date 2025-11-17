import Link from "next/link";
import {
  ArrowRight,
  Database,
  Gauge,
  Layers,
  ShieldCheck,
  Sparkles,
  UploadCloud,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { suggestedPresets } from "@/lib/templates";
import { cn } from "@/lib/utils";

const features = [
  {
    icon: <Database className="size-5 text-primary" />,
    title: "Esquemas flexíveis",
    description: "Defina colunas com tipos brasileiros como CPF/CNPJ, datas, texto e categorias customizadas.",
  },
  {
    icon: <Gauge className="size-5 text-primary" />,
    title: "Streaming até 1 milhão de linhas",
    description: "A API envia os dados em chunks para não travar o navegador e permitir integrações server-side.",
  },
  {
    icon: <UploadCloud className="size-5 text-primary" />,
    title: "Exportações inteligentes",
    description: "CSV (PapaParse), JSON e Parquet (parquetjs) prontos para BI, data lake ou testes.",
  },
  {
    icon: <ShieldCheck className="size-5 text-primary" />,
    title: "Privacidade por design",
    description: "Dados 100% sintéticos com seeds opcionais para reprodutibilidade e auditoria.",
  },
];

export default function Home() {
  return (
    <div className="bg-[radial-gradient(circle_at_top,_rgba(99,102,241,0.15),_transparent_60%)]">
      <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-24 text-center">
        <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-border/60 px-4 py-1 text-xs text-muted-foreground">
          <Sparkles className="size-4 text-primary" />
          Vercel + TailwindUI inspired experience
        </div>
        <h1 className="text-balance text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
          Gere dados sintéticos confiáveis em minutos, escale para milhões em segundos
        </h1>
        <p className="mx-auto max-w-2xl text-balance text-lg text-muted-foreground">
          Synther Studio combina Faker.js, streaming nativo do Next.js 14 e presets versionáveis para acelerar testes,
          demos e pipelines de IA. Exportações em CSV, JSON ou Parquet com apenas um clique.
        </p>
        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link href="/generator" className={cn(buttonVariants({ size: "lg" }), "gap-2")}>
            Começar agora <ArrowRight className="size-4" />
          </Link>
          <Link
            href="/presets"
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              "border-dashed text-muted-foreground",
            )}
          >
            Explorar presets
          </Link>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-6xl gap-6 px-4 pb-20 md:grid-cols-2">
        {features.map((feature) => (
          <Card key={feature.title} className="border border-border/60 bg-card/80">
            <CardContent className="flex flex-col gap-4 p-6">
              <div className="flex items-center gap-3">
                {feature.icon}
                <h3 className="text-lg font-semibold">{feature.title}</h3>
              </div>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <section className="bg-muted/30 py-20">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-semibold uppercase tracking-widest text-primary">Workflows</p>
            <h2 className="text-3xl font-semibold">Do esquema ao download em 4 etapas</h2>
            <p className="text-muted-foreground">
              Cards com animações suaves ajudam a navegar por colunas, preview, presets e exportações.
            </p>
          </div>
          <Tabs defaultValue="gerador" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="gerador">Esquema</TabsTrigger>
              <TabsTrigger value="preview">Preview</TabsTrigger>
              <TabsTrigger value="presets">Presets</TabsTrigger>
              <TabsTrigger value="export">Exportação</TabsTrigger>
            </TabsList>
            <TabsContent value="gerador" className="rounded-xl border border-border/60 bg-card/90 p-8">
              <h3 className="text-xl font-semibold">Construtor visual</h3>
              <p className="text-muted-foreground">
                Cards editáveis com autocomplete, duplicação e tipos brasileiros — inclusive CPF/CNPJ.
              </p>
            </TabsContent>
            <TabsContent value="preview" className="rounded-xl border border-border/60 bg-card/90 p-8">
              <h3 className="text-xl font-semibold">Preview instantâneo</h3>
              <p className="text-muted-foreground">
                Gere até 5.000 linhas para validar integridade antes de exportar milhões.
              </p>
            </TabsContent>
            <TabsContent value="presets" className="rounded-xl border border-border/60 bg-card/90 p-8">
              <h3 className="text-xl font-semibold">Presets versionáveis</h3>
              <p className="text-muted-foreground">
                Salve esquemas, renomeie e compartilhe via API de presets persistida no SQLite/Prisma.
              </p>
            </TabsContent>
            <TabsContent value="export" className="rounded-xl border border-border/60 bg-card/90 p-8">
              <h3 className="text-xl font-semibold">Exportação em streaming</h3>
              <p className="text-muted-foreground">
                CSV, JSON ou Parquet com streaming chunked nativo, ideal para pipelines serverless.
              </p>
            </TabsContent>
          </Tabs>
        </div>
      </section>

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-20">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-primary">Sugestões de schema</p>
          <h2 className="text-3xl font-semibold">Templates prontos para disparar</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {suggestedPresets.map((preset) => (
            <Card key={preset.id} className="border border-border/60">
              <CardContent className="flex flex-col gap-4 p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-xl font-semibold">{preset.name}</h3>
                    <p className="text-sm text-muted-foreground">{preset.description}</p>
                  </div>
                  <Layers className="size-5 text-muted-foreground" />
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  {preset.columns.slice(0, 4).map((column) => (
                    <span key={column.id} className="rounded-full border border-border/60 px-3 py-1">
                      {column.name}
                    </span>
                  ))}
                  {preset.columns.length > 4 ? (
                    <span className="rounded-full border border-dashed border-border/60 px-3 py-1">
                      +{preset.columns.length - 4} colunas
                    </span>
                  ) : null}
                </div>
                <Link
                  href={`/generator?preset=${preset.id}`}
                  className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "justify-start gap-2 px-0 text-primary")}
                >
                  Carregar no gerador
                  <ArrowRight className="size-4" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
