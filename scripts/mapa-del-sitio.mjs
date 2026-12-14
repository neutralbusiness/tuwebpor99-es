#!/usr/bin/env node
// Mapa del sitio visual (/mapa-del-sitio/, /ca/mapa-del-lloc/, /en/site-map/), como el de insurgical.es.
// Sin dependencias. Uso: node scripts/mapa-del-sitio.mjs <carpeta servida>   (dist/, public/ o .)
// - Lista las páginas del sitemap (y las legales) leyendo su <h1>/<title> y las ordena en árbol.
// - Usa una página legal de la propia web como molde: misma cabecera, pie y estilos.
// - noindex,follow; no entra en el sitemap.
// - Añade «Mapa del sitio» al pie de todas las páginas (idempotente).
// - En el navegador completa la lista con lo que aparezca nuevo en /sitemap.xml (p. ej. entradas del blog).
import fs from "node:fs";
import path from "node:path";

const DIR = path.resolve(process.argv[2] || "public");
if (!fs.existsSync(DIR)) { console.error(`mapa-del-sitio: no existe ${DIR}`); process.exit(0); }

const TXT = {
  es: { slug: "mapa-del-sitio", nombre: "Mapa del sitio", intro: (d) => `Todas las páginas de ${d}, ordenadas por secciones. Cada nombre es un enlace.`,
        filtrar: "Filtrar páginas", ph: "Escriba para buscar…", paginas: "páginas", portada: "Inicio", otras: "Otras páginas", blog: "Blog", legales: "Información legal", nuevas: "Novedades", migas: "Migas de pan", ninguna: "Ninguna página coincide." },
  ca: { slug: "mapa-del-lloc", nombre: "Mapa del lloc", intro: (d) => `Totes les pàgines de ${d}, ordenades per seccions. Cada nom és un enllaç.`,
        filtrar: "Filtrar pàgines", ph: "Escriviu per cercar…", paginas: "pàgines", portada: "Inici", otras: "Altres pàgines", blog: "Blog", legales: "Informació legal", nuevas: "Novetats", migas: "Engrunes", ninguna: "Cap pàgina no coincideix." },
  en: { slug: "site-map", nombre: "Site map", intro: (d) => `Every page on ${d}, organised by section. Each name is a link.`,
        filtrar: "Filter pages", ph: "Type to search…", paginas: "pages", portada: "Home", otras: "Other pages", blog: "Blog", legales: "Legal information", nuevas: "New", migas: "Breadcrumb", ninguna: "No page matches." },
};
const IDIOMAS_PREFIJO = ["ca", "en", "fr", "pt", "it", "de", "ar"];
const SLUGS_MAPA = new Set(Object.values(TXT).map((t) => t.slug));
const LEGAL_RE = /(aviso-legal|avis-legal|legal-notice|legal|privacidad|privacitat|privacy|cookies?|condiciones|condicions|terminos|terms|rgpd|politica-de|politica-)/i;
const EXCLUIR_RE = /(^|\/)(404|gracias|solicitud-recibida|thank-you|gracies|graciès|admin|wp-admin|embed|livechat|reservar|demo)(\/|\.html|$)/i;

