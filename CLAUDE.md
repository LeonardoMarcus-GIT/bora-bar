# Bora Bar — instruções para o Claude

Guia de "onde ir hoje" para bares. O cliente final descobre bares perto dele
(aberto agora, promoções, cardápio com preços, shows e eventos) e o dono de cada
bar atualiza tudo sozinho por um painel no celular.

**Posicionamento (decisão do dono, 19/10/2026): é uma VITRINE, não delivery.**
O Bora Bar e as páginas avulsas mostram cardápio, preços, promoções, eventos,
horário e contato, atualizados pelo dono. NÃO há pedido online, carrinho,
pagamento nem entrega — e não construir isso sem ele pedir. Evitar textos que
sugiram pedir pelo app. Exceção: se o próprio estabelecimento faz entrega e
atende pelo WhatsApp, o dono liga "Aceito pedidos pelo WhatsApp"
(`bars.takes_whatsapp_orders`) e o botão mostra "Peça por aqui"; senão,
"Tire suas dúvidas".

**Modelo de negócio:** quem paga é o estabelecimento (mensalidade). Estratégia
atual: vender primeiro a página de UM bar como produto avulso (site + cardápio
digital + agenda) e, com 15–20 bares pagantes na mesma cidade, o guia da cidade
nasce cheio. Detalhes em `docs/PLANO.md`.

**Status (15/10/2026): ainda não há nenhum cliente real.** Tudo que está no
banco — os 6 bares, fotos, cardápios, donos vinculados, avaliações e cliques —
é dado de teste, fictício. O produto ainda não foi colocado à prova no mercado.
Pode apagar ou reescrever esses dados quando necessário (avisando antes).
Exceção: **Restaurante Cantinho Português** (`cantinho-portugues`) é real (de um
amigo do dono do projeto) e é o primeiro piloto — página em
https://bora-bar-three.vercel.app/r/cantinho-portugues, fora do guia. Não apagar.

**WhatsApp comercial (quem vende o Bora Bar):** 24 99219-6584, em
`SALES_WHATSAPP` de `src/texts/contact.js`. Não confundir com o
WhatsApp de cada bar (campo `phone`), que o próprio dono cadastra no painel.

## Leia antes de mexer

- `docs/ARQUIVOS.md` — o que faz cada arquivo do projeto
- `docs/BANCO-DE-DADOS.md` — tabelas, regras de acesso (RLS) e funções do Supabase
- `docs/PLANO.md` — diagnóstico do produto, problemas conhecidos e próximos passos

## Stack

- React 19 + Vite 7, JavaScript puro (sem TypeScript), CSS dividido por área em `src/styles/` (`index.css` define a ordem)
- Visual: Versão 3 "Bolso" (30/10/2026) — fontes Plus Jakarta Sans + Instrument Serif itálica, cinza `#1b1b1b` e coral; protótipos das 3 versões em `../bora-bar-conceitos/`
- Ícones: `lucide-react`. Fundo cinza liso, sem efeito de luz (a biblioteca `ogl` ficou sem uso em `package.json`)
- Backend: Supabase (Postgres + Auth + Storage), acessado direto do navegador com a chave pública; a segurança está nas policies RLS
- Funções serverless da Vercel em `api/`: `geocode-profile.js` (CEP/endereço → latitude/longitude via Nominatim), `link-preview.js` (prévia do link `/r/<id>`) e a mensalidade pelo Asaas (`billing-subscribe.js`, `asaas-webhook.js`, `_billing.js`; passo a passo em `docs/COBRANCA.md`). Chaves secretas (`ASAAS_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ASAAS_WEBHOOK_TOKEN`) só nas variáveis da Vercel, nunca no front
- APIs públicas usadas no navegador: ViaCEP (endereço por CEP) e IBGE (estados e cidades)

## Comandos

```bash
npm install
npm run dev          # servidor local em http://localhost:5173
npm run build        # gera dist/
npm run preview      # serve o build
npm run serve:dist   # servidor Node simples para dist/ (porta 5174)
```

Não há testes automatizados nem linter configurado. Depois de qualquer mudança,
rode `npm run build` e confira que compila.

## Variáveis de ambiente

Arquivo `.env.local` na raiz (nunca commitar):

```
VITE_SUPABASE_URL=https://<projeto>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<chave pública>
```

Sem essas variáveis o app roda com os bares de exemplo de `src/data/mockBars.js`
e login/painel ficam indisponíveis.

## Infraestrutura

- Supabase: projeto **Projeto-Bora-Bar** (ref `ovwhjngjismvlwhoqtmr`, região us-west-2)
- **Site no ar: Vercel — https://bora-bar-three.vercel.app** (projeto **bora-bar**),
  ligado ao GitHub `LeonardoMarcus-GIT/bora-bar`. Cada push na `main` publica
  sozinho em ~1 min. Para o usuário ver uma mudança: commit + push na `main` e
  recarregar o site. Não é preciso rodar `npm run dev`. Configuração em `vercel.json`.
- Hospedagem é SÓ a Vercel (decisão de 10/12/2026). A Netlify
  (`bora-bar.netlify.app`) foi abandonada; não criar nada para ela.
- Supabase Auth: *Site URL* e *Redirect URLs* devem apontar para
  `https://bora-bar-three.vercel.app`; senão os e-mails de confirmação e de nova
  senha levam para o site antigo.

## Como o código está organizado

