# Bora Bar — banco de dados (Supabase)

Projeto Supabase: **Projeto-Bora-Bar** (ref `ovwhjngjismvlwhoqtmr`).
Fonte de verdade: `supabase/schema.sql` (idempotente).

## Situação em 15/10/2026

**Todos os dados abaixo são de teste.** Bares, fotos e lugares são fictícios;
usuários, donos, avaliações e cliques foram criados nos testes. Nenhum cliente
real ainda.

| Item | Quantidade |
| --- | --- |
| Bares (todos em Volta Redonda, vindos do seed) | 6 |
| Usuários | 4 |
| Donos vinculados (`bar_members`) | 2 |
| Pedidos de acesso (`bar_claims`), pendentes | 2, 0 |
| Itens de cardápio | 22 |
| Promoções | 1 |
| Eventos | 2 |
| Avaliações | 3 |
| Cliques registrados (total / últimos 30 dias) | 56 / 11 |

## Tabelas

| Tabela | Para que serve | Quem lê | Quem escreve |
| --- | --- | --- | --- |
| `bars` | O estabelecimento (bar ou restaurante): nome, bairro, cidade, foto, coordenadas, `is_open`, `is_active`, **`is_listed`** (aparece no guia? `false` = só a página avulsa `/r/<id>`), **`billing_paused`** (mensalidade vencida: o bar some para o público, ver `refresh_bar_billing`; só o servidor muda), **`takes_whatsapp_orders`** (aceita pedidos pelo WhatsApp? `true` = botão mostra "Peça por aqui", `false` = "Tire suas dúvidas"; o dono liga no painel; padrão `false`), **`vibes`** (clima do lugar: `barzinho`, `comer-bem`, `drinks`, `musica-ao-vivo`, `festa`, `date`, `assistir-jogo`, `rooftop` — o dono marca no painel; filtra os cards "Qual é o rolê de hoje?" da página inicial), `gallery` (**sem uso** — sobra dos "Pratos do dia", descartados em 15/10/2026; pode ser apagada), faixa de preço, endereço (texto + campos de CEP), horário (texto), telefone, descrição, `menu` jsonb antigo. Chave `id` é texto (slug, ex.: `esquina-77`). | Todos | Dono/gerente, só colunas liberadas (inclui `vibes` e `takes_whatsapp_orders`; não inclui `is_active`, `is_listed`, `promotion`, `menu`, `distance_km`). Criar bar: só você, via SQL. |
| `menu_categories` | Categorias do cardápio por bar, com ordem e ativo. | Todos (ativas); dono vê todas | Dono/gerente |
| `menu_items` | Itens com descrição, preço (≥ 0), disponível e ordem. | Todos (disponíveis); dono vê todos | Dono/gerente |
| `promotions` | Promoções com início/fim opcionais, ativo e foto opcional do story (`image_url`, o app não usa mais desde 12/12/2026: o story é sempre a foto do bar). `show_in_story` (boolean, padrão true, 12/12/2026): o dono escolhe se ela entra nos stories. **Promoção que se repete** (12/12/2026): `weekdays` (smallint[], 0 = domingo … 6 = sábado), `daily_start` e `daily_end` (time; fim antes do início vira a noite). Com `weekdays`, início/fim ficam vazios e ela vale toda semana até o dono desligar; o app decide se está rolando agora. | Todos (só as vigentes); dono vê todas | Dono/gerente |
| `bar_events` | Eventos (samba, show) com início, fim (opcional), preço da entrada, ativo, `show_in_story` (entra nos stories; padrão true) e `image_url` (antiga foto do story, sem uso no app). | Todos (só futuros/ativos; sem hora de fim, até 4 h depois do início); dono vê todos | Dono/gerente |
| `reviews` | Avaliações 1–5 com comentário. O `author` e o `user_id` são preenchidos pelo trigger. | Todos | Usuário logado cria e apaga as próprias |
| `profiles` | Perfil do usuário: nome, endereço, coordenadas, origem da localização. Criado automaticamente no cadastro (trigger). | O próprio usuário | O próprio usuário |
| `bar_claims` | Pedido de um usuário para administrar um bar que já existe: contato, documento, mensagem, `status` (`pending`/`approved`/`rejected`), `review_notes`. | O próprio usuário e o admin | Usuário cria (só `pending`). Aprovar/recusar: admin pelo painel `#admin` (`review_bar_claim`). |
| `bar_signups` | Cadastro "Tenho um bar" (11/12/2026): nome do bar, responsável, WhatsApp, endereço completo + coordenadas, horário, foto (`image_url`), `status`, `review_notes` (motivo da recusa), `bar_id` (preenchido ao aprovar). Um pendente por usuário. | O próprio usuário e o admin | Usuário cria (só `pending`). Aprovar/recusar: admin pelo painel (`approve_bar_signup`, `reject_bar_signup`). |
| `bar_subscriptions` | Mensalidade de cada bar (11/12/2026, `supabase/billing-migration.sql`): `status` (`trial` teste grátis, `active` em dia, `overdue` atrasado, `expired` teste acabou sem assinar, `courtesy` não paga), `trial_ends_at` (30 dias da criação do bar), `monthly_price` (99,90; dá para mudar por bar), ids do cliente e da assinatura no Asaas, `next_due_date`, `current_invoice_url` (link para pagar a cobrança em aberto), `overdue_since`, `last_paid_at`. Bares que já existiam entram como cortesia. | Dono/gerente do bar e o admin | Só o servidor (funções `/api` com a chave secreta) e as funções abaixo |
| `bar_payments` | Cada cobrança do Asaas (`pay_...`): valor, valor líquido, `status` do Asaas (`PENDING`, `RECEIVED`, `CONFIRMED`, `OVERDUE`, `REFUNDED`, `DELETED`...), forma de pagamento, vencimento, data do pagamento, link da fatura. | Dono/gerente do bar e o admin | Só o servidor (webhook) |
| `app_admins` | Quem é admin do Bora Bar (`user_id`). Sem policies: ninguém lê pelo navegador; o app só pergunta `is_app_admin()`. | Ninguém (só SQL) | Só você, via SQL. |
| `bar_members` | Vínculo usuário ↔ bar com papel `owner`, `manager` ou `staff`. Criado sozinho quando um claim vira `approved` ou um cadastro é aprovado. | O próprio usuário e o admin | Trigger / funções do admin |
| `bar_engagement_events` | Métrica anônima: bar, tipo (`view`, `whatsapp`, `phone`, `route_google`, `route_waze`, `favorite`, `story_view` = viu o story, `story_open` = tocou em "Ver o bar" no story), id de sessão, data. | Dono/gerente do bar | Qualquer visitante (insert) |