const leer = (f) => fs.readFileSync(f, "utf8");
const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", aacute: "á", eacute: "é", iacute: "í", oacute: "ó", uacute: "ú", ntilde: "ñ", Aacute: "Á", Eacute: "É", Iacute: "Í", Oacute: "Ó", Uacute: "Ú", Ntilde: "Ñ", uuml: "ü", ccedil: "ç", agrave: "à", egrave: "è", ograve: "ò", middot: "·", raquo: "»", laquo: "«", ndash: "–", mdash: "—", euro: "€", iexcl: "¡", iquest: "¿" };
const desent = (s) => s.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16))).replace(/&([a-z]+);/gi, (m, n) => ENT[n] ?? m);
const texto = (html) => desent(html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();

// ── 1. Ficheros HTML y su URL ──
function recorrer(d, out = []) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith(".") || e.name === "node_modules" || e.name === "_astro") continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) recorrer(p, out);
    else if (e.name.endsWith(".html")) out.push(p);
  }
  return out;
}
const todos = recorrer(DIR);
const urlDe = (f) => {
  let r = "/" + path.relative(DIR, f).split(path.sep).join("/");
  if (r.endsWith("/index.html")) r = r.slice(0, -10);
  return r;
};
const ficheroDe = new Map(todos.map((f) => [urlDe(f), f]));
const porUrl = (u) => {
  u = u.split("#")[0].split("?")[0];
  if (ficheroDe.has(u)) return u;
  if (!u.endsWith("/") && ficheroDe.has(u + "/")) return u + "/";
  if (u.endsWith("/") && ficheroDe.has(u.slice(0, -1) + ".html")) return u.slice(0, -1) + ".html";
  return null;
};

