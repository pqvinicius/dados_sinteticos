import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/40 bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <p>© {new Date().getFullYear()} Synther Studio. Dados sintéticos em segundos.</p>
        <div className="flex gap-4">
          <Link href="/about" className="transition hover:text-foreground">
            Sobre
          </Link>
          <Link
            href="https://github.com"
            className="transition hover:text-foreground"
            target="_blank"
          >
            GitHub
          </Link>
          <Link
            href="https://vercel.com"
            className="transition hover:text-foreground"
            target="_blank"
          >
            Deploy
          </Link>
        </div>
      </div>
    </footer>
  );
}

