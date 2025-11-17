"use client";

import { Github, Mail } from "lucide-react";
import { signIn } from "next-auth/react";

import { Button } from "@/components/ui/button";

const providers = [
  { id: "google", label: "Entrar com Google", icon: Mail },
  { id: "github", label: "Entrar com GitHub", icon: Github },
];

export function SignInButtons() {
  return (
    <div className="space-y-3">
      {providers.map((provider) => {
        const Icon = provider.icon;
        return (
          <Button
            key={provider.id}
            variant="outline"
            className="w-full gap-2"
            onClick={() => signIn(provider.id, { callbackUrl: "/generator" })}
          >
            <Icon className="size-4" />
            {provider.label}
          </Button>
        );
      })}
    </div>
  );
}

