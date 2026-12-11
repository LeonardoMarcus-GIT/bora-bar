# Mensalidade dos bares (Asaas)

11/12/2026. Cada bar paga **R$ 99,90 por mês**, com **30 dias grátis** a partir
da aprovação do cadastro. A cobrança é feita pelo **Asaas** (Pix, boleto ou
cartão; o Asaas manda os lembretes por e-mail/SMS e pode emitir a nota fiscal).

## Como funciona

1. O admin aprova o cadastro → o bar nasce com 30 dias grátis (`bar_subscriptions.status = 'trial'`).
2. No painel, o dono vê **"Faltam 12 dias"** e o botão **Assinar R$ 99,90/mês**.
   Ele informa CPF ou CNPJ e pronto: a assinatura é criada no Asaas com a 1ª
   cobrança no último dia grátis (não perde dias). Se o teste já acabou, a
   cobrança vence hoje e o app já abre a fatura.
3. O Asaas avisa o Bora Bar (`/api/asaas-webhook`) a cada pagamento. O painel do
   dono mostra "Mensalidade em dia" ou, se atrasar, **"Pague até DD/MM"** com
   o botão **Pagar agora**.
4. **Atrasou mais de 5 dias** ou **o teste acabou sem assinatura** → o bar fica
   **fora do ar** para o público, como se não existisse: some do guia e a página
   `/r/<id>` mostra "Página não encontrada" (decisão do Marcus, 11/12/2026). O
   dono continua entrando no painel e vê o botão para pagar. Quando o pagamento
   cai, tudo volta sozinho em minutos. (Coluna `bars.billing_paused` + regra de
   leitura do banco: pausado só aparece para o dono e o admin.)
5. Todo dia às 8h o banco confere os testes que acabaram e os atrasos.
6. Admin → aba **Financeiro**: recebido no mês, previsto por mês, quem está em
   teste, em dia, atrasado ou vencido, botão **Cobrar no WhatsApp** e as opções
   **Dar cortesia** (não paga), **Dar 30 dias grátis** e **Voltar a cobrar**.

Bares que já existiam antes da cobrança (os 6 de teste e o Cantinho Português)
começam como **cortesia**. Para começar a cobrar um deles: Financeiro → "Dar 30
dias grátis" (ou "Voltar a cobrar").

## O que o Marcus precisa fazer

### 1. Testar no sandbox (dinheiro de mentira)

1. Criar uma conta de teste em https://sandbox.asaas.com (é separada da conta real).
2. No sandbox: **Integrações → Chaves de API → Gerar chave**. Copiar (começa com `$aact_`).
3. No Supabase: **Project Settings → API Keys** → copiar a chave **secret**
   (ou a antiga `service_role`). Nunca colocar essa chave no front nem no GitHub.
4. Na Vercel: projeto **bora-bar → Settings → Environment Variables** → criar
   (Production e Preview):

   | Variável | Valor |
   | --- | --- |
   | `ASAAS_API_KEY` | a chave do passo 2 |
   | `ASAAS_ENV` | `sandbox` |
   | `ASAAS_WEBHOOK_TOKEN` | uma senha inventada, longa (ex.: 32 letras e números) |
   | `SUPABASE_SERVICE_ROLE_KEY` | a chave do passo 3 |

5. No sandbox do Asaas: **Integrações → Webhooks → Adicionar**:
   - URL: `https://bora-bar-three.vercel.app/api/asaas-webhook`
   - Token de autenticação: a mesma senha de `ASAAS_WEBHOOK_TOKEN`
   - Versão da API: v3; fila de sincronização ativada
   - Eventos: todos de **Cobranças** e de **Assinaturas**
6. Aplicar `supabase/billing-migration.sql` no Supabase (o Claude aplica com o seu ok).
7. Subir o código (push na `main`) e fazer um novo deploy, para a Vercel ler as variáveis.
8. Testar: entrar como dono de um bar em teste → Assinar → no sandbox, abrir a
   fatura e confirmar o pagamento → o painel passa para "Mensalidade em dia".

### 2. Cobrar de verdade

1. Abrir a conta real em https://www.asaas.com com CPF ou CNPJ (MEI serve) e
   enviar os documentos pedidos até a conta ser aprovada.
2. Gerar a chave de API de produção e trocar na Vercel: `ASAAS_API_KEY` = chave
   real e `ASAAS_ENV` = `production`. Novo deploy.
3. Cadastrar o mesmo webhook na conta real (mesma URL e senha).
4. Nota fiscal (opcional, precisa de CNPJ e inscrição municipal): no Asaas,
   **Notas fiscais → Configurações**, emitir automaticamente ao receber.
5. O Asaas cobra uma taxa por pagamento recebido (Pix, boleto e cartão têm
   valores diferentes); confira a tabela atual no site deles.

## Arquivos

- `supabase/billing-migration.sql` — tabelas, regras e verificação diária
- `api/billing-subscribe.js`, `api/asaas-webhook.js`, `api/_billing.js` — servidor (Vercel)
- `src/components/BillingCard.jsx` — cartão no painel do dono
- `src/pages/AdminPage.jsx` (aba Financeiro), `src/services/billingService.js`, `src/texts/billing.js`, `src/styles/billing.css`

## Mudar preço ou tolerância

- Preço de um bar (ex.: fundador): `update bar_subscriptions set monthly_price = 79.90 where bar_id = '<id>';`
  antes de ele assinar. Depois de assinado, mudar também a assinatura no Asaas.
- Preço padrão: `monthly_price default 99.90` na migração.
- Dias de tolerância: `grace_days` em `refresh_bar_billing` e `GRACE_DAYS` em `src/services/billingService.js`.
