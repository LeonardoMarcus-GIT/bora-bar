# Ciclo de trabalho atual (ainda não enviado ao GitHub)

Lista, em ordem, de tudo que foi feito localmente neste ciclo. Quando o Marcus
pedir para subir, cada item vira um commit, na mesma ordem, num branch só deste
ciclo, para o histórico mostrar a linha do tempo do trabalho.

| # | Data | O que foi feito | Arquivos |
|---|------|-----------------|----------|
| 1 | 2026-12-10 | Busca por comida e bebida: a barra de busca encontra itens do cardápio ("caipirinha", "porção de peixe", "quero tomar um martini"), mostra os bares que têm o item, com o preço, do mais perto para o mais longe. Aceita sem acento e plural. | src/utils/search.js (novo), src/App.jsx, src/components/AppHeader.jsx, src/components/BarCard.jsx, src/styles/home.css, src/texts/app.js, docs/PLANO.md |
| 2 | 2026-12-10 | Sugestões da busca por cardápio mais claras (pedido do Marcus): a primeira opção vira "Onde tem chope · 5 bares com isso no cardápio · Ver", em destaque coral; cada item mostra o bar e o bairro embaixo (ou "Em 2 bares") e o preço à direita ("a partir de R$ 8,90" quando há mais de um bar), no lugar de "Tem em 1 bar · desde R$ 12". No cartão do bar o preço do item fica sempre visível. | src/App.jsx, src/components/AppHeader.jsx, src/components/BarCard.jsx, src/styles/header.css, src/styles/home.css, src/texts/app.js |
| 3 | 2026-12-10 | Busca entende grafias diferentes: chope/chopp/choppe, drink/drinque, whisky/uísque/wisky. | src/utils/search.js |
| 4 | 2026-12-10 | Número de bares em destaque na sugestão "Onde tem chope": número em coral e negrito, com espaço antes de "bares com isso no cardápio". | src/components/AppHeader.jsx, src/texts/app.js, src/styles/header.css |
| 5 | 2026-12-10 | "A partir de" no cartão do bar: com várias opções do item buscado, a etiqueta mostra "a partir de R$ 9,90" (menor preço); com uma opção, nome e preço. Na busca por cardápio, o "desde R$" da linha de cima sai para não mostrar dois preços. | src/components/BarCard.jsx, src/texts/app.js, src/styles/home.css |
| 6 | 2026-12-10 | Correção: "Aberto · Fecha às…" ficava quase invisível (letra escura no fundo escuro) nos cartões da lista e da tela de Promoções. Agora coral (aberto), rosa-claro (fechando) e cinza-claro (fechado). | src/styles/home.css |
| 7 | 2026-12-10 | Chips de vontade abaixo da busca: Chopp, Petiscos, Música ao vivo, Happy hour e Drinks. Um toque filtra os bares; em comida/bebida o cartão mostra o item com o preço. Só aparecem chips que têm bar. | src/utils/cravings.js (novo), src/components/CravingChips.jsx (novo), src/App.jsx, src/components/AppHeader.jsx, src/texts/app.js, src/styles/descoberta.css (novo), src/styles/index.css |
| 8 | 2026-12-10 | Buscas recentes e mais procurados: tocar na busca vazia mostra as últimas buscas (salvas só no celular, com "Limpar") e os itens mais procurados que existem nos cardápios. O "Ir" do teclado guarda a busca. | src/utils/recentSearches.js (novo), src/App.jsx, src/components/AppHeader.jsx, src/texts/app.js, src/styles/descoberta.css |
| 9 | 2026-12-10 | "Hoje em Volta Redonda": carrossel na tela inicial com os shows de hoje e as promoções no ar, o que acaba logo primeiro. | src/components/TodayStrip.jsx (novo), src/App.jsx, src/texts/app.js, src/styles/descoberta.css |
