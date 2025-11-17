import type { Metadata } from "next";
import { SignInButtons } from "@/components/auth/sign-in-buttons";

export const metadata: Metadata = {
  title: "Entrar | Synther Studio",
};

export default function SignInPage() {
  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-md flex-col justify-center gap-6 px-4 py-16">
      <div>
        <h1 className="text-3xl font-semibold">Acesse sua conta</h1>
        <p className="text-muted-foreground">Sincronize presets entre dispositivos.</p>
      </div>
      <SignInButtons />
      <p className="text-xs text-muted-foreground">
        Ao continuar você concorda em usar dados sintéticos apenas para fins legítimos e respeitar a LGPD.
      </p>
    </div>
  );
}

