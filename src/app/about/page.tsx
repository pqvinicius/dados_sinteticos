import type { Metadata } from "next";
import { Check, Cpu, Globe, LineChart, Shield, Zap } from "lucide-react";

import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

export const metadata: Metadata = {
  title: "Sobre o projeto | Synther Studio",
  description: "Descubra como dados sintéticos aceleram produtos digitais.",
};

const highlights = [
  {
    icon: <Shield className="size-5 text-primary" />,
    title: "Privacidade garantida",
    description: "Zero dependência de bases reais. Seeds garantem auditoria e repetibilidade.",
  },
  {
    icon: <Zap className="size-5 text-primary" />,
    title: "Velocidade moderna",
    description: "Next.js 14, App Router e streaming com ReadableStream nativo.",
  },
  {
    icon: <Cpu className="size-5 text-primary" />,
    title: "Pronto para IA",
    description: "Esquemas com texto longo e categorias ideais para modelos generativos.",
  },
  {
    icon: <LineChart className="size-5 text-primary" />,
    title: "Confiável para BI",
    description: "Exportações em Parquet via parquetjs-lite para data lakes.",
  },
  {
    icon: <Globe className="size-5 text-primary" />,
    title: "Local-first",
    description: "Prisma + SQLite garantem persistência leve sem configurar infra.",
  },
];

const useCases = [
  "Testes de integrações críticas com dados brasileiros válidos (CPF/CNPJ).",
  "Treinamento de times comerciais com cadastros realistas, sem expor clientes.",
  "Validação de pipelines de dados antes da chegada do ambiente produtivo.",
  "Demonstrações públicas (feiras, pitchs, vendas) sem risco de LGPD.",
  "Alimentar protótipos de IA generativa com colunas específicas.",
];

export default function AboutPage() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 px-4 py-16">
      <section className="space-y-4">
        <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">Sobre</p>
        <h1 className="text-4xl font-semibold leading-tight">Por que investir em dados sintéticos?</h1>
        <p className="text-lg text-muted-foreground">
          Dados sintéticos liberam squads para testar hipóteses com segurança, mantendo padrões de qualidade próximos ao
          ambiente produtivo. Synther Studio nasceu para times que precisam de agilidade e governança.
        </p>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {highlights.map((item) => (
          <Card key={item.title} className="border-border/60">
            <CardHeader className="flex flex-row items-center gap-3">
              {item.icon}
              <div>
                <CardTitle>{item.title}</CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </div>
            </CardHeader>
          </Card>
        ))}
      </section>

      <Separator />

      <section className="space-y-4">
        <h2 className="text-2xl font-semibold">Casos de uso reais</h2>
        <div className="grid gap-3">
          {useCases.map((item) => (
            <div key={item} className="flex gap-3 text-sm text-muted-foreground">
              <Check className="size-4 text-primary" />
              <span>{item}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

