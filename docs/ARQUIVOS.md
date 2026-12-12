# Bora Bar — documentação dos arquivos

Uma entrada por arquivo do projeto, agrupada por pasta. `node_modules/` e `dist/`
são gerados e não entram aqui. Ao criar ou mudar um arquivo, atualize a entrada dele.

Mapa rápido de como os dados fluem:

```
Supabase (tabelas + RLS)
   │
   ├── services/barsService.js ──► App.jsx (lista, filtros, distância) ──► BarList / BarCard / BarDetails
   ├── services/businessService.js ──► BusinessDashboard.jsx (painel do dono)
   ├── services/reviewsService.js ──► Reviews.jsx
   ├── services/profilesService.js + authService.js ──► AuthPage / ProfilePage / AuthContext
   └── services/analyticsService.js ◄── BarDetails (registra cliques) ──► BusinessDashboard (mostra métricas)

/api/geocode-profile (função Vercel) ◄── addressService.geocodeAddress ◄── AuthPage / ProfilePage / painel
```

---

## Raiz

| Arquivo | O que é |
| --- | --- |
| `CLAUDE.md` | Instruções para o Claude trabalhar no projeto: stack, comandos, regras, problemas conhecidos. |
| `package.json` | Nome `bora-bar`, versão 0.1.0, módulos ES. Scripts `dev`, `build`, `preview`, `serve:dist`. Dependências: React 19, Vite 7, `@supabase/supabase-js`, `lucide-react`, `qrcode`, `leaflet` (mapa dos bares, carregado só ao abrir o mapa) (e `ogl`, hoje sem uso). |
| `package-lock.json` | Versões travadas das dependências (gerado pelo npm). |
| `index.html` | HTML base em pt-BR com `<div id="root">` e meta description. Carrega `src/main.jsx`. Não tem tags Open Graph (prévia de link). Desde 12/12/2026 liga o app instalável: `manifest.webmanifest`, `theme-color`, favicon e ícone do iPhone (`apple-touch-icon`) e as metas `apple-mobile-web-app-*`. |
| `vite.config.js` | Config do Vite com plugin React e `base: "/"` (caminhos absolutos — necessário para a página `/r/<id>` achar os arquivos). |
| `docs/COBRANCA.md` | Como a mensalidade funciona e o passo a passo para ligar (conta no Asaas, chaves, variáveis na Vercel, webhook, migração). |
| `vercel.json` | **Deploy ativo (https://bora-bar-three.vercel.app).** Build `npm run build`, saída `dist`. Manda `/r/<id>` para `api/link-preview` só quando quem pede é robô de prévia (User-Agent de WhatsApp, Facebook, Telegram...); todo o resto que não é `/api/` vai para `index.html`. As funções de `api/` a Vercel publica sozinha. |
| `.env.example` | Modelo das duas variáveis: `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. |
| `.gitignore` | Ignora `node_modules`, `dist`, `.env*`, `.vercel`, `.netlify`, logs. |

## `api/` — funções serverless (Vercel)

| Arquivo | O que é |
| --- | --- |
| `api/link-preview.js` | **Prévia do link** de `/r/<id>` no WhatsApp/Instagram/Facebook. Só recebe robôs de prévia (filtro no `vercel.json`). Busca o estabelecimento no Supabase (REST, chave pública das variáveis `VITE_SUPABASE_*` da Vercel), pega o `index.html` publicado e coloca título, descrição e foto nas tags Open Graph. Se falhar, entrega o HTML sem mudança. Não atua em `/r/<id>/qr`. |
| `api/_billing.js` | Peças da cobrança usadas pelas duas funções abaixo (o `_` no nome faz a Vercel não publicar como endereço): chamada à API do **Asaas** (sandbox ou produção por `ASAAS_ENV`; chave em `ASAAS_API_KEY`), clientes Supabase com a chave secreta (`SUPABASE_SERVICE_ROLE_KEY`) e com o login de quem chamou, validação de CPF/CNPJ, data de hoje em Brasília. Preço padrão R$ 99,90. |
| `api/billing-subscribe.js` | `POST /api/billing-subscribe` (11/12/2026): o dono assina a mensalidade pelo painel. Confere o login e se a pessoa administra o bar, cria (uma vez) o cliente e a assinatura mensal no Asaas (`billingType: UNDEFINED` = o dono escolhe Pix, boleto ou cartão na fatura), com a 1ª cobrança no fim do teste grátis ou hoje, grava em `bar_subscriptions`/`bar_payments` e devolve o link da fatura. Chamar de novo não duplica. |
| `api/asaas-webhook.js` | `POST /api/asaas-webhook`: o Asaas avisa aqui cada mudança de cobrança (`PAYMENT_*`) e de assinatura (`SUBSCRIPTION_*`). Confere a senha do cabeçalho `asaas-access-token` (= `ASAAS_WEBHOOK_TOKEN`), grava pela função `record_asaas_payment` e recalcula o bar (em dia, atrasado, sai/volta do guia). Responde 200 para eventos que não usa (erro repetido pausa a fila do Asaas). |
| `api/geocode-profile.js` | Lógica da `POST /api/geocode-profile` (função da Vercel). Recebe um endereço (CEP, rua, número, bairro, cidade, UF), monta várias buscas e consulta o **Nominatim** (OpenStreetMap) para achar latitude/longitude. Confere se o resultado é mesmo da cidade/UF informada, respeita limite de 1 requisição/segundo e guarda cache em memória por 30 dias. Se vier o token do usuário (`Authorization: Bearer`) e `saveProfile` não for `false`, grava a localização no perfil dele no Supabase. Usa `process.env.VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`. |

## `scripts/`

| Arquivo | O que é |
| --- | --- |
| `scripts/serve-dist.mjs` | Servidor HTTP mínimo em Node que serve a pasta `dist/` na porta 5174 (ou `PORT`), com proteção contra acesso fora da pasta e fallback para `index.html`. Usado por `npm run serve:dist`. |

## `supabase/` — banco de dados

Detalhes de tabelas e regras em `docs/BANCO-DE-DADOS.md`.

| Arquivo | O que é |
| --- | --- |
| `supabase/README.md` | Passo a passo em português: criar o projeto, rodar o schema e o seed, configurar chaves, Auth (URLs de redirecionamento), aprovar donos e ativar CEP e métricas. |
| `supabase/schema.sql` | **Fonte de verdade do banco.** Cria todas as tabelas, liga RLS, cria policies, permissões por coluna, bucket de fotos, triggers e funções (`is_bar_manager`, `get_bar_metrics`, `replace_bar_menu`, `replace_bar_promotions`, `replace_bar_events`) e índices. Idempotente: pode ser rodado de novo sem apagar dados. |
| `supabase/seed-mock-bars.sql` | Insere os 6 bares fictícios de Volta Redonda (mesmos de `mockBars.js`). Rodar depois do schema. |
| `supabase/business-address-migration.sql` | Migração para bancos antigos: adiciona CEP, rua, número, complemento, estado e UF na tabela `bars` e libera a edição dessas colunas para os donos. |
| `supabase/engagement-metrics-migration.sql` | Migração para bancos antigos: cria `bar_engagement_events`, policies e a função `get_bar_metrics`. |
| `supabase/whatsapp-orders-migration.sql` | Coluna `bars.takes_whatsapp_orders` (aceita pedidos pelo WhatsApp) e permissão para o dono. Já aplicada em 19/10/2026. |
| `supabase/daily-views-migration.sql` | Função `get_bar_daily_views(bar, dias)`: visitas da página por dia (horário de Brasília, com dias zerados) para o gráfico do painel. Aplicado em 30/10/2026. |
| `supabase/stories-migration.sql` | Stories, etapa 1 (aplicado em 30/10/2026): coluna `image_url` em `promotions` e `bar_events`, métricas `story_view`/`story_open` e `replace_bar_promotions`/`replace_bar_events` gravando a foto. |
| `supabase/stories-cleanup-migration.sql` | Fotos de story expiram em 8 horas: funções `list_expired_story_images` e `clear_story_image_urls` (só `service_role`) e agendamento de hora em hora no pg_cron chamando `limpar-stories`. Aplicado em 30/10/2026. |
| `supabase/functions/limpar-stories/index.ts` | Edge Function chamada pelo pg_cron: apaga pelo Storage as fotos de story com mais de 8 horas e limpa os links. Publicada em 30/10/2026 (`verify_jwt` desligado: não recebe dados e só apaga o que já venceu). |
| `supabase/vibes-migration.sql` | Coluna `bars.vibes` (clima do lugar) e permissão de edição para o dono. Já aplicada em 15/10/2026. |
| `supabase/listing-visibility-migration.sql` | Migração da coluna `bars.is_listed` (aparece no guia ou só página avulsa). Já aplicada em 15/10/2026. |
| `supabase/bar-images-storage.sql` | Migração para bancos antigos: cria o bucket público `bar-images` (até 8 MB, JPG/PNG/WebP) e as policies para cada dono enviar fotos só na pasta do próprio bar. |
| `supabase/billing-migration.sql` | **Mensalidade dos bares** (11/12/2026, ainda NÃO aplicada): tabelas `bar_subscriptions` e `bar_payments`, 30 dias grátis para bar novo (trigger), bares antigos como cortesia, `bars.billing_paused` + regra de leitura de `bars` (bar sem pagamento some para o público: fora do guia e `/r/` não abre; dono e admin continuam vendo), `refresh_bar_billing` (situação + pausa, tolerância de 5 dias), `record_asaas_payment` (webhook), `admin_set_bar_billing` e verificação diária às 8h pelo pg_cron (`cobranca-diaria`). |
| `supabase/story-choice-migration.sql` | **Escolher o que vai para os stories** (aplicada em 12/12/2026): coluna `show_in_story` (padrão true) em `promotions` e `bar_events`; `replace_bar_promotions` e `replace_bar_events` gravam `inStory`. Só adiciona. |
| `supabase/promotion-schedule-migration.sql` | **Datas de promoções e eventos** (aplicada em 12/12/2026): colunas `promotions.weekdays` (0 = dom … 6 = sáb), `daily_start` e `daily_end` para a promoção que se repete toda semana; `replace_bar_promotions` grava os dias e o horário; evento sem hora de fim continua aparecendo por 4 horas depois de começar (policy de leitura de `bar_events`). |
| `supabase/bar-signups-migration.sql` | **Cadastro de bar pelo dono + painel admin** (aplicado em 11/12/2026): tabelas `app_admins` e `bar_signups`, função `is_app_admin()`, funções do admin `approve_bar_signup` (cria o bar fora do guia e vincula o dono), `reject_bar_signup`, `review_bar_claim` e `set_bar_listed`, leitura de todos os pedidos para o admin e envio da foto do cadastro em `bar-images/cadastros/<usuário>/`. No fim do arquivo, o comando para tornar uma conta admin. |

## `public/` — arquivos servidos como estão

| Arquivo | O que é |
| --- | --- |
| `public/estabelecimentos/<id>/*.jpg` | Fotos dos estabelecimentos (capa e galeria), servidas em `/estabelecimentos/<id>/...`. Hoje: `cantinho-portugues/capa-bacalhau.jpg` (capa, até 1200 px). |
| `public/manifest.webmanifest` | **App instalável (PWA, 12/12/2026).** Nome "Bora Bar", abre em `/#app` (o guia, não a landing), tela cheia sem barra do navegador (`standalone`), fundo e barra `#1b1b1b`, ícones de `public/icons/`. |
| `public/icons/*.png` | Ícones do app instalado, feitos a partir de `src/assets/bora-bar-icon.png` sobre fundo `#1b1b1b`: `icon-192`, `icon-512`, `icon-maskable-512` (com folga para o Android recortar em círculo), `apple-touch-icon` (180 px, iPhone) e `favicon-48`. |
| `public/sw.js` | Service worker mínimo, registrado por `utils/install.js` só no build. Existe para o app poder ser instalado. **Não guarda nada em cache** (sempre a versão mais nova depois de um deploy); sem internet, mostra "Sem internet · Tentar de novo" em vez do erro do navegador. Só atua na abertura de páginas; imagens, Supabase e `/api` passam direto. |

## `src/` — entrada

| Arquivo | O que é |
| --- | --- |
| `src/main.jsx` | Ponto de entrada. Escolhe a tela pelo endereço: **`/r/<id>/qr`** → `QrCodePage`; **`/r/<id>`** → `StandalonePage` (página avulsa); qualquer outro → o app normal. Renderiza o `App` dentro do `AuthProvider`. O fundo é preto liso (sem efeito de luz). Importa `styles/index.css`. Desde 12/12/2026 chama `setupInstall()` (instalar no celular); em `/r/<id>` e `/r/<id>/qr` tira o manifesto da página para não oferecer instalar o Bora Bar na página do bar. Também chama `setupEdgeFade()` (bordas suaves das listas que rolam para o lado). |
| `src/App.jsx` | Componente raiz (≈780 linhas). Faz o **roteamento por hash** (`getRoute`), carrega os bares, calcula a distância de cada um até o usuário (GPS ou endereço do perfil verificado), limita a descoberta a **20 km**, monta as sugestões de busca (bar, bairro, cidade e itens do cardápio), filtra a lista pela busca (nome/bairro/cidade **ou** comida e bebida do cardápio, via `src/utils/search.js`; cada bar ganha `menuMatches` com os itens achados), aplica filtros (aberto, promoção, mais barato, mais próximo, favoritos), guarda favoritos no `localStorage` e decide qual tela mostrar. Tem um relógio interno (`now`, atualizado a cada minuto) que recalcula o aberto/fechado de cada bar com `getOpenStatus` e adiciona `openStatusDetail` ao bar. A lista termina nos bares: o antigo card "Seu estabelecimento no Bora Bar" foi removido em 27/10/2026 (a entrada para donos fica na landing e no Perfil, que leva a `#for-business`). Rota `#clima/<id>` filtra a lista pelo clima (`barMatchesVibe`) e mostra a faixa "Mostrando lugares com clima de…" com "Ver todos". Na lista mostra três estados: carregando, erro com botão "Tentar de novo" (`barsLoadError` / `retryLoadBars`) e "Nenhum bar por aqui ainda". Desde 10/12/2026 também: **chips de vontade** (`activeCravingId`, `utils/cravings.js`), **buscas recentes e mais procurados** (`recentSearches`, `popularSearches`), **"Hoje em <cidade>"** (`TodayStrip`, cidade mais comum entre os bares), **Lista/Mapa** (`viewMode`; o `BarMap` é carregado sob demanda com `lazy`) e `promoMinutesLeft` em cada bar para a contagem regressiva. |
| `src/styles/index.css` | Lista, na ordem, os arquivos de CSS da pasta `src/styles/` (a ordem importa: um arquivo pode sobrescrever o anterior). Veja a seção `src/styles/` abaixo. |

## `src/context/`

| Arquivo | O que é |
| --- | --- |
| `src/context/AuthContext.jsx` | `AuthProvider` e hook `useAuth()`. Busca a sessão do Supabase ao abrir e escuta mudanças de login. Expõe `user`, `session` e `isAuthReady`. |

## `src/hooks/`

| Arquivo | O que é |
| --- | --- |
| `src/hooks/useGeolocation.js` | Pede a localização ao navegador (alta precisão, timeout 20 s). Rejeita leituras com precisão pior que 1 km, guarda a última posição no `localStorage` por 30 min. Retorna `coordinates`, `status` (`idle`, `loading`, `granted`, `cached`, `denied`, `unavailable`), `hasLocation`, `errorMessage` e `requestLocation()`. |
| `src/hooks/useFlip.js` | Faz os itens da lista deslizarem para o novo lugar quando o filtro ou a busca muda (técnica FLIP). Usado em `BarList`; cada card tem `data-flip-id`. |

## `src/services/` — acesso a dados

| Arquivo | O que é |
| --- | --- |
| `src/services/supabaseClient.js` | Cria o cliente Supabase a partir das variáveis `VITE_*`. Exporta `supabase` (ou `null`) e `isSupabaseConfigured`. |
| `src/services/barsService.js` | `fetchBars()` (só estabelecimentos com `is_listed = true`) e `fetchBarById(id)` (um estabelecimento, listado ou não — para a página avulsa). `fetchBars()`: busca bares com categorias, itens, promoções e eventos numa consulta só; filtra promoções vigentes e eventos futuros (sem hora de fim, o evento vale por 4 h); promoções que estão rolando agora vêm primeiro; promoções e eventos vêm com `*`, então leem `weekdays`/`dailyStart`/`dailyEnd` (promoção que se repete) e `inStory` (`show_in_story`; sem a coluna, true); converte para o formato do front (inclui `createdAt` e `updatedAt` = mudança mais recente no perfil, cardápio, promoções ou eventos, para os selos "Novo" e "Atualizado hoje"). Tem limite de 15 s. **Se o banco falhar, lança erro** (nunca devolve bares de exemplo em produção); banco sem bares ativos devolve lista vazia. `mockBars` só é usado rodando localmente (`npm run dev`) sem as variáveis do Supabase. |
| `src/services/billingService.js` | Mensalidade: `fetchBarSubscription` (situação do bar para o painel do dono; `null` se a migração não foi aplicada), `startSubscription` (chama `/api/billing-subscribe` com o login), `fetchBillingOverview` e `adminSetBilling` (aba Financeiro do admin), `formatMoney`, `formatDay`, `maskCpfCnpj`. |
| `src/services/businessService.js` | Tudo do painel do dono: `fetchBusinessAccess` (vínculos e pedidos de acesso do usuário), `createBarClaim` (pedir acesso a um bar), `fetchManagedBarData`, `updateManagedBar` (perfil e endereço), `replaceManagedMenu`, `replaceManagedPromotions` (com dias da semana e horário da promoção que se repete), `replaceManagedEvents` (via funções RPC). Promoções e eventos levam `inStory` (entra nos stories). Converte endereço antigo em texto para campos estruturados. |
| `src/services/signupService.js` | Cadastro "Tenho um bar": `fetchMySignups` (pedidos do usuário), `uploadSignupImage` (reduz e envia a foto para `cadastros/<usuário>/`) e `createBarSignup`. Se a tabela ainda não existir no banco, devolve lista vazia. |
| `src/services/adminService.js` | Painel admin: `checkIsAdmin`, `fetchPendingCount`, `fetchAdminOverview` (cadastros, pedidos de acesso pendentes, todos os bares com "tem dono?"), `approveSignup`, `rejectSignup`, `reviewClaim`, `setBarListed` e `slugify` (nome → id da página `/r/<id>`). |
| `src/services/businessImageService.js` | `uploadBusinessCoverImage(barId, file, folder)`: valida tipo (JPG/PNG/WebP) e tamanho (8 MB) e envia para o bucket `bar-images` em `<bar>/` (capa) ou `<bar>/stories/`. `uploadBusinessStoryImage(barId, file)`: reduz a foto no celular (`shrinkImage`, também usada no cadastro) (WebP, até 1080×1920) e envia para `stories/`, que expira em 8 horas. Devolve o link público. Desde 12/12/2026 o painel não usa mais `uploadBusinessStoryImage` (o story é a foto do bar); ficou para o caso de voltar. |
| `src/services/analyticsService.js` | Métricas anônimas. `recordBarEvent` grava `view`, `whatsapp`, `phone`, `route_google`, `route_waze`, `favorite`, `story_view` ou `story_open` com um id de sessão aleatório; `recordBarViewOnce` conta uma visualização por bar por sessão; `fetchBarMetrics`, `fetchBarDailyViews` (visitas por dia) chama `get_bar_metrics` (últimos 30 dias). |
| `src/services/authService.js` | Cadastro, login, logout, sessão, escuta de mudanças, recuperação e troca de senha, atualização de metadados do usuário — tudo pelo Supabase Auth. |
| `src/services/profilesService.js` | `fetchProfile` e `saveProfile` (upsert) na tabela `profiles`. |
| `src/services/reviewsService.js` | Avaliações: listar, criar e apagar. Com Supabase usa a tabela `reviews`; sem Supabase usa o `localStorage`. O nome do autor é preenchido pelo banco (trigger). |
| `src/services/addressService.js` | Endereço: formatar CEP, normalizar campos, buscar endereço no **ViaCEP**, listar estados e cidades no **IBGE**, montar endereço completo e chamar `/api/geocode-profile` para obter coordenadas. |

## `src/utils/`

| Arquivo | O que é |
| --- | --- |
| `src/utils/format.js` | `formatCurrency` (R$), `getStartingPrice` (menor preço do cardápio), `normalizeText` (minúsculas sem acento, para busca), `formatEventWhen` (data curta de evento: "Hoje · 21h", "Sáb · 19h"). |
| `src/utils/openingHours.js` | **Aberto/fechado automático** (com `isClosingSoon` nos últimos `CLOSING_SOON_MINUTES` = 30 min). `getOpenStatus(textoDoHorario, abertoManual, agora)` lê o horário em texto ("Seg a qui: 17h-00h \| Sex e sab: 17h-02h", "Ter a dom: 15h-01h", "Seg, Qua e Sex: 18h30-02h", "Todos os dias: 16h-01h", vários horários no mesmo dia com "e"), sempre no fuso de Brasília, entende fechamento depois da meia-noite e devolve `{ isOpen, isAutomatic, detail }` — `detail` é "Fecha às 02h", "Abre hoje às 18h", "Abre amanhã às 15h" ou "Abre seg às 11h". Se o texto não puder ser lido, usa o valor manual (`is_open`). Também exporta `parseOpeningHours`, `parseOpeningDays` e `formatClock`. |
| `src/utils/cravings.js` | **Chips de vontade** (`CRAVINGS`): Chopp, Petiscos, Música ao vivo, Happy hour e Drinks. Cada um tem `match(bar)` → `{ isMatch, menuMatches }`; comida/bebida devolvem os itens do cardápio com preço (o cartão mostra o mais barato). |
| `src/utils/schedule.js` | **Quando promoções e eventos acontecem** (12/12/2026). Promoção que se repete (`weekdays` + `dailyStart`/`dailyEnd`, vira a noite se o fim for antes do início): `getRecurringWindow`, `describeRecurring` ("Toda terça, 18h às 20h", "Seg a sex", "Ter, qui e sáb"), `formatWeekdays`, `formatTimeRange`. Para qualquer promoção: `getPromotionTiming` (no ar agora? começa/termina quando?), `isPromotionForToday`. Eventos: `getEventEnd` (sem fim = 4 h depois do início, `EVENT_FALLBACK_HOURS`), `isEventOver`. Selos: `getEventBadge`/`getPromotionBadge` → "Rolando agora" ou "Começa em 30 min" (até 60 min antes, `STARTS_SOON_MINUTES`), `formatBadge`. Textos em `texts/schedule.js`. |
| `src/utils/promotionTime.js` | **Contagem regressiva das promoções**: `getPromotionMinutesLeft` usa o fim cadastrado (`ends_at`), o fim do horário de hoje na promoção que se repete (só enquanto está rolando) ou o horário escrito no texto ("até 20h"); só devolve quando faltam até 4 h. `formatMinutesLeft` ("1h20", "35 min") e `getBarPromotions`. |
| `src/utils/today.js` | **O que está rolando hoje** (12/12/2026): `buildTodayItems(bares, agora, limite)` junta shows de hoje e promoções no ar ou que ainda começam hoje, com o selo ("Rolando agora", "Começa em 30 min", "Às 20h", "Acaba em 1h20"), o mais urgente primeiro. Usado no "Hoje em <cidade>" e na faixa "Hoje aqui" da página do bar. |
| `src/utils/freshness.js` | Selos de confiança: `isNewBar` (entrou há até 30 dias), `getUpdatedWhen` ("today"/"yesterday") e `latestDate`. |
| `src/utils/share.js` | **Compartilhar** o bar ("Bora no X?" + promoção do dia, se houver, + link `/r/<id>`). No celular abre a janela de compartilhar do aparelho; no computador abre o WhatsApp. |
| `src/utils/install.js` | **Instalar no celular** (12/12/2026). `setupInstall()` (em `main.jsx`) guarda o evento `beforeinstallprompt` do Android para o botão "Instalar" funcionar em um toque, conta as visitas (uma por sessão do navegador) e registra `public/sw.js`. `getInstallPlatform()` (ios/android/desktop), `isInAppBrowser()` (Instagram, Facebook, TikTok...), `isRunningInstalled()` (já aberto pela tela de início). `shouldShowInstallBanner()`: só no celular, a partir da **2ª visita**, nunca para quem já instalou, e some por **14 dias** depois de fechado (`dismissInstallBanner`). Tudo em `localStorage` com `try/catch`. |
| `src/utils/edgeFade.js` | **Bordas suaves** (12/12/2026). `setupEdgeFade()` (em `main.jsx`) marca as listas que rolam para o lado (stories, "Perto de você"/"Em destaque", abas do cardápio, abas do painel/admin, climas e stories da landing) com `data-fade` = `end` (no começo), `both` (no meio) ou `start` (no fim); `styles/edge-fade.css` desenha o degradê. Lista que cabe inteira não esmaece. Para incluir uma lista nova, acrescente a classe dela em `SELECTOR`. |
| `src/utils/recentSearches.js` | Buscas recentes (até 6) guardadas só no aparelho (`localStorage`, com `try/catch`). |
| `src/utils/vibes.js` | **Clima do lugar**: lista `VIBES` (Barzinho, Comer bem, Drinks, Música ao vivo, Festa, Date, Assistir jogo, Rooftop) e `barMatchesVibe(bar, id)` — vale o que o dono marcou em `bars.vibes`; "música ao vivo" e "assistir jogo" também são reconhecidos pelos próximos eventos (samba, show, jogo, telão...). |
| `src/utils/search.js` | Busca da tela principal (10/12/2026): `parseSearchQuery` (tira "de", "com"…, trata plural como "porções" → "porção" e ignora palavras genéricas como "porção", "drink" quando vêm com algo mais específico), `textMatchesQuery` (cada termo é começo de alguma palavra, sem acento) e `findMenuMatches` (itens do cardápio do bar que batem, mais baratos primeiro; o nome da categoria conta, então "drink" acha a categoria Drinks). Tudo no navegador, com o cardápio que `fetchBars` já traz; não há consulta extra ao banco. |
| `src/utils/geo.js` | `calculateDistanceKm` (fórmula de Haversine), `formatDistanceKm` ("850 m" / "1,9 km"), `isValidCoordinate`. |
| `src/utils/viewTransition.js` | `transitionRoute`: a foto do card cresce até virar a capa da página do bar (e volta), com a View Transitions API do navegador. Sem suporte, ou com "reduzir movimento", a troca é direta. Usado em `App.jsx`. |

## `src/data/`

| Arquivo | O que é |
| --- | --- |
| `src/data/mockBars.js` | 6 bares fictícios de Volta Redonda (Esquina 77, Boteco do Porto, Varanda Aurora, Marola Bar, Quintal Boa Prosa, Samba da Rua) com cardápio, promoção e horário. Usados só rodando localmente sem Supabase e como ilustração na landing. Alguns têm datas relativas a hoje (`createdAt`, `updatedAt`) e eventos de hoje, para os selos e o "Hoje em Volta Redonda" aparecerem no teste local. Telefones com DDD 11 (incorreto para a cidade). |
| `src/data/barCoordinates.js` | Endereços e coordenadas dos mesmos 6 bares. **Não é importado por nenhum arquivo** (código morto). |

## `src/assets/`

| Arquivo | O que é |
| --- | --- |
| `src/assets/bora-bar-icon.png` | Ícone da marca (pin coral com taça de martini), PNG com fundo transparente. Usado no cabeçalho do app, no login e no rodapé da landing, sem moldura. |
| `src/assets/bora-bar-logo-full.png` | Logo completo (pin + "BORA" + "BAR"), PNG transparente. Usado na landing. Ambos foram feitos a partir da arte original do dono (fundo preto removido). |
| `src/assets/bora-bar-bg-test.png` | Antigo fundo da landing no desktop (1,2 MB). Sem uso desde a landing nova (30/10/2026); pode ser apagado. |
| `src/assets/bora-bar-bg-mobile.png` | Antigo fundo da landing no celular (1,4 MB). Sem uso desde a landing nova (30/10/2026); pode ser apagado. |

## `src/pages/` — telas inteiras (cada uma é uma página do app)

| Arquivo | O que é |
| --- | --- |
| `LandingPage.jsx` | Página de entrada (sem hash), no visual da **Versão 3 "Bolso"** (30/10/2026): topo centralizado "Seu rolê começa…" com o final trocando sozinho, celular de demonstração que alterna lista → bar → story, etiquetas flutuando; **stories** "Hoje nos bares" (os mesmos `BarStories` do app, com os bares de exemplo); climas em cartões com foto (`#clima/<id>`); passos que se empilham ao rolar; bloco para donos; chamada final com brilho e anéis; rodapé; modal de login. Os links mortos do rodapé (Sobre, Termos, Privacidade, Instagram, TikTok) saíram. Estilo em `styles/landing-bolso.css`. **12/12/2026:** seções com `data-reveal` aparecem ao rolar (sobem de leve, uma parte depois da outra; com "reduzir movimento" ficam paradas). |
| `AuthPage.jsx` | Login, cadastro e "esqueci a senha" (`#login`). No cadastro coleta nome e endereço opcional, calcula coordenadas e salva nos metadados do usuário. Os erros do Supabase são traduzidos em `texts/authErrors.js`. |
| `PasswordResetPage.jsx` | Tela para definir nova senha ao voltar do link de recuperação enviado por e-mail. |
| `PromotionsPage.jsx` | Tela **Promoções** (`#promotions`, botão do meio do menu e atalho do cabeçalho), igual à da Versão 3: cartões das promoções (foto, bar · bairro, título, quando vale a que se repete, "Acaba em 1h20" quando falta pouco ou "Rolando agora"/"Começa em 30 min", aberto/fechado) e, embaixo, a **Agenda** com os próximos eventos de todos os bares (dia e dia da semana, nome do evento, bar, "Hoje às 20h30" e o selo "Rolando agora"/"Começa em 30 min"). Tocar abre a página do bar. Textos em `promotionsPage` de `src/texts/app.js`. |
| `ProfilePage.jsx` | Perfil do usuário (`#profile`): nome e endereço (para calcular distância sem GPS), sair da conta, e atalhos para a área do estabelecimento. Só para a conta admin: botão **"Admin do Bora Bar"** com o número de pedidos esperando. Desde 12/12/2026, item fixo **"Como instalar"** que abre o `InstallGuide`. |
| `BarSignupPage.jsx` | **Cadastro "Tenho um bar"** (`#cadastrar-bar`, exige login): formulário único com nome do bar, responsável, WhatsApp, foto (vira a capa), endereço por CEP e horário. Depois de enviar mostra **"Em análise"** com o botão "Avisar no WhatsApp" (mensagem pronta para o WhatsApp comercial); se recusado, mostra o motivo e "Corrigir e enviar de novo"; se aprovado, "Abrir meu painel". |
| `AdminPage.jsx` | **Painel admin** (`#admin`, só a conta em `app_admins`). Aba **Pedidos**: cadastros novos com foto, responsável, WhatsApp (abre a conversa), endereço, horário e o endereço da página `/r/<id>` editável; **Aprovar e criar o bar** (cria fora do guia e vincula o dono num toque) ou **Recusar** com motivo; pedidos de acesso a bar existente; últimas decisões. Aba **Bares**: todos os bares com a chave **"aparece no guia"** (`is_listed`) e o selo "Sem dono". Aba **Financeiro** (11/12/2026): recebido no mês, previsto por mês, filtros (atrasados, em teste, vencidos, em dia, cortesia) e cada bar com a situação, **Cobrar no WhatsApp** (mensagem pronta com o link da fatura), **Dar cortesia**, **Dar 30 dias grátis** e **Voltar a cobrar**. |
| `BusinessDashboard.jsx` | **Painel do dono** (`#business`, ≈1.470 linhas). Sem vínculo: cartão **"Seu bar ainda não está no Bora Bar? Cadastrar meu bar"** (leva ao `#cadastrar-bar`; mostra "em análise" ou "precisamos de um ajuste" quando já há cadastro) e, embaixo, formulário para pedir acesso a um bar que já existe (nome, telefone, CNPJ opcional, mensagem) e status dos pedidos. O editor de horário fica em `components/BusinessHoursEditor.jsx`. Com vínculo: seletor de bar e 5 abas — **Visão geral** (percentual do perfil completo, métricas de 30 dias, atalhos; "Ver minha página" abre `/r/<id>` e "QR Code para imprimir" abre `/r/<id>/qr` em nova aba), **Perfil público** (nome, foto por upload ou URL, endereço por CEP, editor de dias/horário com minutos, chave **"Aceito pedidos pelo WhatsApp"** (`takes_whatsapp_orders`), **clima do lugar** (botões, salva em `bars.vibes`), telefone, descrição, faixa de preço e o status aberto/fechado — automático pelo horário; a chave manual só aparece quando o horário não pode ser lido. O editor de horário edita só o primeiro trecho: horários com vários trechos ("Seg a qui… \| Sex e sab…") viram um só se o dono mexer), **Cardápio** (categorias e itens com preço e disponibilidade), **Promoções** e **Eventos** (com início, fim, preço e ativo). Cada aba salva com um botão. **Visão geral (30/10/2026):** capa com aberto/fechado automático e botões Ver minha página e QR Code; **Promoção de hoje** (publica em um toque, vale até 23h59; cada promoção no ar mostra "até 23h59" e tem **Editar**, que abre ali mesmo texto, "Vale até" e "Nos stories", e **Encerrar**); 4 números grandes (visitas, WhatsApp, rotas, ligações) + favoritos e stories; **gráfico de visitas por dia** da semana (`get_bar_daily_views`); qualidade do perfil; atalhos para as abas. **Stories (12/12/2026):** promoções e eventos não têm mais foto própria; cada um tem a chave **"Aparece nos stories no dia"**. Ao salvar uma promoção ou evento **novo** que vale para hoje (promoção "Toda semana" que inclui hoje, ou de uma data que pega hoje; evento de hoje ou amanhã), abre a pergunta **"Publicar nos stories?"** (`components/StoryPublishSheet.jsx`, sim já é o botão principal). A **Promoção de hoje** da visão geral tem a caixa **"Publicar também nos stories"** (marcada). A visão geral mostra "Viram seu story" e "Abriram o bar pelo story". **Datas (12/12/2026, `components/ScheduleFields.jsx`):** promoção escolhe **Toda semana** (botões Seg…Dom + horário; liga sozinha nesses dias até desligar; nova já vem no dia de hoje, 18h às 20h) ou **Uma data** (sem hora para terminar vale até 23h59). Evento: dia com atalhos Hoje/Amanhã/Sex/Sáb ou calendário, início com 18h/19h/20h/22h ou relógio, fim opcional ("Sem hora" = fica no app por 4 h). Prévia "Vai aparecer: Toda terça, 18h às 20h". Salvar sem dia marcado numa promoção que se repete mostra aviso. |
| `ForBusinessPage.jsx` | Página de vendas para donos (`#for-business`): benefícios, "como entrar" em 3 passos e o **Programa Parceiro Fundador** (30 dias grátis, 10 primeiros bares de Volta Redonda, sem preço publicado). O botão principal do topo é **"Cadastrar meu bar"** (`#cadastrar-bar`, desde 11/12/2026); "Falar no WhatsApp"/"Quero minha vaga" abrem o WhatsApp comercial (constante `SALES_WHATSAPP` em `src/texts/contact.js`, hoje 24 99219-6584) com mensagem pronta. No fim, atalho para quem já é parceiro entrar no painel. |
| `StandalonePage.jsx` | **Página avulsa do estabelecimento (`/r/<id>`)** — o "site" do restaurante/bar para QR Code e link no Instagram. Carrega um estabelecimento com `fetchBarById` (aparece no guia ou não), calcula aberto/fechado (a cada minuto) e distância (GPS do visitante, se ele tocar em "Ver distância") e renderiza **a mesma `BarDetails` do app** com `isStandalone` — design idêntico ao dos outros bares. Estados próprios: carregando, erro com "Tentar de novo" e "Página não encontrada". |
| `BarDetails.jsx` | Página do bar (`#bar/<id>`): foto, status, ações rápidas (WhatsApp, ligar, Google Maps, Waze — cada clique é registrado como métrica), sobre, endereço, horário, promoções, resumo, cardápio, próximos eventos e avaliações. Registra uma visualização por sessão. No topo: foto, nome, bairro e, logo abaixo, o selo de status (a faixa de preço fica só em "Sobre o lugar"). Mostra os atalhos do cardápio (`MenuNav`). Desde 12/12/2026: promoção que se repete mostra quando vale ("Toda terça, 18h às 20h") e o selo **Rolando agora**/**Começa em 30 min**; evento também ganha o selo. Desde 10/12/2026: botão **Compartilhar** no canto da foto, selo **"Novo no Bora Bar"**, **"Acaba em 1h20"** na promoção, selo **"Atualizado hoje/ontem"** no lugar de "Confira antes de sair" no cardápio e botão de compartilhar em cada item. Com `isStandalone` (página `/r/<id>`): sem "Voltar", "Favoritar" e avaliações; no botão de WhatsApp aparece uma dica discreta (visível também no celular): "Peça por aqui" se o estabelecimento aceita pedidos pelo WhatsApp (`takesWhatsappOrders`), senão "Tire suas dúvidas"; distância só com GPS do visitante (botão "Ver distância"). Sem telefone cadastrado, WhatsApp e Ligar aparecem desativados ("Em breve"). **Faixa "Hoje aqui"** (12/12/2026) logo abaixo da foto: show de hoje e promoção do dia com o selo de horário ("Começa em 20 min", "Acaba em 1h20"); tocar no show desce até a agenda (`#agenda`). Aparece também na página avulsa /r/. |
| `QrCodePage.jsx` | **Cartão de QR Code para imprimir** (`/r/<id>/qr`): nome do estabelecimento, QR para `/r/<id>`, "Aponte a câmera…", botões Imprimir e Baixar imagem (PNG 1200 px). Sem marca Bora Bar; estilo próprio para impressão. Usa a biblioteca `qrcode`. |

## `src/components/` — peças reutilizadas pelas telas

| Arquivo | O que é |
| --- | --- |
| `AppHeader.jsx` | Cabeçalho da lista: logo, atalho para as promoções de hoje (ícone de porcentagem com pontinho coral quando há promoção; antes era um sino sem função), saudação pelo horário + título "Qual vai ser hoje?" (ou o nome do clima/favoritos via prop `title`), campo de busca com sugestões (bar, bairro, cidade e comida/bebida do cardápio, com distância; a primeira opção "“caipirinha” no cardápio" lista todos os bares que têm o item, prop `menuMatchCount`) e botão de localização. Com a busca vazia e tocada mostra **Bateu vontade?** (Chopp, Petiscos...: um toque liga o filtro), **buscas recentes** (com "Limpar") e **mais procurados**; "Ir" do teclado guarda a busca. Abaixo da busca, a **linha de filtros** com o botão "Filtros" (`QuickFilters`); na linha "6 bares encontrados", o seletor **Lista / Mapa**. |
| `BillingCard.jsx` | Cartão da **mensalidade** na Visão geral do painel do dono: teste grátis ("Faltam 12 dias" + barra + **Assinar R$ 99,90/mês** com CPF/CNPJ), assinatura feita ("Grátis até 23/12"), em dia (próxima cobrança, "Ver fatura"), atrasada ("Pague até 14/12" + **Pagar agora**), fora do ar e cancelada. Atrasado/vencido aparece no topo; o resto, abaixo do cartão do bar. Cortesia não mostra nada. |
| `QuickFilters.jsx` | **Linha de filtros + gaveta "Filtros"** abaixo da busca (12/12/2026; substitui `FilterBar` e `CravingChips`). Uma linha só, que cabe inteira em 360 px: **Aberto agora · Promoção · Perto** (só texto) e o botão **Filtros** (ícone; o nome aparece a partir de 420 px). O botão abre uma gaveta de baixo para cima (`FiltersSheet`, via portal no `body`) com **Mais barato** e as vontades de `utils/cravings.js` (Chopp, Petiscos, Música ao vivo, Happy hour, Drinks; uma por vez), **Limpar** e **Ver N lugares**. Com algo ligado na gaveta, o botão fica coral com o número. |
| `BarList.jsx` | Grade de `BarCard`; mostra estado vazio próprio para favoritos, para "Aberto agora" sem nenhum bar aberto e para busca sem resultado. |
| `BarCard.jsx` | Card da lista (formato da Versão 2, mais compacto): foto à esquerda, selo aberto/fechado, nome, "distância · bairro · faixa de preço" (sem preço solto desde 10/12/2026; preço só na etiqueta do item buscado), e etiquetas do item do cardápio achado na busca (cinza, com preço e "+N" se houver mais), da promoção de hoje (coral) e do próximo evento (verde); botão de favoritar no canto. Mostra "Acaba em 1h20" embaixo da promoção quando falta pouco e o selo **Novo** sobre a foto. Desde 12/12/2026: promoção que se repete mostra "Rolando agora"/"Começa em 30 min" ou, fora do horário, quando vale ("Toda terça, 18h às 20h", em cinza); o evento troca o dia por "Rolando agora"/"Começa em 30 min". |
| `BarStories.jsx` | Bolinhas de **stories** "Hoje nos bares": um story por bar com promoção valendo hoje (a que se repete só no dia dela, com o horário na legenda) ou evento de hoje/amanhã (até 2 de cada; "Rolando agora"/"Começa em 30 min" no lugar do dia); só entra o que o dono deixou com "Aparece nos stories" (`inStory`); o fundo é sempre a **foto do bar** com as informações por cima (decisão do Marcus, 12/12/2026: nada de foto solta estilo Instagram). Quem tem novidade aparece primeiro; o já visto fica com anel cinza (guardado só no celular, em `localStorage`). Em tela cheia: progresso, avanço a cada 5 s, toque à esquerda/direita, pausa segurando, Esc fecha; botões **Ver o bar**, **Como chegar** e **WhatsApp** ("Tire suas dúvidas" ou "Peça por aqui"). Registra `story_view` (uma vez por bar e sessão) e `story_open`. Com `isPreview` (landing, bares de exemplo) não registra métrica nem mostra contato. |
| `src/utils/barLinks.js` | Links de um bar usados pela página do bar e pelos stories: `getPhoneDigits`, `getWhatsappLink` e `getRouteLinks` (Google Maps e Waze). |
| `TodayStrip.jsx` | Carrossel **"Hoje em <cidade>"**: shows de hoje e promoções no ar (de bares abertos) ou que se repetem e ainda começam hoje, o que está rolando ou acaba/começa logo primeiro ("Acaba em 1h20", "Começa em 30 min", "Hoje · 21h", "Rolando agora"). Desde 10/12/2026 é um **baralho de cartões**: passar o dedo para a esquerda tira o da frente e traz o próximo (desde 11/12/2026 o baralho fica **centrado** na tela e os de trás aparecem alternados à direita e à esquerda, levemente girados), para a direita volta; bolinhas mostram a posição; setas do teclado também funcionam; sem biblioteca. Tocar abre o bar. A lista vem de `utils/today.js`. |
| `InstallPrompt.jsx` | Aviso **"Instale o Bora Bar no seu celular"** (12/12/2026), em cima da barra de baixo da tela inicial, 6 s depois de abrir. Regras em `utils/install.js`. No Android com instalação em um toque o botão é **Instalar** (abre a janela do sistema); no iPhone e nos outros casos é **Ver como** (abre o `InstallGuide`). "Agora não" ou o X escondem por 14 dias. |
| `InstallGuide.jsx` | **Passo a passo para instalar** (12/12/2026), em folha que sobe de baixo (no computador, janela no meio). Abas iPhone/Android (começa no aparelho detectado), 3 passos com desenhos imitando a tela (o ponto a tocar pulsa em coral): iPhone = Compartilhar → "Adicionar à Tela de Início" → "Adicionar"; Android = 3 pontinhos → "Instalar app" → "Instalar". Se o Android permite, mostra antes **Instalar agora** (um toque). No navegador do Instagram/Facebook avisa para abrir no navegador primeiro. Abre pelo aviso e pelo Perfil. Exporta `useCanPromptInstall()`. |
| `BarMap.jsx` | **Mapa dos bares** (Leaflet + mapa do OpenStreetMap, sem chave, escurecido por filtro CSS): pinos com a foto (coral aberto, cinza fechado), ponto azul da pessoa; tocar no pino mostra um cartão que abre o bar. Respeita busca, filtros e chips. Carregado só quando a pessoa escolhe "Mapa". |
| `NearbyStrip.jsx` | Faixa compacta "Perto de você" (ou "Em destaque" sem localização): até 6 cartões pequenos que rolam para o lado, acima de "Todos os lugares". |
| `MenuCategory.jsx` | Uma categoria do cardápio com itens, descrição (se houver) e preços; cada categoria tem id `menu-<nome>` para os atalhos; traduz os nomes de categoria (`cervejas`, `drinks`, `porcoes`, `combos`) ignorando acento e maiúscula, então "porçoes" ou "Porcôes" aparecem como "Porções". |
| `Reviews.jsx` | Lista de avaliações com nota de 1 a 5, formulário para quem está logado e botão de apagar a própria avaliação. |
| `StoryPublishSheet.jsx` | Pergunta **"Publicar nos stories?"** do painel (12/12/2026). Um item: miniatura do story (foto do bar, nome, "Hoje tem"/"Promoção de hoje", título e quando) e os botões **Sim, publicar nos stories** / **Não, só salvar**. Vários itens: uma linha com caixa marcada para cada e **Salvar e publicar N nos stories** / **Não publicar nenhum**. Esc ou tocar fora volta sem salvar. |
| `StatusBadge.jsx` | Selo "Aberto"/"Fechado", com detalhe opcional ("· Fecha às 02h"). Fica **pêssego** nos últimos 30 min (`isClosingSoon`, "Fecha em 25 min"). |
| `TextEffects.jsx` | Efeitos de texto: `RevealWords` (palavra por palavra, usado no título da landing), `RotatingText` (frase que se alterna, no cartão do topo da landing) e `CountUp` (número que conta, no painel do dono). Todos respeitam "reduzir movimento". |
| `MenuNav.jsx` | **Atalhos do cardápio**: um botão por categoria (aparece com 3+ categorias), grudado no topo enquanto o cardápio está na tela; toque desliza suave até a categoria; a categoria visível fica destacada. **Uma linha só**: no celular desliza pro lado com o dedo (pontas esmaecidas, sem barra de rolagem), e a fileira anda sozinha para mostrar a categoria atual. |
| `BottomNav.jsx` | Menu fixo de baixo, só ícones; o da tela atual fica coral com um pontinho. **Início**: lista completa (limpa filtros). **Buscar (lupa)**: vai para a lista, sobe ao topo e deixa o campo de busca pronto para digitar. **Promoções** (ou **Cardápio** na página do bar): tela de promoções e agenda (`#promotions`, `PromotionsPage.jsx`). **Favoritos**: só os bares favoritados. **Perfil**: seu perfil, ou o login se não estiver logado. Os comportamentos ficam em `src/App.jsx` (`goBack`, `openSearch`, `showPromotions`, `showFavorites`, `openProfile`). |
| `AddressFields.jsx` | Campos de endereço do perfil do usuário: CEP com busca automática, UF e cidade por listas do IBGE, bairro. |
| `BarAddressFields.jsx` | Campos de endereço do estabelecimento no painel: CEP com busca, rua, número, complemento, bairro, cidade, estado. |
| `ScheduleFields.jsx` | **Datas e horários no painel** (12/12/2026): `WeekdayScheduleFields` (Seg…Dom em 7 botões, horário de início com "Dia todo" e de fim com "Até fechar") e `DateTimeFields` (dia com Hoje/Amanhã/próxima Sex/Sáb ou calendário do celular, início 18h/19h/20h/22h ou relógio, fim opcional; fim antes do início = dia seguinte). Os dois mostram a prévia "Vai aparecer: …". `buildDateRange` monta início/fim no formato do `datetime-local`. |
| `TimeBadge.jsx` | Selo **"Rolando agora"** (coral cheio, bolinha piscando) ou **"Começa em 30 min"**, a partir de `getEventBadge`/`getPromotionBadge`. Usado na página do bar e na tela de Promoções. |
| `BusinessHoursEditor.jsx` | Editor de horário (dias + abre/fecha) usado no painel e no cadastro "Tenho um bar". Grava o texto "Seg, Ter: 16h-1h" que `utils/openingHours.js` lê. Os rótulos dos dias ficam aqui porque são gravados no banco. |

## `src/styles/` — design (CSS)

Um arquivo por área da interface. `index.css` importa todos, na ordem da tabela. Para mudar a aparência de uma tela, abra o arquivo dela; as cores e fontes ficam em `base.css` (`:root`).

| Arquivo | O que tem |
| --- | --- |
| `index.css` | Fontes do Google (**Plus Jakarta Sans** para texto e **Instrument Serif** itálica para destaques) e a lista de imports (ordem importa). |
| `base.css` | **Identidade visual**: o acento do site inteiro é `--coral` (com `--coral-dark` e `--coral-soft`, o âmbar de preços e estrelas) e `--radius`. Troque aqui para mudar a cor em todas as telas (menos a landing, que tem as próprias cores em `landing.css`). O fundo do app é um cinza suave (--bg, #1b1b1b, igual à prévia da landing), com cards em --card e campos em branco translúcido; o preto fica só nos degradês sobre as fotos. Também tem as fontes (`--font-sans`, `--font-serif`) e reset. |
| `header.css` | Cabeçalho enxuto, busca arredondada, sugestões e filtros (chips coral). |
| `bar-card.css` | Card de bar (base), selo aberto/fechado, promoções. Na tela inicial o card é redesenhado por `home.css`. |
| `bar-details.css` | Página do bar: capa, faixa "Hoje aqui" (`details-today`, com bolinha que pulsa), ações rápidas, informações. |
| `account.css` | Login, perfil, endereço e botões padrão (`primary-action`, `secondary-action`). |
| `menu-events.css` | Cardápio, destaques e eventos. |
| `for-business.css` | Página "Para estabelecimentos". |
| `dashboard.css` | Painel do dono do bar. |
| `reviews.css` | Avaliações e campos de formulário. |
| `bottom-nav.css` | Menu fixo de baixo (celular). A partir de 760 px vira uma barra de rodapé de ponta a ponta, com os ícones no centro (antes ficava uma caixa solta no meio da tela, por cima dos cartões). |
| `responsive.css` | Ajustes de tela pequena (celular) e movimento reduzido — vários trechos de outras telas ficam aqui. |
| `extras.css` | Atalhos do cardápio, filtro por clima e ajustes finais. As pontas esmaecidas dos atalhos do cardápio agora vêm de `edge-fade.css`. |
| `dashboard-bolso.css` | **Painel do estabelecimento no visual da Versão 3** (30/10/2026), por cima de `dashboard.css`: painel sem caixa, abas em pílula presas no topo (no celular com ícone + nome), cartões arredondados, botão Salvar preso acima do menu e a visão geral nova (prefixo `pnl-`: capa com status, Promoção de hoje (com a edição ali mesmo, `pnl-promo-edit`), números, gráfico, atalhos, aviso). |
| `billing.css` | Mensalidade (11/12/2026): cartão do painel do dono (prefixo `bill-`, com formulário de CPF/CNPJ) e aba Financeiro do admin (prefixo `fin-`: dois totais, filtros em pílula, linhas por bar com selo colorido e botões). |
| `install.css` | Instalar no celular (12/12/2026): aviso da tela inicial (`install-banner`), folha do passo a passo (`install-sheet`, abas, passos numerados) e os desenhos das telas do celular (`install-mock`, ponto a tocar com pulso coral). |
| `edge-fade.css` | Bordas suaves (12/12/2026): degradê nas pontas das listas que rolam para o lado, conforme o `data-fade` posto por `utils/edgeFade.js`. Só esmaece o lado que ainda tem conteúdo; anima ao rolar. Degradê de 36 px (48 px nos cartões grandes, 28 px em filtros e abas). |
| `cadastro.css` | Cadastro "Tenho um bar" (prefixo `signup-`: cartão de entrada no painel, foto, situação em análise/aprovado/recusado) e painel admin (prefixo `adm-`: cartões de pedido, botões empilhados no celular, lista de bares com chave liga/desliga, aviso). |
| `story-publish.css` | Folha "Publicar nos stories?" (prefixo `story-publish-`, sobe de baixo no celular e vira janela no computador; miniatura 9:16 do story) e a caixa `pnl-story-check` da Promoção de hoje. |
| `schedule.css` | Datas e horários de promoções/eventos no painel (prefixo `schedule-`: "Toda semana / Uma data", 7 botões dos dias que cabem em 360 px, atalhos em 4 colunas, relógio/calendário, prévia) e os selos `time-badge` ("Rolando agora", "Começa em 30 min") e `bar-tag-schedule` no app. |
| `promotions.css` | Tela de Promoções e Agenda (`PromotionsPage.jsx`): cartão de promoção e linha da agenda com a data em destaque coral. |
| `descoberta.css` | Melhorias de 10/12/2026, um bloco por recurso: linha de filtros + gaveta "Filtros" (`quick-filters`, `filters-sheet`), Lista/Mapa, buscas recentes e mais procurados, "Hoje em…", contagem regressiva, selos Novo/Atualizado, compartilhar o bar e o mapa (Leaflet no tom do app). Ajustes para telas de 360 px no fim. |
| `home.css` | **Tela inicial no visual da Versão 3**: saudação e título, stories e o story em tela cheia, filtros compactos (os climas ficaram só na landing, em 30/10/2026), faixa "Perto de você" maior e o card da lista. Tudo escopado em `.home-page`. Corrige a cor do selo aberto/fechado no cartão da lista e no de promoções (antes "Aberto" ficava escuro sobre o cartão escuro). |
| `motion.css` | **Animações**: entrada das telas, cards da lista em sequência, resposta ao toque (botões, filtros, menu), pulo do coração e sugestões da busca. Tempos e curva em `base.css` (`--dur-fast`, `--dur-base`, `--ease-out`). Respeita "reduzir movimento". |
| `landing.css` | Regras antigas da página inicial; ainda usadas pelo modal de login e pela chamada final. Carregado por `pages/LandingPage.jsx`. |
| `landing-bolso.css` | **Landing nova (Versão 3)**, prefixo `lpb-`: topo, celular de demonstração, stories, climas, passos empilhados, bloco para donos, anéis da chamada final e rodapé. Carregado por `pages/LandingPage.jsx`. **12/12/2026:** espaço entre seções de 28–56 px (era 70–120 px em cima e embaixo), chamada final sem a altura mínima de 720 px herdada de `landing.css`, classes `lpb-reveal`/`is-in` da animação ao rolar. |

## `src/texts/` — textos (para editar sem mexer na tela)

Todo texto que o usuário vê fica aqui; as telas só importam e mostram. Para mudar uma frase, procure-a no arquivo da tela correspondente. Títulos com destaque vêm em duas partes (`titulo` e `destaque`).

| Arquivo | Tela / componente | O que tem |
| --- | --- | --- |
| `contact.js` | `ForBusinessPage` | WhatsApp comercial do Bora Bar, mensagem pronta e dados do Programa Parceiro Fundador (vagas, cidade). |
| `forBusiness.js` | `ForBusinessPage` | Benefícios, vantagens do fundador e passos "Como entrar". |
| `landing.js` | `LandingPage` | Menu, topo (com as frases que trocam), celular de demonstração, "Hoje nos bares", "Qual é o rolê de hoje?", "Como funciona", bloco para donos, chamada final, rodapé e modal de login. |
| `account.js` | `AuthPage`, `PasswordResetPage`, `ProfilePage` | Login/cadastro, nova senha e perfil. |
| `authErrors.js` | login, cadastro, senha | Mensagens de erro (Supabase → português). |
| `app.js` | `App`, `AppHeader`, `QuickFilters`, `BarList`, `BarCard`, `BarStories`, `NearbyStrip`, `TodayStrip`, `BarMap`, `PromotionsPage`, `BottomNav`, `StatusBadge` | Tela inicial do app (saudação, título), busca, filtros, stories, "Perto de você", cards, tela de promoções e agenda, menu de baixo, selo aberto/fechado. |
| `bar.js` | `BarDetails`, `Reviews`, `utils/share.js` | Página do bar, avaliações e a mensagem de compartilhar. |
| `dashboard.js` | `BusinessDashboard`, `ScheduleFields` | Painel do dono: abas, pedido de acesso, perfil, cardápio, promoções/eventos (com os textos de datas e horários em `timed`), visão geral. |
| `signup.js` | `BarSignupPage`, cartão do `BusinessDashboard` | Cadastro "Tenho um bar": formulário, erros, situação do pedido e mensagem pronta do WhatsApp. |
| `billing.js` | `BillingCard`, aba Financeiro do `AdminPage` | Mensalidade: textos do teste grátis, assinar, em dia, atrasado, fora do guia, erros do formulário; no admin, totais, selos, situação de cada bar e a mensagem de cobrança pelo WhatsApp. |
| `admin.js` | `AdminPage`, botão do `ProfilePage` | Painel admin: pedidos, recusar com motivo, bares e "aparece no guia"; `timeAgo` ("há 5 min"). |
| `install.js` | `InstallPrompt`, `InstallGuide`, botão do `ProfilePage` | Aviso "Instale o Bora Bar", passos do iPhone e do Android e palavras dos desenhos. |
| `schedule.js` | `utils/schedule.js` | Dias e horários de promoções/eventos: "Toda terça", "Seg a sex", "18h às 20h", "Rolando agora", "Começa em 30 min". |
| `misc.js` | `QrCodePage`, `StandalonePage`, `AddressFields`, `BarAddressFields`, `MenuNav` | Textos menores. |

Ficaram fora de `texts/` de propósito: os rótulos dos dias ("Seg", "Todos os dias") e do horário em `components/BusinessHoursEditor.jsx`, porque são gravados no banco e lidos por `utils/openingHours.js`; os nomes dos climas (`utils/vibes.js`) e das categorias do cardápio (`MenuCategory.jsx`), que também são dados; e os bares de exemplo (`data/mockBars.js`). Mensagens de `console.warn` seguem no código.