- **Página avulsa `/r/<id>`** (`src/pages/StandalonePage.jsx`, escolhida em
  `src/main.jsx`): o "site" de cada estabelecimento para QR Code e Instagram, sem
  a marca Bora Bar. `bars.is_listed = false` = só essa página, fora do guia.
  É o produto que se vende primeiro; depois liga `is_listed` e ele entra no app.
  Usa a MESMA `BarDetails` do app (design idêntico). `/r/<id>/qr` = cartão de
  QR Code para imprimir. A prévia do link (Open Graph) é feita pela função
  `api/link-preview.js`: o `vercel.json` manda para ela só os robôs de prévia
  (WhatsApp, Facebook, Telegram...), reconhecidos pelo User-Agent.
- `src/App.jsx` concentra o estado global (lista de bares, filtros, busca,
  favoritos, localização) e o roteamento. **O roteamento é por hash**
  (`#app`, `#bar/<id>`, `#clima/<id>`, `#business`, `#profile`, `#login`,
  `#for-business`, `#promotions`, `#cadastrar-bar`, `#admin`); a página inicial sem hash é a landing.
- `src/pages/` — telas inteiras; `src/components/` — peças reutilizadas; `src/texts/` — todos os textos da interface (uma frase para mudar? procure aqui; detalhes em `docs/ARQUIVOS.md`); `src/styles/` — CSS.
  Páginas e componentes recebem dados e
  callbacks por props; não chamam o Supabase diretamente, com exceção das telas
  que usam os services (Auth, Profile, Reviews, BusinessDashboard).
- `src/services/` — **todo acesso a dados passa por aqui.** Cada service converte
  as colunas do banco (`snake_case`) para objetos do front (`camelCase`).
- `src/hooks/useGeolocation.js` — GPS do navegador com cache de 30 min.
- `supabase/schema.sql` — **fonte de verdade do banco.** É idempotente: pode ser
  rodado de novo sem apagar dados.

## Regras do projeto

- Toda a interface é em **português do Brasil**. Textos, mensagens de erro e
  comentários no código também.
- Mudança no banco: edite `supabase/schema.sql` (mantendo idempotente com
  `if not exists` / `drop policy if exists`) **e** crie um arquivo de migração
  separado em `supabase/` para projetos que já existem. Aplique pelo Supabase
  conectado e atualize `docs/BANCO-DE-DADOS.md`.
- Toda tabela nova precisa de RLS ligada e policies. Escrita de dono de bar
  sempre via `public.is_bar_manager(bar_id)`.
- Cardápio, promoções e eventos são salvos pelas funções `replace_bar_*`
  (apagam e regravam a lista inteira do bar). Mantenha esse padrão.
- Métricas (`bar_engagement_events`) guardam só bar + tipo de ação + id de sessão
  anônimo. Não registrar nome, e-mail nem localização de visitante.
- `localStorage`/`sessionStorage` sempre dentro de `try/catch` (o app precisa
  funcionar com armazenamento bloqueado).
- Pensado para celular primeiro: o dono do bar usa o painel no meio do expediente.
- Ao criar ou mudar um arquivo, atualize a entrada dele em `docs/ARQUIVOS.md`.

## Problemas conhecidos (prioridade)

1. ~~`is_open` manual~~ — resolvido em 15/10/2026: status calculado por
   `src/utils/openingHours.js`. Em 12/12/2026 o editor de horário passou a
   aceitar horários diferentes por dia ("Seg a Qui: 17h-0h | Sex e Sáb: 17h-2h").
2. ~~Bares fictícios em produção quando o banco falha~~ — resolvido em
   15/10/2026: `fetchBars` lança erro (timeout de 15 s) e o App mostra
   "Tentar de novo"; `mockBars` só aparece em `npm run dev` sem Supabase.
   A landing ainda usa fotos/nomes de `mockBars` como ilustração.
3. Rotas com `#` impedem prévia de link no WhatsApp/Instagram e indexação no Google.
4. ~~Landing com "bombando"/números de movimento~~ — resolvido em 26/10/2026:
   a landing não tem mais "bombando", "38 lugares abertos", notas nem contagem
   de pessoas; mostra só horário, promoção e show (exemplos ilustrativos, em
   `src/texts/landing.js`).
5. ~~Bundle JS de ~580 KB sem divisão~~ — em 12/12/2026 as telas carregam sob demanda (guia ~410 KB + 60 KB do app; painel, landing, login e perfil só quando abertos) e `landing.css` perdeu o CSS morto. Os PNG grandes de `src/assets` não são usados por nenhuma tela.
6. ~~Aprovação de dono manual no Table Editor~~ — em 11/12/2026: cadastro "Tenho um bar" (`#cadastrar-bar`) e painel admin (`#admin`, conta em `app_admins`) para aprovar, recusar com motivo e ligar no guia. Migração `supabase/bar-signups-migration.sql` aplicada no Supabase em 11/12/2026; admin = conta do Marcus.
7. ~~Planos "Em breve"~~ — substituídos em 15/10/2026 pelo Programa Parceiro
   Fundador (30 dias grátis, contato pelo WhatsApp comercial). Em 11/12/2026:
   mensalidade de R$ 99,90 pelo Asaas no painel (`docs/COBRANCA.md`; sem pagar, o bar some para o público: fora do guia e `/r/` não abre); falta
   aplicar `supabase/billing-migration.sql` e configurar o Asaas/Vercel.
8. `src/data/barCoordinates.js` não é importado por nenhum arquivo (código morto).
9. ~~Telefones dos bares de exemplo com DDD de outras cidades~~ — resolvido em 30/10/2026: banco, `mockBars.js` e `seed-mock-bars.sql` usam DDD 24.
