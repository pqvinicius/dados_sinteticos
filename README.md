## Synther Studio

Plataforma completa para geração de dados sintéticos moderna (estilo Mockaroo/Faker UI) construída com Next.js 14 (App Router), Tailwind CSS v4, shadcn/ui, Prisma + SQLite e Faker.js.

### Principais recursos

- Construtor visual de esquemas com autocomplete, duplicação e remoção de colunas.
- Tipos brasileiros (CPF, CNPJ, telefone, endereço, texto longo) + tipos clássicos (string, integer, float, uuid, boolean, categoria custom).
- Geração em streaming via API Routes (`ReadableStream` + `ParquetWriter`) com exportação CSV/JSON/Parquet.
- Preview instantâneo (até 5k linhas) e downloads de até 1M de registros.
- Presets persistidos em SQLite através do Prisma, com CRUD e templates prontos.
- UI minimalista inspirada em Vercel + TailwindUI com ícones Lucide e shadcn components.
- Testes com Vitest garantindo geração determinística e loops de 1k / 100k / 1M linhas.

### Arquitetura

| Camada        | Implementação                                                                                             |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| UI / Pages    | Next.js App Router (`/`, `/generator`, `/presets`, `/about`) com componentes shadcn + lucide               |
| Estado        | Hooks locais + `sonner` para feedback; query params carregam presets                                      |
| Geração       | `src/lib/data-generator.ts` unifica Faker.js, validadores, conversão CSV e schema Parquet                 |
| APIs          | `app/api/generate` (stream CSV/JSON/Parquet), `app/api/generate/preview`, `app/api/presets`               |
| Persistência  | Prisma + SQLite (`Preset` com schema JSON e tags); repositório em `src/lib/preset-service.ts`             |
| Templates     | `src/lib/templates.ts` traz collections “Clientes, Pedidos, Produtos, Funcionários, Transações”           |
| Testes        | Vitest + TypeScript (`src/lib/__tests__/data-generator.test.ts`) cobrindo seeds, CSV e loops massivos     |

### Como rodar localmente

```bash
npm install
npx prisma migrate dev
npm run dev
```

A aplicação ficará disponível em `http://localhost:3000`.

#### Variáveis de ambiente

Crie um arquivo `.env` (já ignorado) com:

```
DATABASE_URL="file:./dev.db"
NEXTAUTH_SECRET="sua-chave"
GOOGLE_CLIENT_ID="..."
GOOGLE_CLIENT_SECRET="..."
GITHUB_ID="..."
GITHUB_SECRET="..."
```

Sem as credenciais OAuth os botões de login continuarão visíveis, mas exibirão erro.

### Testes

```bash
npm test
```

Os testes executam cenários de 1k / 100k / 1M linhas para validar performance e streaming, além de cobrir serialização CSV e schemas Parquet.

### Preparar banco

```bash
npx prisma migrate dev   # aplica migrações
npx prisma studio        # (opcional) UI para presets
```

### API standalone (v1)

As rotas REST podem ser consumidas sem a UI:

| Método | Rota                              | Descrição                               |
| ------ | --------------------------------- | --------------------------------------- |
| POST   | `/api/v1/generate`                | Streaming CSV/JSON/Parquet              |
| POST   | `/api/v1/generate/preview`        | Preview rápido (até 5k linhas)          |
| GET    | `/api/v1/presets`                 | Lista templates built-in e do usuário   |
| POST   | `/api/v1/presets`                 | Cria preset autenticado                 |
| GET    | `/api/v1/presets/:id`             | Recupera preset do usuário autenticado  |
| PATCH  | `/api/v1/presets/:id`             | Atualiza preset autenticado             |
| DELETE | `/api/v1/presets/:id`             | Remove preset autenticado               |

Envie os mesmos payloads descritos nos componentes front-end (ver `src/lib/schema.ts`).

### Deploy na Vercel

1. Crie um novo projeto apontando para este repositório.
2. Configure a variável `DATABASE_URL` (SQLite hospedado via Vercel Blob ou outro provider suportado).
3. Adicione `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID/SECRET`, `GITHUB_ID/SECRET`.
3. Execute `npx prisma migrate deploy` no hook de build (opcional: `postinstall`).
4. Habilite o runtime Node.js (já padrão) para as rotas de API com streaming/parquet.

### Destaques da versão atual

- **Autenticação opcional** com NextAuth (Google e GitHub) e limitação de presets por usuário (Prisma Adapter).
- **Multi-tenant real**: cada usuário tem um ou mais workspaces com plano (Free/Pro/Enterprise), presets e quotas isolados.
- **Download realmente em streaming** no navegador: usa File System Access API quando disponível e fallback para blobs.
- **Navegação mobile-first** com menu compacto, botões responsivos e cards reajustados em todas as páginas.
- **API v1** dedicada para integrações externas reaproveitando a mesma engine (`/api/v1/*`).

### Workspaces & SaaS

- Toda conta recebe automaticamente um workspace Free (`WorkspaceSwitcher` no header permite alternar/criar novos).
- APIs `/api/workspaces` (GET/POST) e `/api/workspaces/switch` permitem expor o multi-tenant para clientes externos.
- `PresetService` e rotas de geração agora exigem `workspaceId`, garantindo isolamento total.
- Fácil evoluir para planos pagos (Stripe) adicionando quotas por workspace e webhooks de assinatura.

### Planos, quotas e Stripe-ready

- O modelo `Workspace` possui campos como `plan`, `maxPresets`, `maxRowsPerRun`, `dailyRowsLimit`, `rowsUsedToday` e `rowsResetAt`.
- Os limites são aplicados automaticamente: criação de preset consulta o teto e o endpoint `/api/generate` reserva linhas antes de transmitir (retornando `429` em caso de estouro).
- Campos `stripeCustomerId`, `stripeSubscriptionId`, `stripePriceId` e `stripeStatus` já preparam a integração com Stripe Billing.
- Arquivo `src/lib/workspace-plan.ts` define os limites para FREE/PRO/ENTERPRISE e `workspace-limits.ts` centraliza as verificações/consumos.

### Melhorias futuras sugeridas

- Sumarização/auto-complete de esquemas via IA generativa.
- Exportação incremental para data lakes (S3/GCS) com autenticação temporal.
- CLI standalone para uso em pipelines CI/CD.
- Layout mobile com drag & drop de colunas e reorganização em gestos.
