const __minus = (s) => s.replace(/(%[0-9a-fA-F]{2})|[A-Z]+/g, (m, e) => (e ? e.toUpperCase() : m.toLowerCase()));
export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.hostname !== "www.tuwebpor99.es" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      url.hostname = "www.tuwebpor99.es";
      url.protocol = "https:";
      url.port = "";
      return Response.redirect(url.toString(), 301);
    }

    const destinoViejo = redireccionAntigua(url.pathname);
    if (destinoViejo) return Response.redirect(new URL(destinoViejo, url).toString(), 301);

    if ((request.method === "GET" || request.method === "HEAD") && !url.pathname.startsWith("/api/")) {
      let ruta = url.pathname;
      if (ruta.endsWith("/index.html")) ruta = ruta.slice(0, -10);
      if (!/\.[a-z0-9]{1,5}$/i.test(ruta) && !ruta.endsWith("/")) ruta += "/";
      if (!/\.[a-z0-9]{1,5}$/i.test(ruta)) ruta = __minus(ruta);
      if (ruta !== url.pathname) {
        url.pathname = ruta;
        return Response.redirect(url.toString(), 301);
      }
    }

    // El embudo de contratación habla con el panel a través de aquí. El
    // navegador del cliente nunca ve el panel ni su secreto: pide a su propio
    // dominio y el Worker reenvía firmando la llamada.
    if (url.pathname.startsWith("/api/solicitud")) {
      return contratacion(request, env, url);
    }

    const __r = await env.ASSETS.fetch(request);
    if (url.pathname.endsWith(".txt") && __r.headers.get("content-type") === "text/plain") {
      const __h = new Headers(__r.headers);
      __h.set("content-type", "text/plain; charset=utf-8");
      return new Response(__r.body, { status: __r.status, statusText: __r.statusText, headers: __h });
    }
    return __r;
  },
};

// URL de la web WordPress anterior que Google aún muestra.
function redireccionAntigua(ruta) {
  if (ruta.startsWith("/diseno-y-desarrollo-web/")) return "/diseno-web-barcelona/";
  if (ruta.startsWith("/category/") || ruta.startsWith("/tag/") || ruta.startsWith("/author/")) return "/blog/";
  const legales = { "/privacidad": "/politica-privacidad/", "/politica-de-privacidad": "/politica-privacidad/", "/cookies": "/politica-cookies/", "/politica-de-cookies": "/politica-cookies/", "/legal": "/aviso-legal/" };
  const sinBarra = ruta.replace(/\/+$/, "");
  if (legales[sinBarra]) return legales[sinBarra];
  return null;
}

const PANEL = "https://panel.neutralb.es/api/public/contratacion";

/** Rutas admitidas. Todo lo demás se rechaza sin llegar al panel. */
const RUTAS = [
  { metodo: "POST", re: /^\/api\/solicitud$/, destino: () => "" },
  { metodo: "GET", re: /^\/api\/solicitud\/([0-9a-f-]{36})$/, destino: (m) => `/${m[1]}` },
  { metodo: "PATCH", re: /^\/api\/solicitud\/([0-9a-f-]{36})$/, destino: (m) => `/${m[1]}` },
  { metodo: "GET", re: /^\/api\/solicitud\/([0-9a-f-]{36})\/contrato$/, destino: (m) => `/${m[1]}/contrato` },
  { metodo: "GET", re: /^\/api\/solicitud\/([0-9a-f-]{36})\/contrato\/pdf$/, destino: (m) => `/${m[1]}/contrato/pdf`, descarga: true },
  { metodo: "POST", re: /^\/api\/solicitud\/([0-9a-f-]{36})\/contrato$/, destino: (m) => `/${m[1]}/contrato` },
  { metodo: "POST", re: /^\/api\/solicitud\/([0-9a-f-]{36})\/pago$/, destino: (m) => `/${m[1]}/pago` },
  { metodo: "POST", re: /^\/api\/solicitud\/([0-9a-f-]{36})\/enlace$/, destino: (m) => `/${m[1]}/enlace` },
  { metodo: "POST", re: /^\/api\/solicitud\/([0-9a-f-]{36})\/adjuntos\/(tarifas|logo)$/, destino: (m) => `/${m[1]}/adjuntos/${m[2]}`, binario: true },
  { metodo: "DELETE", re: /^\/api\/solicitud\/([0-9a-f-]{36})\/adjuntos\/(tarifas|logo)\/([0-9a-f-]{36})$/, destino: (m) => `/${m[1]}/adjuntos/${m[2]}/${m[3]}` },
];

function json(obj, status) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

async function contratacion(request, env, url) {
  if (!env.WORKER_SECRET) {
    return json({ error: "Contratación no configurada: falta WORKER_SECRET en el Worker." }, 503);
  }

  let destino = null;
  let binario = false;
  let descarga = false;
  for (const r of RUTAS) {
    if (r.metodo !== request.method) continue;
    const m = url.pathname.match(r.re);
    if (m) { destino = r.destino(m); binario = !!r.binario; descarga = !!r.descarga; break; }
  }
  if (destino === null) return json({ error: "Ruta no válida" }, 404);

  if (request.method !== "GET") {
    const ip = request.headers.get("cf-connecting-ip") || "";
    const limite = url.pathname === "/api/solicitud" ? env.RL_ALTA : env.RL_ESCRITURA;
    if (limite && ip) {
      const { success } = await limite.limit({ key: ip });
      if (!success) return json({ error: "Demasiados intentos seguidos. Espera un minuto y vuelve a probar." }, 429);
    }
  }

  const cabeceras = new Headers({
    "content-type": "application/json",
    "x-worker-secret": env.WORKER_SECRET,
    // La IP del cliente final hace falta para la prueba de aceptación del
    // contrato: la del panel sería la de Cloudflare.
    "x-cliente-ip": request.headers.get("cf-connecting-ip") || "",
    "user-agent": request.headers.get("user-agent") || "",
  });

  let cuerpo;
  if (binario) {
    // Los adjuntos pasan en crudo. El tope lo pone Vercel, que corta por encima de 4,5 MB.
    cuerpo = await request.arrayBuffer();
    if (cuerpo.byteLength > 4 * 1024 * 1024) return json({ error: "El archivo supera los 4 MB." }, 413);
    cabeceras.set("content-type", request.headers.get("content-type") || "application/octet-stream");
    cabeceras.set("x-file-name", request.headers.get("x-file-name") || "");
  } else {
    cuerpo = request.method === "GET" ? undefined : await request.text();
    if (cuerpo && cuerpo.length > 250000) return json({ error: "Demasiados datos" }, 413);
  }

  try {
    const res = await fetch(`${PANEL}${destino}`, {
      method: request.method,
      headers: cabeceras,
      body: cuerpo,
    });
    if (descarga && res.ok) {
      return new Response(res.body, {
        status: 200,
        headers: {
          "content-type": res.headers.get("content-type") || "application/pdf",
          "content-disposition": res.headers.get("content-disposition") || "attachment",
          "cache-control": "no-store",
        },
      });
    }
    const texto = await res.text();
    return new Response(texto, {
      status: res.status,
      headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
    });
  } catch (e) {
    return json({ error: "No hemos podido guardar ahora mismo. Inténtalo en un momento." }, 502);
  }
}
