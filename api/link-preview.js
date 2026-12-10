// Prévia do link da página avulsa (/r/<id>) no WhatsApp, Instagram, Facebook...
// Esses apps não executam o JavaScript do site: leem só as tags <meta> do HTML.
// O vercel.json manda para cá apenas os robôs de prévia (pelo User-Agent), então
// quem abre o link no navegador nunca passa por esta função.
// Aqui buscamos o estabelecimento no Supabase e devolvemos o index.html do site
// com título, descrição e foto dele nas tags Open Graph. Se algo falhar, a
// resposta ainda é uma página válida, só sem os dados do estabelecimento.

const FALLBACK_TITLE = "Bora Bar";
const FALLBACK_DESCRIPTION =
  "Bora Bar ajuda você a encontrar bares próximos com cardápio e preços antes de sair de casa.";

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function truncate(text, max) {
  const clean = String(text ?? "").replace(/\s+/g, " ").trim();
  return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

function firstHeader(value) {
  return String(Array.isArray(value) ? value[0] : value ?? "").split(",")[0].trim();
}

function readQueryId(req) {
  const fromQuery = req.query?.id;
  if (fromQuery) {
    return String(Array.isArray(fromQuery) ? fromQuery[0] : fromQuery);
  }
  const url = new URL(req.url ?? "/", "http://localhost");
  return url.searchParams.get("id") ?? url.pathname.match(/^\/r\/([^/]+)/)?.[1] ?? "";
}

async function fetchBar(barId) {
  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseKey = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

  if (!barId || !supabaseUrl || !supabaseKey) {
    return null;
  }

  const query = new URL(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/bars`);
  query.searchParams.set("id", `eq.${barId}`);
  query.searchParams.set("is_active", "eq.true");
  query.searchParams.set("select", "name,description,image_url,neighborhood,city");

  const response = await fetch(query, {
    headers: { apikey: supabaseKey, Accept: "application/json" },
    signal: AbortSignal.timeout(2500)
  });

  if (!response.ok) {
    return null;
  }

  const rows = await response.json();
  return Array.isArray(rows) ? rows[0] ?? null : null;
}

// Pega o index.html publicado (com os arquivos do build), para que uma pessoa
// confundida com robô ainda receba o site funcionando.
async function fetchIndexHtml(origin) {
  try {
    const response = await fetch(`${origin}/index.html`, {
      headers: { Accept: "text/html" },
      signal: AbortSignal.timeout(2000)
    });
    const type = response.headers.get("content-type") ?? "";
    if (response.ok && type.includes("text/html")) {
      const html = await response.text();
      // Em deploys de teste protegidos a Vercel devolve a tela de login dela.
      if (html.includes('<div id="root">')) {
        return html;
      }
    }
  } catch {
    // segue para o HTML mínimo
  }
  return null;
}

function minimalHtml(pageUrl) {
  const url = escapeHtml(pageUrl);
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="${escapeHtml(FALLBACK_DESCRIPTION)}" />
    <title>${FALLBACK_TITLE}</title>
  </head>
  <body>
    <p><a href="${url}">${url}</a></p>
  </body>
</html>
`;
}

export function buildPreviewTags(bar, pageUrl) {
  const title = escapeHtml(bar.name);
  const place = [bar.neighborhood, bar.city].filter(Boolean).join(", ");
  const description = escapeHtml(
    truncate(bar.description || `Cardápio, horários e contato${place ? ` — ${place}` : ""}.`, 180)
  );
  const image = bar.image_url ? escapeHtml(new URL(bar.image_url, pageUrl).href) : "";
  const url = escapeHtml(pageUrl);

  return [
    `<meta property="og:type" content="website" />`,
    `<meta property="og:locale" content="pt_BR" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
    image ? `<meta property="og:image" content="${image}" />` : "",
    image ? `<meta property="og:image:alt" content="${title}" />` : "",
    `<meta name="twitter:card" content="${image ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${title}" />`,
    `<meta name="twitter:description" content="${description}" />`,
    image ? `<meta name="twitter:image" content="${image}" />` : ""
  ]
    .filter(Boolean)
    .join("\n    ");
}

export function injectPreview(html, bar, pageUrl) {
  const title = escapeHtml(bar.name);
  const description = escapeHtml(truncate(bar.description, 180));

  let nextHtml = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${title}</title>`);

  if (description) {
    nextHtml = nextHtml.replace(
      /<meta\s+name="description"[\s\S]*?\/?>/i,
      `<meta name="description" content="${description}" />`
    );
  }

  return nextHtml.replace("</head>", `    ${buildPreviewTags(bar, pageUrl)}\n  </head>`);
}

export default async function handler(req, res) {
  const host = firstHeader(req.headers["x-forwarded-host"]) || firstHeader(req.headers.host);
  const proto = firstHeader(req.headers["x-forwarded-proto"]) || "https";
  const origin = `${proto}://${host}`;

  let barId = "";
  try {
    barId = decodeURIComponent(readQueryId(req));
  } catch {
    barId = "";
  }

  const pageUrl = `${origin}/r/${encodeURIComponent(barId)}`;
  const baseHtml = (await fetchIndexHtml(origin)) ?? minimalHtml(pageUrl);

  let html = baseHtml;
  try {
    const bar = await fetchBar(barId);
    if (bar) {
      html = injectPreview(baseHtml, bar, pageUrl);
    }
  } catch {
    html = baseHtml;
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
  res.setHeader("Vary", "User-Agent");
  res.status(200).send(html);
}
