import type { Metadata } from "next";

import { GeneratorShell } from "@/components/generator/generator-shell";

export const metadata: Metadata = {
  title: "Gerador de dados | Synther Studio",
  description: "Defina esquemas e exporte dados sintéticos com streaming.",
};

export default function GeneratorPage() {
  return <GeneratorShell />;
}

