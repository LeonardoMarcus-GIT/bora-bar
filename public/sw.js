// Service worker do Bora Bar: existe para o app poder ser instalado no celular.
// De propósito NÃO guarda nada em cache: cada abertura busca a versão mais nova
// do site (nada de tela velha depois de um deploy). Sem internet, mostra um
// aviso simples em vez da página de erro do navegador.

const OFFLINE_HTML = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Bora Bar</title>
<style>
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#1b1b1b;color:#fff8f0;
    font-family:system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;padding:24px;box-sizing:border-box}
  h1{font-size:22px;margin:0 0 8px} p{color:#aaa59d;margin:0 0 20px;line-height:1.45}
  button{border:0;border-radius:999px;background:#ff715b;color:#1b1b1b;font-weight:700;font-size:16px;padding:12px 22px}
</style></head>
<body><main><h1>Sem internet</h1><p>Confira sua conexão e tente de novo.</p>
<button onclick="location.reload()">Tentar de novo</button></main></body></html>`;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (event) => {
  // Só a abertura de páginas passa por aqui; imagens, Supabase e /api seguem direto.
  if (event.request.mode !== "navigate") return;

  event.respondWith(
    fetch(event.request).catch(
      () => new Response(OFFLINE_HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } })
    )
  );
});