Storage: bucket público **`bar-images`** (8 MB, JPG/PNG/WebP). Arquivos em
`<bar_id>/<uuid>.<ext>`; só o dono daquele bar pode enviar.

## Funções

| Função | O que faz |
| --- | --- |
| `is_bar_manager(bar_id)` | Verdadeiro se o usuário logado é `owner` ou `manager` do bar. Base de todas as policies de escrita. (`staff` ainda não tem permissão nenhuma.) |
| `get_bar_metrics(bar_id, since_at)` | Totais por tipo de evento desde a data. Só para quem administra o bar. |
| `get_bar_daily_views(bar_id, day_count)` | Visitas da página por dia nos últimos N dias (máx. 31, horário de Brasília, inclui dias com zero). Gráfico do painel. Só para quem administra o bar. |
| `is_app_admin()` | Verdadeiro se o usuário logado está em `app_admins`. Base do painel `#admin`. |
| `approve_bar_signup(signup_id, new_bar_id)` | Só admin. Cria o bar a partir do cadastro (com `is_listed = false`, só a página `/r/<id>`), vincula o dono como `owner` e marca o pedido como aprovado. Se o id já existir, usa `-2`, `-3`... Devolve o id final. |
| `reject_bar_signup(signup_id, notes)` | Só admin. Recusa o cadastro com o motivo que o dono vê. |
| `review_bar_claim(claim_id, approve, notes)` | Só admin. Aprova (o trigger cria o vínculo) ou recusa um pedido de acesso a bar existente. |
| `set_bar_listed(bar_id, listed)` | Só admin. Chave "aparece no guia". A cobrança não mexe nela (usa `bars.billing_paused`). |
| `refresh_bar_billing(bar_id)` | Só `service_role`. Recalcula a situação da mensalidade pelos pagamentos e pausa o bar (`bars.billing_paused = true`) se o teste acabou sem assinatura ou se a cobrança está atrasada há mais de **5 dias**; despausa sozinho quando paga. Pausado, a regra de leitura de `bars` esconde o bar de todo mundo menos do dono/gerente e do admin: some do guia e a página `/r/<id>` não abre. |
| `refresh_all_bar_billing()` | Só `service_role`. Roda a de cima para todos os bares. pg_cron todo dia às 11h UTC (8h de Brasília), job `cobranca-diaria`. |
| `record_asaas_payment(payment jsonb)` | Só `service_role` (webhook). Grava/atualiza a cobrança do Asaas (acha o bar pelo id da assinatura ou pelo `externalReference`) e recalcula o bar. |
| `admin_set_bar_billing(bar_id, action)` | Só admin. `courtesy` (não paga), `trial` (30 dias grátis a partir de hoje) ou `charge` (tira a cortesia). |
| `replace_bar_menu(bar_id, categories jsonb)` | Apaga e regrava todas as categorias e itens do bar. |
| `replace_bar_promotions(bar_id, list jsonb)` | Apaga e regrava todas as promoções do bar. Aceita `weekdays` ([0–6]), `dailyStart` e `dailyEnd` ("18:00") para a promoção que se repete (`supabase/promotion-schedule-migration.sql`, aplicada em 12/12/2026). |
| `replace_bar_events(bar_id, list jsonb)` | Apaga e regrava todos os eventos do bar. Promoções e eventos aceitam `imageUrl` e `inStory` (true/false → `show_in_story`; `supabase/story-choice-migration.sql`, 12/12/2026). |
| `list_expired_story_images(max_age)` | Caminhos das fotos de story (`bar-images/<bar>/stories/`) com mais de 8 horas. Só `service_role`. |
| `clear_story_image_urls(paths)` | Tira o link das fotos apagadas das promoções/eventos (o story volta a usar a capa). Só `service_role`. |

