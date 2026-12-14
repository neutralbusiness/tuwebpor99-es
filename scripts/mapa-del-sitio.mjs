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
        filtrar: "Filtrar páginas", ph: "Escriba para buscar…", paginas: "páginas", portada: "Inicio", otras: "Otras páginas", blog: "Blog", legales: "Información legal", nuevas: "Novedades", migas: "Migas de pan", ninguna: "Ninguna página coincide." , tareas: "¿Qué quieres hacer?", buscar: "Buscar una página", ayuda: "Escribe parte del nombre o de la dirección", total: "páginas en total", secciones: "Secciones del mapa", cifras: "La web en cifras", solo: "solo en este idioma", principales: "Páginas principales", principales_d: "Las páginas generales de la web.", legales_d: "Aviso legal, privacidad y cookies.", nuevas_d: "Publicadas hace poco.", seccion_d: "Todas las páginas de esta sección.", en_: { es: "en castellano", ca: "en catalán", en: "en inglés", fr: "en francés", pt: "en portugués" } },
  ca: { slug: "mapa-del-lloc", nombre: "Mapa del lloc", intro: (d) => `Totes les pàgines de ${d}, ordenades per seccions. Cada nom és un enllaç.`,
        filtrar: "Filtrar pàgines", ph: "Escriviu per cercar…", paginas: "pàgines", portada: "Inici", otras: "Altres pàgines", blog: "Blog", legales: "Informació legal", nuevas: "Novetats", migas: "Engrunes", ninguna: "Cap pàgina no coincideix." , tareas: "Què vols fer?", buscar: "Cerca una pàgina", ayuda: "Escriu part del nom o de l’adreça", total: "pàgines en total", secciones: "Seccions del mapa", cifras: "El web en xifres", solo: "només en aquest idioma", principales: "Pàgines principals", principales_d: "Les pàgines generals del web.", legales_d: "Avís legal, privacitat i galetes.", nuevas_d: "Publicades fa poc.", seccion_d: "Totes les pàgines d’aquesta secció.", en_: { es: "en castellà", ca: "en català", en: "en anglès", fr: "en francès", pt: "en portuguès" } },
  fr: { slug: "plan-du-site", nombre: "Plan du site", intro: (d) => `Toutes les pages de ${d}, classées par sections. Chaque nom est un lien.`,
        filtrar: "Filtrer les pages", ph: "Tapez pour chercher…", paginas: "pages", portada: "Accueil", otras: "Autres pages", blog: "Blog", legales: "Informations légales", nuevas: "Nouveautés", migas: "Fil d’Ariane", ninguna: "Aucune page ne correspond.", tareas: "Que voulez-vous faire ?", buscar: "Chercher une page", ayuda: "Tapez une partie du nom ou de l’adresse", total: "pages au total", secciones: "Sections du plan", cifras: "Le site en chiffres", solo: "seulement dans cette langue", principales: "Pages principales", principales_d: "Les pages générales du site.", legales_d: "Mentions légales, confidentialité et cookies.", nuevas_d: "Publiées récemment.", seccion_d: "Toutes les pages de cette section.", en_: { es: "en espagnol", ca: "en catalan", en: "en anglais", fr: "en français", pt: "en portugais" } },
  pt: { slug: "mapa-do-site", nombre: "Mapa do site", intro: (d) => `Todas as páginas de ${d}, organizadas por secções. Cada nome é uma ligação.`,
        filtrar: "Filtrar páginas", ph: "Escreva para pesquisar…", paginas: "páginas", portada: "Início", otras: "Outras páginas", blog: "Blog", legales: "Informação legal", nuevas: "Novidades", migas: "Navegação", ninguna: "Nenhuma página corresponde." , tareas: "O que quer fazer?", buscar: "Procurar uma página", ayuda: "Escreva parte do nome ou do endereço", total: "páginas no total", secciones: "Secções do mapa", cifras: "O site em números", solo: "só neste idioma", principales: "Páginas principais", principales_d: "As páginas gerais do site.", legales_d: "Aviso legal, privacidade e cookies.", nuevas_d: "Publicadas recentemente.", seccion_d: "Todas as páginas desta secção.", en_: { es: "em espanhol", ca: "em catalão", en: "em inglês", pt: "em português" } },
  en: { slug: "site-map", nombre: "Site map", intro: (d) => `Every page on ${d}, organised by section. Each name is a link.`,
        filtrar: "Filter pages", ph: "Type to search…", paginas: "pages", portada: "Home", otras: "Other pages", blog: "Blog", legales: "Legal information", nuevas: "New", migas: "Breadcrumb", ninguna: "No page matches." , tareas: "What would you like to do?", buscar: "Find a page", ayuda: "Type part of the name or the address", total: "pages in total", secciones: "Site map sections", cifras: "The website in figures", solo: "only in this language", principales: "Main pages", principales_d: "The general pages of the website.", legales_d: "Legal notice, privacy and cookies.", nuevas_d: "Recently published.", seccion_d: "Every page in this section.", en_: { es: "in Spanish", ca: "in Catalan", en: "in English", fr: "in French", pt: "in Portuguese" } },
};
const TAREAS = {
  es: [[/^(presupuesto|pedir-presupuesto|cita|pedir-cita|reservar-cita)$/, "Pedir presupuesto"], [/^(contacto|contactar|contact)$/, "Contactar"], [/^(servicios|tratamientos|especialidades|cirugias)$/, "Ver los servicios"], [/^(precios|tarifas|precio)$/, "Consultar precios"], [/^(blog|noticias|guias)$/, "Leer el blog"], [/^(zonas|zonas-de-servicio|donde-estamos|delegaciones)$/, "Zonas donde trabajamos"], [/^(sobre-nosotros|quienes-somos|nosotros|la-firma|el-taller|empresa)$/, "Conocernos"], [/^(preguntas-frecuentes|faq|faqs)$/, "Preguntas frecuentes"], [/^(financiacion)$/, "Financiación"], [/^(opiniones)$/, "Opiniones"]],
  fr: [[/^(devis|contact)$/, "Nous contacter"], [/^(services)$/, "Voir les services"], [/^(tarifs|prix)$/, "Voir les tarifs"], [/^(blog)$/, "Lire le blog"]],
  ca: [[/^(pressupost|demanar-pressupost|cita)$/, "Demanar pressupost"], [/^(contacte|contacto|contactar)$/, "Contactar"], [/^(serveis|servicios)$/, "Veure els serveis"], [/^(zones|zonas)$/, "Zones on treballem"], [/^(preus|tarifes|precios)$/, "Consultar preus"], [/^(blog)$/, "Llegir el blog"], [/^(zones|zonas)$/, "Zones on treballem"], [/^(qui-som|sobre-nosaltres|nosaltres)$/, "Conèixer-nos"], [/^(preguntes-frequents|faq)$/, "Preguntes freqüents"]],
  en: [[/^(quote|get-a-quote|book|booking)$/, "Get a quote"], [/^(contact|contact-us)$/, "Contact us"], [/^(services)$/, "See the services"], [/^(prices|pricing|rates)$/, "See prices"], [/^(blog|news)$/, "Read the blog"], [/^(about|about-us)$/, "About us"], [/^(faq|faqs)$/, "Frequently asked questions"]],
  pt: [[/^(orcamento|contacto|contato)$/, "Contactar"], [/^(servicos)$/, "Ver os serviços"], [/^(precos)$/, "Ver preços"], [/^(blog)$/, "Ler o blog"]],
};
const IDIOMAS_PREFIJO = ["es", "ca", "en", "fr", "pt", "it", "de", "ar"];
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
  const alts = {};
  for (const m of html.matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi)) {
    const hl = (m[0].match(/hreflang=["']([a-z]{2})/i) || [])[1], hr = (m[0].match(/href=["']([^"']+)["']/i) || [])[1];
    if (!hl || !hr) continue;
    try { const pth = decodeURI(new URL(hr, ORIGEN || "https://x.invalid").pathname); const pu = porUrl(pth); if (pu && pu !== u) alts[hl.toLowerCase()] = pu; } catch { /* nada */ }
  }
  paginas.set(u, { url: u, titulo: t.length > 110 ? t.slice(0, 107) + "…" : t, legal: esLegal, alts });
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
const nombreNodo = (n) => n.pagina?.titulo || decodeURIComponent(n.seg).replace(/\.html$/, "").replace(/[-_]+/g, " ").replace(/^\w/, (c) => c.toUpperCase());
const ordenar = (ns) => [...ns].sort((a, b) => nombreNodo(a).localeCompare(nombreNodo(b), "es", { sensitivity: "base" }));
const contar = (n) => (n.pagina ? 1 : 0) + [...n.hijos.values()].reduce((a, h) => a + contar(h), 0);
const idSec = (s) => "mapa-" + s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const DESC = {
  es: [[/^(servicios|tratamientos|especialidades)$/, "Todo lo que hacemos, servicio a servicio."], [/^(blog|noticias|guias)$/, "Artículos y guías, del más reciente al más antiguo."], [/^(marcas)$/, "Las marcas con las que trabajamos."], [/^(zonas|zonas-de-servicio|delegaciones)$/, "Dónde damos servicio."], [/^(motor|motores)$/, "Motores y sus averías habituales."], [/^(cursos|formacion)$/, "Cursos y formación."], [/^(precios|tarifas)$/, "Precios orientativos."]],
};
function fila(p, l, sub = "", cuenta = "") {
  const t = textosDe(l);
  const chips = idiomas.filter((x) => x !== l && p.alts && p.alts[x]).map((x) => `<a class="mp-i" href="${esc(p.alts[x])}" hreflang="${x}" lang="${x}">${x.toUpperCase()}</a>`).join("")
    || (idiomas.length > 1 ? `<span class="mp-i mp-i--no">${esc(t.solo)}</span>` : "");
  const busca = esc((p.titulo + " " + p.url).toLowerCase());
  return `<li data-t="${busca}"><div class="mp-n"><a class="mp-a" href="${esc(p.url)}">${esc(p.titulo)}</a>`
    + `<span class="mp-u">${esc(p.url)}${cuenta ? " · " + esc(cuenta) : ""}</span>${chips ? `<span class="mp-m">${chips}</span>` : ""}</div>${sub}</li>`;
}
function ramaN(n, l) {
  const t = textosDe(l);
  if (!n.hijos.size) return "";
  return "<ul>" + ordenar(n.hijos.values()).map((h) => {
    const p = h.pagina || { url: "", titulo: nombreNodo(h), alts: {} };
    const sub = ramaN(h, l);
    if (!h.pagina) return `<li data-t="${esc(p.titulo.toLowerCase())}"><div class="mp-n"><span class="mp-a">${esc(p.titulo)}</span></div>${sub}</li>`;
    return fila(p, l, sub, h.hijos.size ? `${contar(h) - 1} ${t.paginas}` : "");
  }).join("") + "</ul>";
}
function cuerpo(l) {
  const t = textosDe(l), pref = l === LANG_RAIZ ? "" : `/${l}`;
  const lista = [...paginas.values()].filter((p) => idiomaDe(p.url) === l);
  const legales = lista.filter((p) => p.legal && p.url !== pref + "/");
  const resto = lista.filter((p) => !legales.includes(p) && p.url !== pref + "/");
  const raiz = arbol(resto, pref);
  const portada = paginas.get(pref + "/");
  const grandes = [], medianas = [], sueltas = [];
  for (const n of ordenar(raiz.hijos.values())) {
    const c = contar(n);
    if (!n.hijos.size) sueltas.push(n);
    else if (c >= 8 || /^(servicios|blog|noticias|guias|marcas|serveis|services)$/i.test(n.seg)) grandes.push(n);
    else medianas.push(n);
  }
  const porTam = (a, b) => contar(b) - contar(a);
  grandes.sort((a, b) => (/^(blog|noticias|guias)$/i.test(a.seg) ? 1 : 0) - (/^(blog|noticias|guias)$/i.test(b.seg) ? 1 : 0) || porTam(a, b));
  medianas.sort(porTam);
  const desc = (seg) => ((DESC[l] || []).find(([re]) => re.test(seg)) || [])[1] || t.seccion_d;
  const seccion = (id, titulo, cuenta, d, dentro, ancho) =>
    `<section class="mp-s${ancho ? " mp-s--ancha" : ""}" id="${id}" aria-labelledby="${id}-t"><h2 id="${id}-t">${esc(titulo)} <span class="mp-c">${esc(cuenta)}</span></h2><p class="mp-d">${esc(d)}</p>${dentro}</section>`;
  const bloques = [], indice = [];
  const usados = new Set();
  const unico = (s) => { let x = s, k = 2; while (usados.has(x)) x = `${s}-${k++}`; usados.add(x); return x; };
  for (const n of grandes) {
    const id = unico(idSec(n.seg)), tit = nombreNodo(n);
    const filas = ordenar(n.hijos.values()).map((h) => h.pagina ? fila(h.pagina, l, ramaN(h, l), h.hijos.size ? `${contar(h) - 1} ${t.paginas}` : "") : `<li data-t="${esc(nombreNodo(h).toLowerCase())}"><div class="mp-n"><span class="mp-a">${esc(nombreNodo(h))}</span></div>${ramaN(h, l)}</li>`).join("");
    const cab = n.pagina ? `<ul class="mp-l mp-l--cab">${fila(n.pagina, l)}</ul>` : "";
    bloques.push(seccion(id, tit, `${contar(n)} ${t.paginas}`, desc(n.seg), cab + `<ul class="mp-l mp-l--cols">${filas}</ul>`, true));
    indice.push([id, tit]);
  }
  if (sueltas.length) {
    const id = unico("mapa-principales");
    bloques.push(seccion(id, t.principales, `${sueltas.length} ${t.paginas}`, t.principales_d, `<ul class="mp-l">${sueltas.map((n) => fila(n.pagina, l)).join("")}</ul>`, false));
    indice.push([id, t.principales]);
  }
  for (const n of medianas) {
    const id = unico(idSec(n.seg)), tit = nombreNodo(n);
    const dentro = n.pagina ? fila(n.pagina, l, ramaN(n, l)) : `<li data-t="${esc(tit.toLowerCase())}"><div class="mp-n"><span class="mp-a">${esc(tit)}</span></div>${ramaN(n, l)}</li>`;
    bloques.push(seccion(id, tit, `${contar(n)} ${t.paginas}`, desc(n.seg), `<ul class="mp-l">${dentro}</ul>`, false));
    indice.push([id, tit]);
  }
  bloques.push(`<section class="mp-s mp-s--nuevas" id="mapa-novedades" hidden><h2>${esc(t.nuevas)} <span class="mp-c"></span></h2><p class="mp-d">${esc(t.nuevas_d)}</p><ul class="mp-l"></ul></section>`);
  if (legales.length) {
    const id = unico("mapa-legal");
    bloques.push(seccion(id, t.legales, `${legales.length} ${t.paginas}`, t.legales_d, `<ul class="mp-l">${legales.sort((a, b) => a.titulo.localeCompare(b.titulo, "es")).map((p) => fila(p, l)).join("")}</ul>`, false));
    indice.push([id, t.legales]);
  }
  // Tareas: páginas de primer nivel que existan (nunca teléfonos).
  const tareas = [];
  for (const [re, et] of TAREAS[l] || TAREAS.en) {
    const n = [...raiz.hijos.values()].find((x) => x.pagina && re.test(x.seg));
    if (n && !tareas.some((x) => x[0] === n.pagina.url)) tareas.push([n.pagina.url, et]);
    if (tareas.length >= 6) break;
  }
  const porIdioma = Object.fromEntries(idiomas.map((x) => [x, [...paginas.values()].filter((p) => idiomaDe(p.url) === x).length]));
  const totalWeb = Object.values(porIdioma).reduce((a, b) => a + b, 0);
  const cifras = [[t.total, totalWeb], ...(idiomas.length > 1 ? idiomas.filter((x) => porIdioma[x]).map((x) => [t.en_[x] || x.toUpperCase(), porIdioma[x]]) : [])];
  const html = (tareas.length >= 2 ? `<div class="mp-tareas"><h2 class="mp-h">${esc(t.tareas)}</h2><ul class="mp-t">${tareas.map(([u, e2]) => `<li><a href="${esc(u)}">${esc(e2)}<span aria-hidden="true">→</span></a></li>`).join("")}</ul></div>` : "")
    + `<div class="mp-cifras" aria-label="${esc(t.cifras)}"><dl>${cifras.map(([k, v]) => `<div class="mp-dato"><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join("")}</dl></div>`
    + `<div class="mp-barra"><label class="mp-q" for="mp-q"><span>${esc(t.buscar)}</span><input type="search" id="mp-q" placeholder="${esc(t.ayuda)}" autocomplete="off"></label>`
    + `<nav class="mp-indice" aria-label="${esc(t.secciones)}"><ul>${indice.map(([i2, n2]) => `<li><a href="#${i2}">${esc(n2)}</a></li>`).join("")}</ul></nav></div>`
    + `<p class="mp-vacio" id="mp-vacio" role="status" hidden>${esc(t.ninguna)}</p>`
    + (portada ? `<ul class="mp-l mp-l--raiz mp-inicio">${fila(portada, l)}</ul>` : "")
    + `<div class="mp-rejilla">${bloques.join("")}</div>`;
  return { html, total: lista.length };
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
.nbmapa{--mb:#fff;--mi:#111;--mc:#1f3a5f;--mt:color-mix(in srgb,var(--mc) 9%,#fff);--ml:rgba(120,120,130,.25);--mg:#5f6670;padding:clamp(24px,4vw,48px) 0 clamp(40px,6vw,72px);color:inherit}
.nbmapa--oscuro{--mb:rgba(255,255,255,.07);--mi:#fff;--mt:rgba(255,255,255,.08);--ml:rgba(255,255,255,.22);--mg:rgba(255,255,255,.68)}
.nbmapa--oscuro .mp-q input::placeholder{color:rgba(255,255,255,.5)}
.nbmapa-in{width:min(1240px,100%);margin:0 auto;padding:0 clamp(16px,4vw,32px);box-sizing:border-box}
.nbmapa h1{margin:0 0 .5rem}
.nbmapa .nbmapa-intro{margin:0 0 1.5rem;color:var(--mg);max-width:70ch;font-size:1.05rem}
.nbmapa h2{font-family:var(--mf,inherit);letter-spacing:normal;text-transform:none}
.nbmapa .mp-h{font-size:1.35rem;margin:0 0 .9rem}
.nbmapa .mp-t{list-style:none;margin:0 0 2rem;padding:0;display:grid;gap:.6rem;grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}
.nbmapa .mp-t a{display:flex;justify-content:space-between;align-items:center;gap:1rem;min-height:52px;padding:.7rem 1.15rem;border:1px solid var(--ml);border-radius:999px;background:var(--mb);color:inherit;font-weight:600;text-decoration:none;box-sizing:border-box}
.nbmapa .mp-t a:hover{border-color:var(--mc);color:var(--mc)}
.nbmapa .mp-t span{color:var(--mc)}
.nbmapa .mp-cifras{background:var(--mt);border-radius:16px;padding:1.25rem 1.5rem;margin:0 0 2rem}
.nbmapa .mp-cifras dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:1rem;margin:0;padding:0}
.nbmapa .mp-cifras .mp-dato{display:flex;flex-direction:column;gap:.25rem}
.nbmapa .mp-cifras dd{order:-1;margin:0;font-family:var(--mf,inherit);font-size:2rem;font-weight:700;line-height:1;color:var(--mc)}
.nbmapa .mp-cifras dt{font-size:.9rem}
.nbmapa .mp-barra{display:grid;gap:1rem;margin-bottom:1.5rem}
.nbmapa .mp-q span{display:block;margin-bottom:6px;font-size:.9rem;font-weight:600}
.nbmapa .mp-q input{width:100%;min-height:48px;padding:.6rem 1rem;border:1px solid var(--ml);border-radius:12px;font:inherit;background:var(--mb);color:var(--mi);box-sizing:border-box}
.nbmapa .mp-q input:focus{outline:2px solid var(--mc);outline-offset:1px}
.nbmapa .mp-indice ul{display:flex;flex-wrap:wrap;gap:0 1.25rem;list-style:none;margin:0;padding:0;font-size:.92rem}
.nbmapa .mp-indice a{display:inline-flex;align-items:center;min-height:44px;color:var(--mc)}
.nbmapa .mp-vacio{color:var(--mg)}
.nbmapa .mp-rejilla{display:grid;gap:2.5rem 3rem;margin-top:1.5rem}
.nbmapa .mp-s{min-width:0;scroll-margin-top:7rem}
.nbmapa .mp-s h2{font-size:1.4rem;margin:0}
.nbmapa .mp-c{margin-inline-start:.4rem;font-family:inherit;font-size:.9rem;font-weight:400;color:var(--mg);white-space:nowrap}
.nbmapa .mp-d{margin:.25rem 0 1rem;color:var(--mg)}
.nbmapa .mp-l,.nbmapa .mp-l ul{list-style:none;margin:0;padding:0}
.nbmapa .mp-l ul{margin-inline-start:.5rem;padding-inline-start:1rem;border-inline-start:2px solid var(--mt)}
.nbmapa .mp-n{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:0 .75rem;padding:.55rem 0;border-top:1px solid var(--ml)}
.nbmapa .mp-l ul .mp-n{border-top-style:dotted}
.nbmapa .mp-a{font-weight:700;color:var(--mc);text-decoration:none;overflow-wrap:anywhere}
.nbmapa .mp-l ul .mp-a{font-weight:500;color:inherit}
.nbmapa a.mp-a:hover{text-decoration:underline}
.nbmapa .mp-u{grid-column:1;font-size:.78rem;line-height:1.4;color:var(--mg);overflow-wrap:anywhere}
.nbmapa .mp-m{grid-area:1/2/3/3;display:flex;align-items:center;gap:.3rem}
.nbmapa .mp-i{display:inline-flex;align-items:center;justify-content:center;min-width:34px;height:30px;padding:0 6px;border:1px solid var(--ml);border-radius:8px;font-size:.75rem;font-weight:600;color:var(--mc);text-decoration:none;box-sizing:border-box}
.nbmapa a.mp-i:hover{border-color:var(--mc);background:var(--mt)}
.nbmapa .mp-i--no{border-color:transparent;font-weight:400;color:var(--mg)}
.nbmapa .mp-inicio{margin-bottom:.5rem}
.nbmapa .mp-inicio .mp-a{font-size:1.1rem}
.nbmapa .mp-l--cab{margin-bottom:.25rem}
@media (min-width:900px){
  .nbmapa .mp-barra{grid-template-columns:minmax(0,22rem) minmax(0,1fr);align-items:end;gap:2.5rem}
  .nbmapa .mp-rejilla{grid-template-columns:repeat(2,minmax(0,1fr))}
  .nbmapa .mp-s--ancha{grid-column:1/-1}
  .nbmapa .mp-l--cols{columns:2;column-gap:3rem}
  .nbmapa .mp-l--cols>li{break-inside:avoid}
}
</style>`;
const JS = (l) => `<script>
(function(){var raiz=document.querySelector(".nbmapa");if(!raiz)return;
try{var cands=[].slice.call(document.querySelectorAll("header a, header button, .btn, .button, [class*=btn]")).filter(function(e){return !raiz.contains(e)});var col="";for(var i=0;i<cands.length&&!col;i++){var c=getComputedStyle(cands[i]).backgroundColor,m=c.match(/\\d+(\\.\\d+)?/g);if(m&&(m.length<4||+m[3]>.5)){var r=+m[0],g=+m[1],b=+m[2],lum=(r*299+g*587+b*114)/1000,sat=Math.max(r,g,b)-Math.min(r,g,b);if(lum<200&&lum>25&&sat>30)col=c}}
if(!col){var a=document.querySelector("footer a, main a");var ca=a&&getComputedStyle(a).color;if(ca){var n=ca.match(/\\d+/g);if(n&&Math.max(+n[0],+n[1],+n[2])-Math.min(+n[0],+n[1],+n[2])>30)col=ca}}
var lumDe=function(c){var m=(c||"").match(/\\d+(\\.\\d+)?/g);return m?(+m[0]*299+ +m[1]*587+ +m[2]*114)/1000:255};var el=raiz,fondo="";while(el&&!fondo){var bg=getComputedStyle(el).backgroundColor,mm=bg.match(/\\d+(\\.\\d+)?/g);if(mm&&(mm.length<4||+mm[3]>.5))fondo=bg;el=el.parentElement}var oscuro=fondo&&lumDe(fondo)<110;if(oscuro){raiz.classList.add("nbmapa--oscuro");if(!col||lumDe(col)<120){var tx=getComputedStyle(raiz).color;col=lumDe(tx)>150?tx:"#ffffff"}}if(col)raiz.style.setProperty("--mc",col);var h1=raiz.querySelector("h1");if(h1)raiz.style.setProperty("--mf",getComputedStyle(h1).fontFamily)}catch(e){}
var q=document.getElementById("mp-q"),vacio=document.getElementById("mp-vacio");
var norm=function(s){return (s||"").toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"")};
function filtrar(){var v=norm(q.value),vis=0;raiz.querySelectorAll(".mp-l li").forEach(function(li){li.hidden=false});
if(v){raiz.querySelectorAll(".mp-l li").forEach(function(li){var ok=norm(li.getAttribute("data-t")).indexOf(v)>-1||norm(li.textContent).indexOf(v)>-1;li.hidden=!ok;if(ok)vis++})}
raiz.querySelectorAll(".mp-s").forEach(function(s){if(s.id==="mapa-novedades"&&!s.querySelector("li"))return;s.hidden=!!v&&!s.querySelector(".mp-l li:not([hidden])")});vacio.hidden=!v||vis>0}
if(q)q.addEventListener("input",filtrar);
var pref=${JSON.stringify(l === LANG_RAIZ ? "" : "/" + l)},todos=${JSON.stringify(prefijos)},ya={};raiz.querySelectorAll("a[href]").forEach(function(a){ya[a.getAttribute("href")]=1});
function enIdioma(p){var s=p.split("/")[1];return pref?p.indexOf(pref+"/")===0:todos.indexOf(s)<0}
function leer(u,prof){return fetch(u,{credentials:"omit"}).then(function(r){return r.ok?r.text():""}).then(function(x){var locs=[].map.call(x.match(/<loc>[^<]+<\\/loc>/g)||[],function(m){return m.replace(/<\\/?loc>/g,"").trim()});var hijos=locs.filter(function(l){return /\\.xml$/i.test(l)});return Promise.all(prof<2?hijos.map(function(h){try{return leer(new URL(h).pathname,prof+1)}catch(e){return []}}):[]).then(function(rs){return locs.filter(function(l){return !/\\.xml$/i.test(l)}).concat([].concat.apply([],rs))})}).catch(function(){return []})}
leer("/sitemap.xml",0).then(function(locs){var sec=document.getElementById("mapa-novedades"),ul=sec.querySelector("ul"),k=0;locs.forEach(function(l){var p;try{p=decodeURI(new URL(l,location.origin).pathname)}catch(e){return}if(ya[p]||ya[p+"/"]||ya[p.replace(/\\/$/,"")]||!enIdioma(p)||/${[...SLUGS_MAPA].join("|")}/.test(p))return;ya[p]=1;var s=p.split("/").filter(Boolean).pop()||"";var t=s.replace(/\\.html$/,"").replace(/[-_]+/g," ");t=t.charAt(0).toUpperCase()+t.slice(1);var li=document.createElement("li");li.setAttribute("data-t",(t+" "+p).toLowerCase());li.innerHTML='<div class="mp-n"><a class="mp-a"></a><span class="mp-u"></span></div>';li.querySelector("a").href=p;li.querySelector("a").textContent=t;li.querySelector(".mp-u").textContent=p;ul.appendChild(li);k++});if(k){sec.hidden=false;sec.querySelector(".mp-c").textContent=k}})})();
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
