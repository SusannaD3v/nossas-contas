# Nossas Contas — Susanna & Pietrah

Aplicação web mobile-first para controle de gastos compartilhados, parcelamentos, abastecimentos e acertos entre duas irmãs, construída com **Next.js (App Router)**, **TypeScript**, **Tailwind CSS** e **MongoDB**.

---

## Funcionalidades

- **Acesso simples com PIN de 4 dígitos:** sem login com e-mail/senha; após validar o PIN no servidor (cookie `HttpOnly` assinado por 90 dias), basta escolher o perfil ativo (**Susanna** ou **Pietrah**) com troca rápida no topo.
- **Resumo mensal com saldo líquido acumulado:**
  - Calcula automaticamente o abatimento entre o que uma deve à outra, acumulando meses anteriores não quitados até o mês selecionado (sem antecipar parcelas futuras).
  - Botão **Quitar mês** (com opção de **Desfazer** caso clique por engano).
  - **Último abastecimento** (Carro e Moto): mostra quem abasteceu por último, data e valor.
  - **Gráficos do mês:** gastos por categoria, gráfico de rosca por pessoa (rosa para Susanna, azul para Pietrah) e gráfico de **Combustível** separando Carro e Moto proporcionalmente por quem pagou.
  - Prévia dos **3 últimos lançamentos** com atalho direto para o extrato.
- **Hub de lançamentos (`/novo`):**
  - **Abastecimento rápido (1 toque):** **Moto** (R$ 50,00) e **Carro** (R$ 100,00) na data atual, 100% no nome de quem está lançando (não altera a dívida entre as duas).
  - **Abastecimento personalizado:** escolha entre Carro/Moto, valor e data.
  - **Lançamento:** gastos compartilhados **À vista** ou **Parcelado** (valor da parcela, quantidade e mês inicial, materializando cada parcela `1/N..N/N` nos meses futuros), com divisão **50/50** ou **100% da outra** e categorias (`Carro`, `Moto`, `Combustível`, `Lazer`, `Bebida`, `Compra conjunta`, `Família`).
  - **Quitação parcial:** registra um pagamento parcial que abate diretamente a dívida acumulada sem distorcer os gráficos de gastos.
- **Extrato estilo bancário (`/extrato`):**
  - Seletor interativo de mês e ano (setas laterais ou clique central para grade de meses/anos).
  - Filtros em lista suspensa (`Select`) — em **bottom sheet** no mobile e em linha no desktop (Movimentação, Tipo e Status).
  - Edição e exclusão de lançamentos pendentes (com opção de excluir apenas uma parcela ou todas as parcelas pendentes).

---

## Stack & Arquitetura

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript (`strict: true`)
- **UI & Formulários:** Tailwind CSS v4, Radix UI (`shadcn/ui`), Lucide Icons, Sonner
- **Validação:** Zod (`lib/validation/`)
- **Banco de Dados:** MongoDB (`mongodb` driver oficial com cache de conexão seguro para serverless em `lib/db.ts` e valores monetários armazenados em centavos inteiros em `lib/money.ts`)
- **Gerenciador de Pacotes:** `pnpm`
- **Deploy:** Vercel

### Estrutura de Pastas

```text
├── app/
│   ├── page.tsx                        # Resumo mensal
│   ├── pin/page.tsx                    # Tela de PIN de 4 dígitos
│   ├── novo/                           # Hub (Abastecimento rápido, Abastecimento, Lançamento, Quitação parcial)
│   ├── extrato/                        # Extrato detalhado com filtros, edição e exclusão
│   ├── components/                     # Componentes do Resumo
│   └── api/
│       ├── auth/                       # Validação e sessão do PIN
│       ├── dashboard/                  # Resumo líquido acumulado, gráficos e últimos abastecimentos
│       ├── expenses/                   # Criação de gastos/parcelamentos e exclusão em série
│       ├── entries/                    # Listagem mensal, edição e exclusão individual
│       └── settlements/                # Quitação do mês e desfazer quitação
├── components/
│   ├── ui/                             # Primitivos reutilizáveis (Button, Dialog, Input, Select, Switch)
│   ├── app-shell.tsx                   # Barra superior (desktop) + navegação inferior (mobile)
│   ├── month-navigator.tsx             # Seletor de mês e ano
│   └── profile-provider.tsx            # Contexto do perfil ativo (Susanna / Pietrah)
├── lib/
│   ├── db.ts                           # Conexão MongoDB serverless-safe e índices
│   ├── auth-utils.ts & pin-token.ts    # Assinatura e verificação HMAC-SHA256 do cookie de PIN
│   ├── money.ts                        # Formatação BRL e cálculo em centavos
│   └── validation/                     # Schemas Zod
└── middleware.ts                       # Proteção das rotas e APIs por sessão de PIN
```

---

## Como rodar localmente

### Pré-requisitos
- Node.js 20+
- `pnpm`
- Uma instância do MongoDB (ex.: MongoDB Atlas)

### Passo a passo

1. Clone o repositório e instale as dependências:
   ```bash
   git clone https://github.com/SusannaD3v/nossas-contas.git
   cd nossas-contas
   pnpm install
   ```

2. Crie o arquivo `.env.local` a partir do exemplo:
   ```bash
   cp .env.example .env.local
   ```

3. Preencha as variáveis de ambiente no `.env.local`:
   | Variável | Descrição |
   | --- | --- |
   | `MONGODB_URI` | String de conexão do MongoDB Atlas |
   | `MONGODB_DB` | Nome do banco de dados (padrão: `gastos_irmas`) |
   | `APP_PIN` | PIN numérico de 4 dígitos para acessar o app |
   | `SESSION_SECRET` | Segredo aleatório (32+ caracteres) para assinar o cookie |

4. Inicie o servidor de desenvolvimento:
   ```bash
   pnpm dev
   ```

5. Acesse `http://localhost:3000`.

### Scripts úteis

```bash
pnpm dev        # Servidor de desenvolvimento
pnpm typecheck  # Verificação de tipos TypeScript (tsc --noEmit)
pnpm build      # Build de produção
pnpm start      # Sobe o build de produção
```

---

## Deploy na Vercel

1. Importe o repositório `SusannaD3v/nossas-contas` na Vercel.
2. Configure em **Project Settings → Environment Variables** as 4 variáveis (`MONGODB_URI`, `MONGODB_DB`, `APP_PIN`, `SESSION_SECRET`).
3. No MongoDB Atlas, libere o acesso de rede (`0.0.0.0/0`) em **Network Access**.
4. Clique em **Deploy**.
