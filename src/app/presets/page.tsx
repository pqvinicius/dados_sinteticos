import type { Metadata } from "next";

import { PresetsShell } from "@/components/presets/presets-shell";

export const metadata: Metadata = {
  title: "Presets | Synther Studio",
  description: "Salve, renomeie e carregue esquemas de dados sintéticos.",
};

export default function PresetsPage() {
  return <PresetsShell />;
}