const portadaHtml = ficheroDe.has("/") ? leer(ficheroDe.get("/")) : "";
const canonPortada = (portadaHtml.match(/<link[^>]+rel=["']canonical["'][^>]*>/i) || [""])[0].match(/href=["']([^"']+)["']/i)?.[1] || "";
let ORIGEN = "";
try { ORIGEN = new URL(canonPortada).origin; } catch { /* sin canónica */ }
const DOMINIO = ORIGEN ? new URL(ORIGEN).hostname.replace(/^www\./, "") : path.basename(path.resolve(DIR, ".."));
const LANG_RAIZ = ((portadaHtml.match(/<html[^>]*\slang=["']([a-z]{2})/i) || [])[1] || "es").toLowerCase();

// ── 2. Páginas a listar: sitemap (si lo hay) + legales ──
function locsSitemap() {
  const vistos = new Set(), locs = [];
  const cola = fs.readdirSync(DIR).filter((n) => /^sitemap.*\.xml$/i.test(n)).map((n) => path.join(DIR, n));
  while (cola.length) {
    const f = cola.shift();
    if (vistos.has(f) || !fs.existsSync(f)) continue;
    vistos.add(f);
    const x = leer(f);
    for (const m of x.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)) {
      const loc = desent(m[1]);
      let p; try { p = new URL(loc, ORIGEN || "https://x.invalid").pathname; } catch { continue; }
      if (/\.xml$/i.test(p)) cola.push(path.join(DIR, p.replace(/^\//, "")));
      else locs.push(decodeURI(p));
    }
  }
  return locs;
}
const meta = (html, re) => (html.match(re) || [])[1] || "";
const noindex = (html) => /<meta[^>]+name=["']robots["'][^>]+content=["'][^"']*noindex/i.test(html);
// Nombre corto de la página: último elemento de sus migas (JSON-LD BreadcrumbList o <nav> de migas).
function miga(html, u) {
  if (u === "/" || /^\/[a-z]{2}\/$/.test(u)) return "";
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let j; try { j = JSON.parse(m[1]); } catch { continue; }
    const pila = [j];
    while (pila.length) {
      const x = pila.pop();
      if (!x || typeof x !== "object") continue;
      if (Array.isArray(x)) { pila.push(...x); continue; }
      if (x["@type"] === "BreadcrumbList" && Array.isArray(x.itemListElement) && x.itemListElement.length > 1) {
        const it = [...x.itemListElement].sort((a, b) => (a.position || 0) - (b.position || 0)).pop();
        const n = it?.name || it?.item?.name;
        if (n && String(n).length <= 80) return desent(String(n)).trim();
      }
      if (x["@graph"]) pila.push(x["@graph"]);
    }
  }
  const nav = html.match(/<(nav|ol|ul|div)\b[^>]*(aria-label=["'][^"']*(miga|breadcrumb|engrun)[^"']*["']|class=["'][^"']*(breadcrumb|migas)[^"']*["'])[^>]*>([\s\S]*?)<\/\1>/i);
  if (nav) {
    const items = [...nav[0].matchAll(/<(li|a|span)\b[^>]*>([\s\S]*?)<\/\1>/gi)].map((m) => texto(m[2])).filter((s) => s && s.length > 1 && !/^[›>/»·|]$/.test(s));
    const n = items.pop();
    if (n && n.length <= 80) return n;
  }
  return "";
}
const slugMapa = (u) => SLUGS_MAPA.has(u.split("/").filter(Boolean).pop() || "");

// Sitemap + todas las páginas indexables del disco (hay sitemaps incompletos o servidos por el Worker).
const delSitemap = new Set(locsSitemap().map(porUrl).filter(Boolean));
let candidatas = [...delSitemap, ...ficheroDe.keys()];
const conSitemap = false;
for (const u of ficheroDe.keys()) if (LEGAL_RE.test(u.split("/").filter(Boolean).pop() || "") && u.split("/").filter(Boolean).length <= 2) candidatas.push(u);
const webEnCortina = noindex(portadaHtml); // web entera sin indexar: se listan todas igual
const paginas = new Map();
for (const u of new Set(candidatas)) {
  if (slugMapa(u) || EXCLUIR_RE.test(u)) continue;
  const html = leer(ficheroDe.get(u));
  const esLegal = LEGAL_RE.test(u.split("/").filter(Boolean).pop() || "");
  if (!delSitemap.has(u) && noindex(html) && !esLegal && !webEnCortina) continue;
  if (!delSitemap.has(u) && /\.html$/.test(u) && ficheroDe.has(u.replace(/\.html$/, "/"))) continue;
  if (/http-equiv=["']refresh["']/i.test(html) && html.length < 3000) continue;
  let t = miga(html, u);
  if (!t) t = texto(meta(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i));
  if (!t || t.length > 80) t = desent(meta(html, /<title[^>]*>([\s\S]*?)<\/title>/i)).split(/\s[|·—–-]\s/)[0].trim() || t;
  if (!t) t = decodeURIComponent(u.split("/").filter(Boolean).pop() || DOMINIO).replace(/[-_]+/g, " ").replace(/\.html$/, "");
  paginas.set(u, { url: u, titulo: t.length > 110 ? t.slice(0, 107) + "…" : t, legal: esLegal });
}

// ── 3. Idiomas ──
const prefijos = IDIOMAS_PREFIJO.filter((c) => c !== LANG_RAIZ && ficheroDe.has(`/${c}/`));
const idiomaDe = (u) => { const s = u.split("/")[1]; return prefijos.includes(s) ? s : LANG_RAIZ; };
const idiomas = [LANG_RAIZ, ...prefijos];
const textosDe = (l) => TXT[l] || TXT.en;
const urlMapa = (l) => (l === LANG_RAIZ ? "" : `/${l}`) + `/${textosDe(l).slug}/`;

// ── 4. Árbol ──
function arbol(lista, pref) {
  const raiz = { hijos: new Map() };
  for (const p of lista) {
    const segs = p.url.slice(pref.length).split("/").filter(Boolean);
    let n = raiz;
    segs.forEach((s, i) => {
      if (!n.hijos.has(s)) n.hijos.set(s, { seg: s, hijos: new Map() });
      n = n.hijos.get(s);
      if (i === segs.length - 1) n.pagina = p;
    });
  }
  return raiz;
}
const nombreNodo = (n) => n.pagina?.titulo || decodeURIComponent(n.seg).replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const ordenar = (ns) => [...ns].sort((a, b) => nombreNodo(a).localeCompare(nombreNodo(b), "es", { sensitivity: "base" }));
const contar = (n) => (n.pagina ? 1 : 0) + [...n.hijos.values()].reduce((a, h) => a + contar(h), 0);
function rama(n) {
  if (!n.hijos.size) return "";
  return "<ul>" + ordenar(n.hijos.values()).map((h) => {
    const et = h.pagina ? `<a href="${esc(h.pagina.url)}">${esc(h.pagina.titulo)}</a>` : `<span>${esc(nombreNodo(h))}</span>`;
    return `<li>${et}${rama(h)}</li>`;
  }).join("") + "</ul>";
}

function cuerpo(l) {
  const t = textosDe(l), pref = l === LANG_RAIZ ? "" : `/${l}`;
  const lista = [...paginas.values()].filter((p) => idiomaDe(p.url) === l);
  const legales = lista.filter((p) => p.legal && p.url !== pref + "/");
  const resto = lista.filter((p) => !legales.includes(p));
  const raiz = arbol(resto.filter((p) => p.url !== pref + "/"), pref);
  const portada = paginas.get(pref + "/") || (pref ? null : null);
  const secciones = [], sueltas = [];
  let blog = null;
  for (const n of ordenar(raiz.hijos.values())) {
    if (/^(blog|noticias|articulos|guias|news)$/i.test(n.seg) && n.hijos.size) blog = n;
    else if (n.hijos.size) secciones.push(n);
    else sueltas.push(n);
  }
  secciones.sort((a, b) => contar(b) - contar(a) || nombreNodo(a).localeCompare(nombreNodo(b), "es"));
  const tarjeta = (titulo, url, interior, clase = "") =>
    `<li class="nbmapa-t${clase}">${url ? `<a class="nbmapa-s" href="${esc(url)}">${esc(titulo)}</a>` : `<span class="nbmapa-s">${esc(titulo)}</span>`}${interior}</li>`;
  const tarjetas = [];
  if (portada) tarjetas.push(tarjeta(portada.titulo && portada.titulo.length < 70 ? portada.titulo : t.portada, portada.url, "", " nbmapa-raiz"));
  for (const n of secciones) tarjetas.push(tarjeta(nombreNodo(n), n.pagina?.url, rama(n)));
  if (sueltas.length) tarjetas.push(tarjeta(t.otras, "", "<ul>" + sueltas.map((n) => `<li><a href="${esc(n.pagina.url)}">${esc(n.pagina.titulo)}</a></li>`).join("") + "</ul>"));
  if (blog) tarjetas.push(tarjeta(blog.pagina?.titulo || t.blog, blog.pagina?.url, rama(blog), " nbmapa-blog"));
  tarjetas.push(`<li class="nbmapa-t nbmapa-nuevas" hidden><span class="nbmapa-s">${esc(t.nuevas)}</span><ul></ul></li>`);
  const legalHtml = legales.length
    ? `<div class="nbmapa-legal"><h2>${esc(t.legales)}</h2><ul>${legales.sort((a, b) => a.titulo.localeCompare(b.titulo, "es")).map((p) => `<li><a href="${esc(p.url)}">${esc(p.titulo)}</a></li>`).join("")}</ul></div>`
    : "";
  return { html: `<ul class="nbmapa-arbol">${tarjetas.join("")}</ul>${legalHtml}`, total: lista.length };
}

// ── 5. Molde y página ──
function molde(l) {
  const pref = l === LANG_RAIZ ? "" : `/${l}`;
  const urls = [...ficheroDe.keys()].filter((u) => idiomaDe(u) === l && !slugMapa(u));
  const pref1 = urls.filter((u) => /(aviso-legal|avis-legal|legal-notice|politica-de-privacidad|politica-privacidad|privacidad|privacitat|privacy)/i.test(u));
  const orden = [...pref1, ...urls.filter((u) => LEGAL_RE.test(u)), ...urls.filter((u) => u !== pref + "/" && !EXCLUIR_RE.test(u)), pref + "/"];
  const validas = orden.filter((u) => ficheroDe.has(u));
  orden.length = 0; orden.push(...validas);
  for (const u of orden) {
    const html = leer(ficheroDe.get(u));
    if (/<main[\s>]/i.test(html) && /<\/main>/i.test(html)) return { u, html, modo: "main" };
  }
  for (const u of orden) {
    const html = leer(ficheroDe.get(u));
    if (/<\/header>/i.test(html) && /<footer[\s>]/i.test(html)) return { u, html, modo: "entre" };
  }
  return null;
}
const CSS = `<style id="nbmapa-css">
.nbmapa{padding:clamp(28px,5vw,56px) 0 clamp(40px,6vw,72px)}
.nbmapa-in{width:min(1200px,100%);margin:0 auto;padding:0 clamp(16px,4vw,32px);box-sizing:border-box}
.nbmapa h1{margin:0 0 .5rem}
.nbmapa .nbmapa-intro{margin:0 0 1rem;opacity:.85;max-width:70ch}
.nbmapa-barra{display:flex;flex-wrap:wrap;align-items:center;gap:.75rem 1.25rem;margin:0 0 1.5rem}
.nbmapa-barra label{display:flex;flex-direction:column;gap:.3rem;font-size:.9rem;flex:1 1 260px;max-width:420px}
.nbmapa-barra input{font:inherit;padding:.65rem .85rem;border:1px solid rgba(127,127,127,.45);border-radius:10px;background:#fff;color:#111;min-height:44px;box-sizing:border-box;width:100%}
.nbmapa-n{font-size:.9rem;opacity:.75}
.nbmapa-arbol{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:1rem}
.nbmapa-t{border:1px solid rgba(127,127,127,.28);border-radius:14px;padding:1rem 1.1rem;background:rgba(255,255,255,.6);min-width:0}
.nbmapa-raiz,.nbmapa-blog{grid-column:1/-1}
.nbmapa-blog>ul{columns:3 260px;column-gap:2rem}
.nbmapa-blog>ul>li{break-inside:avoid}
.nbmapa-s{display:inline-block;font-weight:700;font-size:1.05rem;text-decoration:none}
a.nbmapa-s:hover{text-decoration:underline}
.nbmapa-arbol ul{list-style:none;margin:.55rem 0 0;padding:0 0 0 .85rem;border-left:2px solid rgba(127,127,127,.22)}
.nbmapa-arbol ul ul{margin-top:.3rem}
.nbmapa-arbol li li{margin:.32rem 0;overflow-wrap:anywhere}
.nbmapa-arbol li li a{text-decoration:none}
.nbmapa-arbol li li a:hover{text-decoration:underline}
.nbmapa-legal{margin-top:2rem;padding-top:1.25rem;border-top:1px solid rgba(127,127,127,.28)}
.nbmapa-legal h2{font-size:1rem;margin:0 0 .6rem}
.nbmapa-legal ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:.4rem 1.5rem}
.nbmapa-vacio{margin:1rem 0;opacity:.8}
</style>`;
const JS = (l) => `<script>
(function(){var q=document.getElementById("nbmapa-q"),raiz=document.querySelector(".nbmapa"),vacio=document.querySelector(".nbmapa-vacio"),n=document.querySelector(".nbmapa-n");
function filtrar(){var v=(q.value||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,""),vis=0;raiz.querySelectorAll(".nbmapa-arbol li li,.nbmapa-legal li").forEach(function(li){var t=li.textContent.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");var ok=!v||t.indexOf(v)>-1;li.hidden=!ok;if(ok)vis++});raiz.querySelectorAll(".nbmapa-t").forEach(function(c){if(c.classList.contains("nbmapa-nuevas")&&!c.querySelector("li"))return;var t=c.textContent.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"");c.hidden=!!v&&t.indexOf(v)<0});vacio.hidden=!v||vis>0}
if(q)q.addEventListener("input",filtrar);
var pref=${JSON.stringify(l === LANG_RAIZ ? "" : "/" + l)},otros=${JSON.stringify(prefijos.filter((x) => x !== l))},ya={};raiz.querySelectorAll("a[href]").forEach(function(a){ya[a.getAttribute("href")]=1});
function enIdioma(p){var s=p.split("/")[1];return pref?p.indexOf(pref+"/")===0:otros.indexOf(s)<0&&${JSON.stringify(prefijos)}.indexOf(s)<0}
function leer(u,prof){return fetch(u,{credentials:"omit"}).then(function(r){return r.ok?r.text():""}).then(function(x){var locs=[].map.call(x.match(/<loc>[^<]+<\\/loc>/g)||[],function(m){return m.replace(/<\\/?loc>/g,"").trim()});var hijos=locs.filter(function(l){return /\\.xml$/i.test(l)});return Promise.all(prof<2?hijos.map(function(h){try{return leer(new URL(h).pathname,prof+1)}catch(e){return []}}):[]).then(function(rs){return locs.filter(function(l){return !/\\.xml$/i.test(l)}).concat([].concat.apply([],rs))})}).catch(function(){return []})}
leer("/sitemap.xml",0).then(function(locs){var caja=document.querySelector(".nbmapa-nuevas"),ul=caja.querySelector("ul"),k=0;locs.forEach(function(l){var p;try{p=decodeURI(new URL(l,location.origin).pathname)}catch(e){return}if(ya[p]||ya[p+"/"]||!enIdioma(p)||/${[...SLUGS_MAPA].join("|")}/.test(p))return;ya[p]=1;var s=p.split("/").filter(Boolean).pop()||"";var t=s.replace(/\\.html$/,"").replace(/[-_]+/g," ");t=t.charAt(0).toUpperCase()+t.slice(1);var li=document.createElement("li"),a=document.createElement("a");a.href=p;a.textContent=t;li.appendChild(a);ul.appendChild(li);k++});if(k){caja.hidden=false;if(n)n.textContent=n.textContent.replace(/^\\d+/,function(x){return +x+k})}})})();
</script>`;

function attrClase(html, re) { const m = html.match(re); return m ? (m[0].match(/class=["']([^"']*)["']/i) || [])[1] || "" : ""; }
function claseContenedor(main) {
  for (const m of main.matchAll(/<(div|section)\b[^>]*class=["']([^"']+)["']/gi)) {
    if (/(^|\s)(container|caja|wrap|wrapper|contenedor|site-container|max-w-[^\s]+|inner|content-wrap|shell)(\s|$)/i.test(m[2])) return m[2];
  }
  return "";
}
function construir(l) {
  const t = textosDe(l), m = molde(l);
  if (!m) return { error: "sin molde (no hay página con <main> ni con header/footer)" };
  const { html: titulo } = { html: t.nombre };
  const { html: arbolHtml, total } = cuerpo(l);
  let h = m.html;
  const destino = (ORIGEN || "") + urlMapa(l);
  // <head>
  h = h.replace(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, "");
  h = h.replace(/<link[^>]+rel=["']alternate["'][^>]+hreflang=[^>]*>\s*/gi, "");
  h = h.replace(/<title[^>]*>[\s\S]*?<\/title>/i, `<title>${esc(t.nombre)} · ${esc(DOMINIO)}</title>`);
  const desc = t.intro(DOMINIO);
  const setMeta = (attr, nombre, valor) => {
    const re = new RegExp(`<meta[^>]+${attr}=["']${nombre}["'][^>]*>`, "i");
    const tag = `<meta ${attr}="${nombre}" content="${esc(valor)}">`;
    h = re.test(h) ? h.replace(re, tag) : h.replace(/<\/head>/i, tag + "</head>");
  };
  setMeta("name", "description", desc);
  setMeta("name", "robots", "noindex, follow");
  setMeta("property", "og:title", `${t.nombre} · ${DOMINIO}`);
  setMeta("property", "og:description", desc);
  if (/<meta[^>]+property=["']og:url["']/i.test(h)) setMeta("property", "og:url", destino);
  h = h.replace(/<meta[^>]+name=["']twitter:title["'][^>]*>/i, `<meta name="twitter:title" content="${esc(t.nombre)} · ${esc(DOMINIO)}">`);
  h = h.replace(/<meta[^>]+name=["']twitter:description["'][^>]*>/i, `<meta name="twitter:description" content="${esc(desc)}">`);
  if (/<link[^>]+rel=["']canonical["'][^>]*>/i.test(h)) h = h.replace(/<link[^>]+rel=["']canonical["'][^>]*>/i, `<link rel="canonical" href="${esc(destino)}">`);
  else if (ORIGEN) h = h.replace(/<\/head>/i, `<link rel="canonical" href="${esc(destino)}"></head>`);
  if (idiomas.length > 1 && ORIGEN) {
    const alt = idiomas.map((x) => `<link rel="alternate" hreflang="${x}" href="${esc(ORIGEN + urlMapa(x))}">`).join("");
    h = h.replace(/<\/head>/i, alt + "</head>");
  }
  h = h.replace(/<\/head>/i, CSS + "</head>");
  // Contenido
  const h1c = attrClase(m.html, /<h1\b[^>]*>/i);
  const bloque = `<section class="nbmapa"><div class="nbmapa-in">`
    + `<h1${h1c ? ` class="${esc(h1c)}"` : ""}>${esc(t.nombre)}</h1>`
    + `<p class="nbmapa-intro">${esc(t.intro(DOMINIO))}</p>`
    + `<div class="nbmapa-barra"><label for="nbmapa-q">${esc(t.filtrar)}<input type="search" id="nbmapa-q" placeholder="${esc(t.ph)}" autocomplete="off"></label><span class="nbmapa-n">${total} ${esc(t.paginas)}</span></div>`
    + `<p class="nbmapa-vacio" hidden>${esc(t.ninguna)}</p>`
    + arbolHtml + `</div></section>` + JS(l);
  if (m.modo === "main") {
    h = h.replace(/(<main\b[^>]*>)[\s\S]*<\/main>/i, (_, a) => `${a}${bloque}</main>`);
  } else {
    const i = h.search(/<\/header>/i) + "</header>".length;
    const j = h.lastIndexOf(h.match(/<footer[\s>]/gi).pop());
    h = h.slice(0, i) + `<main id="main">${bloque}</main>` + h.slice(j);
  }
  // Migas del molde: el último elemento pasa a ser «Mapa del sitio».
  const nomMolde = miga(m.html, m.u);
  if (nomMolde) {
    h = h.replace(/<(nav|ol|ul|div)\b[^>]*(aria-label=["'][^"']*(miga|breadcrumb|engrun)[^"']*["']|class=["'][^"']*(breadcrumb|migas)[^"']*["'])[^>]*>[\s\S]*?<\/\1>/gi, (bl) => {
      const i = bl.lastIndexOf(">" + nomMolde);
      if (i > -1) return bl.slice(0, i + 1) + t.nombre + bl.slice(i + 1 + nomMolde.length);
      const k = bl.lastIndexOf(nomMolde);
      return k > -1 ? bl.slice(0, k) + t.nombre + bl.slice(k + nomMolde.length) : bl;
    });
  }
  // Selector de idioma de la cabecera: que lleve a los otros mapas.
  for (const x of idiomas) {
    const de = m.u.startsWith(`/${x}/`) || (x === LANG_RAIZ && idiomaDe(m.u) === LANG_RAIZ) ? null : null;
    void de;
  }
  const relMolde = m.u;
  for (const x of idiomas) {
    const molX = idiomaDe(relMolde) === x ? relMolde : null;
    if (molX) continue;
  }
  const dest = path.join(DIR, urlMapa(l).replace(/^\//, ""), "index.html");
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, h);
  return { url: urlMapa(l), total, molde: m.u };
}

// ── 6. Enlace en el pie de todas las páginas ──
function enlazarPie(f) {
  let h = leer(f);
  const low = h.toLowerCase();
  let fi = low.lastIndexOf("<footer"), ff = fi < 0 ? -1 : low.indexOf("</footer>", fi);
  if (fi < 0 || ff < 0) {
    // Sin <footer>: zona tras </main> (o tras el último enlace legal) hasta </body>.
    ff = low.lastIndexOf("</body>");
    if (ff < 0) return "sin-footer";
    const fm = low.lastIndexOf("</main>");
    const leg = [...h.matchAll(/<a\b[^>]*href=["'][^"']*(aviso-legal|avis-legal|legal-notice|privacidad|privacitat|privacy|cookies)[^"']*["']/gi)].pop();
    fi = fm > -1 ? fm : leg ? Math.max(0, leg.index - 1500) : -1;
    if (fi < 0) return "sin-footer";
  }
  let pie = h.slice(fi, ff);
  if ([...SLUGS_MAPA].some((s) => pie.includes(`/${s}/`))) return "ya";
  const l = idiomaDe(urlDe(f)), t = textosDe(l), href = urlMapa(l);
  const anclas = [...pie.matchAll(/<a\b[^>]*href=["']([^"']*)["'][^>]*>[\s\S]*?<\/a>/gi)]
    .filter((a) => /(aviso-legal|avis-legal|legal|privacidad|privacitat|privacy|cookies?|condiciones|terms)/i.test(a[1]) && !/^(mailto|tel):/i.test(a[1]));
  if (anclas.length) {
    const a = anclas[anclas.length - 1];
    const ini = a.index, fin = a.index + a[0].length;
    const abre = a[0].match(/^<a\b[^>]*>/i)[0].replace(/href=["'][^"']*["']/i, `href="${href}"`).replace(/\s(data-cookies|data-[a-z-]*consent[a-z-]*|onclick)(=["'][^"']*["'])?/gi, "").replace(/\saria-current=["'][^"']*["']/i, "");
    const nuevo = `${abre}${esc(t.nombre)}</a>`;
    const antes = pie.slice(0, ini);
    const liAbre = antes.match(/<li\b[^>]*>\s*$/i);
    if (liAbre) {
      const liFin = pie.toLowerCase().indexOf("</li>", fin);
      if (liFin > -1) {
        const p = liFin + 5;
        pie = pie.slice(0, p) + `${liAbre[0].trim()}${nuevo}</li>` + pie.slice(p);
      } else pie = pie.slice(0, fin) + nuevo + pie.slice(fin);
    } else {
      let sep = " ";
      if (anclas.length > 1) {
        const prev = anclas[anclas.length - 2];
        const entre = pie.slice(prev.index + prev[0].length, ini);
        if (entre.length < 120 && !/<\/?(div|p|ul|section|footer|nav)\b/i.test(entre)) sep = entre;
      }
      pie = pie.slice(0, fin) + sep + nuevo + pie.slice(fin);
    }
  } else {
    pie += `<p class="nbmapa-pie" style="text-align:center;font-size:.85em;margin:.75rem 0"><a href="${href}">${esc(t.nombre)}</a></p>`;
  }
  h = h.slice(0, fi) + pie + h.slice(ff);
  fs.writeFileSync(f, h);
  return "ok";
}

if (!ficheroDe.size) { console.log("mapa-del-sitio: ninguno (sin páginas HTML en la carpeta servida)"); process.exit(0); }
const informe = [];
let fallos = 0;
for (const l of idiomas) {
  const r = construir(l);
  if (r.error) { fallos++; console.error(`mapa-del-sitio [${l}]: ${r.error}`); }
  else informe.push(`${r.url} (${r.total} páginas, molde ${r.molde})`);
}
const cuenta = {};
for (const f of recorrer(DIR)) {
  const u = urlDe(f);
  if (/\/404(\.html|\/)?$/.test(u) || /googlе|google[0-9a-f]+\.html$/i.test(u) || EXCLUIR_RE.test(u) && !/404/.test(u)) { continue; }
  const r = enlazarPie(f);
  cuenta[r] = (cuenta[r] || 0) + 1;
}
// El 404 también lleva el enlace en el pie.
for (const n of ["404.html", "404/index.html"]) { const f = path.join(DIR, n); if (fs.existsSync(f)) { const r = enlazarPie(f); cuenta[r] = (cuenta[r] || 0) + 1; } }
console.log(`mapa-del-sitio: ${informe.join(" · ") || "ninguno"} · pie: ${JSON.stringify(cuenta)}`);
if (fallos && !informe.length) process.exitCode = 0;
