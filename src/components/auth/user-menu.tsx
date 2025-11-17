"use client";

import { Loader2, LogIn, LogOut } from "lucide-react";
import { signIn, signOut, useSession } from "next-auth/react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const initials = (name?: string | null) => {
  if (!name) return "SS";
  return name
    .split(" ")
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");
};

export function UserMenu() {
  const { data, status } = useSession();

  if (status === "loading") {
    return (
      <Button variant="ghost" size="icon" aria-label="Carregando sessão">
        <Loader2 className="size-4 animate-spin" />
      </Button>
    );
  }

  if (!data?.user) {
    return (
      <Button variant="outline" size="sm" onClick={() => signIn(undefined, { callbackUrl: "/generator" })}>
        <LogIn className="mr-2 size-4" />
        Entrar
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-2 px-2">
          <Avatar className="size-7">
            <AvatarImage src={data.user.image ?? undefined} alt={data.user.name ?? "Avatar"} />
            <AvatarFallback>{initials(data.user.name)}</AvatarFallback>
          </Avatar>
          <span className="hidden sm:inline-flex max-w-[120px] truncate">{data.user.name ?? data.user.email}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => signOut({ callbackUrl: "/" })}>
          <LogOut className="mr-2 size-4" />
          Sair
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