**Fotos de story expiram em 8 horas** (`supabase/stories-cleanup-migration.sql` + Edge Function `supabase/functions/limpar-stories`): de hora em hora o pg_cron chama a função, que apaga as fotos vencidas pela API do Storage (apagar por SQL deixaria o arquivo perdido no bucket) e limpa os links. A promoção e o evento continuam. Aplicado e ativo desde 30/10/2026 (job `limpar-stories`, minuto 7 de cada hora).
| `replace_bar_gallery(bar_id, dish_list jsonb)` | **Sem uso** (sobra dos "Pratos do dia", descartados). Pode ser apagada junto com `bars.gallery`: `drop function public.replace_bar_gallery(text, jsonb); alter table public.bars drop column gallery;` |

## Triggers

| Trigger | Quando | Efeito |
| --- | --- | --- |
| `on_auth_user_created` | Novo usuário no Auth | Cria a linha em `profiles` com os dados do cadastro. |
| `on_bar_claim_approved` | `bar_claims.status` muda para `approved` | Cria o vínculo `owner` em `bar_members`. |
| `on_bar_created_subscription` | Novo bar | Cria a mensalidade com 30 dias grátis (o teste começa na aprovação do cadastro). |
| `before_review_insert` | Nova avaliação | Exige login, força `user_id` e preenche `author` com o nome do perfil ou o início do e-mail. |

## Como aprovar um dono hoje

**Desde 11/12/2026 (`supabase/bar-signups-migration.sql` aplicada; admin = conta do Marcus):**

1. O dono abre "Para estabelecimentos" → **Cadastrar meu bar** (`#cadastrar-bar`), preenche e envia. Ele vê "Em análise" e pode te avisar pelo WhatsApp com um toque.
2. Você entra em Perfil → **Admin do Bora Bar** (`#admin`). Os pedidos aparecem com foto, WhatsApp e endereço.
3. **Aprovar e criar o bar**: o bar nasce fora do guia (só `/r/<id>`) e o dono já vê o painel. **Recusar**: escreva o motivo; o dono vê e pode corrigir.
4. Na aba **Bares**, a chave liga o bar no guia quando ele estiver pronto.

Pedidos de acesso a um bar que já existe (`bar_claims`) aparecem no mesmo painel.

**Antes da migração (jeito antigo):** Supabase → Table Editor → `bar_claims` → mudar `status` para `approved` (ou `rejected` + motivo em `review_notes`).

## Página avulsa e "aparece no guia"

Todo estabelecimento tem a página `https://bora-bar-three.vercel.app/r/<id>` (sem a
marca Bora Bar), para QR Code e link no Instagram. Com `is_listed = false` ele
tem SÓ essa página e não aparece no app. Para entrar no guia:
`update public.bars set is_listed = true where id = '<id>';`

## Estabelecimentos cadastrados

| id | Nome | Situação |
| --- | --- | --- |
| `cantinho-portugues` | Restaurante Cantinho Português (Siderópolis, VR) | Restaurante real de um amigo, cadastrado em 15/10/2026 como primeiro piloto. `is_listed = false` (só a página `/r/cantinho-portugues`). Cardápio e preços são **sugestões** para o dono ajustar. Foto de capa em `public/estabelecimentos/cantinho-portugues/`. WhatsApp (24) 99217-4436. Ainda sem dono vinculado. QR Code: `/r/cantinho-portugues/qr`. |
| os outros 6 | Bares de Volta Redonda | Fictícios, de teste. |

## Como cadastrar um bar novo hoje

Pelo cadastro "Tenho um bar" + painel admin (acima), depois da migração. Sem ela, à mão: Inserir uma linha em `bars` pelo SQL ou Table Editor
(campos obrigatórios: `id`, `name`, `neighborhood`, `city`, `image_url`,
`address`, `hours`, `phone`, `description`), com `is_listed = false` enquanto
for só a página avulsa. Fotos: colocar em `public/estabelecimentos/<id>/`
(JPG até ~1200 px) e apontar `image_url` para `/estabelecimentos/<id>/...`.
Coordenadas: `POST /api/geocode-profile` com o endereço e `saveProfile: false`.
O Cantinho Português foi cadastrado assim e serve de modelo.
