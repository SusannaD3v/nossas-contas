# Nossas Contas (Susanna & Pietrah)

Controle simples e mobile-first de gastos compartilhados, parcelamentos e acertos mensais entre irmãs.

## Stack
- **Next.js (App Router)** + **React** + **TypeScript** (`strict: true`)
- **Tailwind CSS v4** + **Radix UI / shadcn/ui** + **Lucide Icons** + **Sonner**
- **Zod** para validação de payloads
- **MongoDB** (driver oficial com cache seguro para serverless)
- **Vercel** para deploy

## Configuração local

1. Instale as dependências:
   ```bash
   pnpm install
   ```

2. Copie o arquivo de exemplo e preencha suas variáveis:
   ```bash
   cp .env.example .env.local
   ```
   Variáveis necessárias:
   - `MONGODB_URI`: string de conexão do MongoDB Atlas
   - `MONGODB_DB`: nome do banco (padrão: `gastos_irmas`)
   - `APP_PIN`: PIN numérico de 4 dígitos para proteger o acesso
   - `SESSION_SECRET`: segredo aleatório (32+ caracteres) para assinar o cookie do PIN

3. Rode o servidor de desenvolvimento:
   ```bash
   pnpm dev
   ```

4. Acesse `http://localhost:3000`.

## Deploy na Vercel
1. Suba o repositório para o GitHub.
2. Importe o projeto na Vercel e configure as 4 variáveis de ambiente (`MONGODB_URI`, `MONGODB_DB`, `APP_PIN`, `SESSION_SECRET`).
3. Faça o deploy.
