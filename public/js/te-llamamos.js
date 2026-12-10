/* «Te llamamos» de tuwebpor99.es (ES y /en/): el visitante deja nombre, teléfono y qué necesita, y entra
   como lead en el panel de Neutral B (/api/leads/website). La web no publica teléfono ni WhatsApp. 2-dic-2026. */
(function () {
  if (window.__nbTeLlamamos) return;
  window.__nbTeLlamamos = 1;
  var d = document;
  var ruta = location.pathname.toLowerCase();
  // Legales: sin llamadas a la acción.
  if (/^\/(aviso-legal|politica-cookies|politica-privacidad|en\/legal-notice|en\/cookie-policy|en\/privacy-policy|privacy-policy)\//.test(ruta)) return;
  var EN = /^\/en\//.test(ruta);
  var CLAVE = "6LfIApcqAAAAANLNyazg6GOuKm6g_Tmdf0N47Ke3";
  var T = EN ? {
    btn: "We'll call you", titulo: "We'll call you",
    intro: "Leave your number and we'll call you to talk about your website, with no obligation.",
    que: "What do you need?", nombre: "Name", tel: "Phone", cuando: "Best time to call",
    cuandos: ["As soon as possible", "Morning", "Afternoon"],
    rgpd: 'I have read and accept the <a href="/en/privacy-policy/" target="_blank" rel="noopener">privacy policy</a> and agree to be called about this request, including processing of my data by external artificial intelligence providers.',
    enviar: "Call me", enviando: "Sending…", ok: "<strong>Received.</strong> We'll call you as soon as possible.",
    eNombre: "Please enter your name.", eTel: "Please enter a valid phone number.", eRgpd: "Please tick the privacy policy box.",
    eEnvio: "It couldn't be sent. Please try again or use the contact form.", cerrar: "Close"
  } : {
    btn: "Te llamamos", titulo: "Te llamamos",
    intro: "Déjanos tu teléfono y te llamamos para hablar de tu web, sin compromiso.",
    que: "¿Qué necesitas?", nombre: "Nombre", tel: "Teléfono", cuando: "¿Cuándo te va mejor?",
    cuandos: ["Lo antes posible", "Por la mañana", "Por la tarde"],
    rgpd: 'He leído y acepto la <a href="/politica-privacidad/" target="_blank" rel="noopener">política de privacidad</a> y que me llaméis para responder a esta solicitud, incluido el tratamiento de mis datos por proveedores externos de inteligencia artificial.',
    enviar: "Quiero que me llaméis", enviando: "Enviando…", ok: "<strong>Recibido.</strong> Te llamaremos lo antes posible.",
    eNombre: "Escribe tu nombre.", eTel: "Escribe un teléfono válido.", eRgpd: "Marca la casilla de la política de privacidad.",
    eEnvio: "No se ha podido enviar. Inténtalo de nuevo o usa el formulario.", cerrar: "Cerrar"
  };
  // [valor, etiqueta ES (va al panel), etiqueta EN, patrón de URL]
  var AREAS = [
    ["web", "Una web por 99 €", "A website for €99", null],
    ["tienda", "Tienda online", "Online shop", /tienda-online/],
    ["cv", "Currículum online", "Online CV", /curriculum/],
    ["bodas", "Web para boda", "Wedding website", /bodas/],
    ["dudas", "Dudas sobre la web o el mantenimiento", "Questions about the website or upkeep", /preguntas-frecuentes|\/faq\/|que-incluye|whats-included|precios|como-funciona|how-it-works/],
    ["otros", "Otra consulta", "Something else", null]
  ];
  var areaPagina = "web";
  for (var i = 0; i < AREAS.length; i++) if (AREAS[i][3] && AREAS[i][3].test(ruta)) { areaPagina = AREAS[i][0]; break; }

  var ICO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/></svg>';
  var ACC = "#ea580c", ACC2 = "#9a3412", INK = "var(--ink,#111827)";

  var st = d.createElement("style");
  st.textContent =
    "button.tl-btn{cursor:pointer;font-family:'Barlow Condensed',sans-serif}" +
    ".tl-btn svg{width:18px;height:18px;flex:none}" +
    ".btn.tl-btn{justify-content:center}" +
    ".nav-cta .tl-cab{display:inline-flex;align-items:center;gap:8px;background:#fff;color:" + INK + ";border:2px solid " + INK + ";font-weight:700;text-transform:uppercase;letter-spacing:.02em;font-size:14px;padding:0 12px;border-radius:6px;white-space:nowrap}" +
    ".nav-cta .tl-cab:hover{background:" + INK + ";color:#fff}" +
    "@media (max-width:1100px){.nav-cta .tl-cab{display:none!important}}" +
    ".cta-final .tl-claro{background:transparent;border:2px solid rgba(255,255,255,.6);color:#fff!important;margin-left:12px}" +
    ".cta-final .tl-claro:hover{background:rgba(255,255,255,.12);border-color:#fff}" +
    "@media (max-width:600px){.cta-final .tl-claro{margin:14px 0 0}}" +
    ".tl-flota{position:fixed;left:16px;bottom:20px;z-index:90;display:inline-flex;align-items:center;gap:8px;padding:12px 18px;border:0;border-radius:6px;background:" + ACC + ";color:#fff;font-weight:700;text-transform:uppercase;letter-spacing:.03em;font-size:17px;box-shadow:0 4px 0 " + ACC2 + ",0 10px 26px rgba(17,24,39,.25);opacity:0;transform:translateY(12px);pointer-events:none;transition:opacity .25s,transform .25s}" +
    ".tl-flota.on{opacity:1;transform:none;pointer-events:auto}" +
    "@media (min-width:1101px){.tl-flota{display:none}}" +
    ".tl-oculto{display:none!important}" +
    ".tl-m{position:fixed;inset:0;z-index:10050;display:none;align-items:center;justify-content:center;padding:16px;background:rgba(17,24,39,.6)}" +
    ".tl-m.open{display:flex}" +
    ".tl-box{position:relative;box-sizing:border-box;width:min(460px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:28px 24px 22px;border-radius:14px;background:#fff;color:" + INK + ";font-family:inherit;box-shadow:0 30px 70px -20px rgba(17,24,39,.55)}" +
    ".tl-box h2{margin:0 36px 6px 0;font-family:'Barlow Condensed',sans-serif;font-weight:800;text-transform:uppercase;font-size:1.9rem;line-height:1.1;color:" + INK + "}" +
    ".tl-box>form>p,.tl-ok p{margin:0 0 16px;color:var(--muted,#6b7280);font-size:.95rem;line-height:1.55}" +
    ".tl-x{position:absolute;top:12px;right:12px;width:36px;height:36px;border:0;border-radius:8px;background:var(--tint,#f0fdfa);color:" + INK + ";font-size:22px;line-height:1;cursor:pointer}" +
    ".tl-box label{display:block;margin:0 0 12px;font-size:.86rem;font-weight:600;color:" + INK + "}" +
    ".tl-box input[type=text],.tl-box input[type=tel],.tl-box select{display:block;box-sizing:border-box;width:100%;margin-top:5px;padding:12px 13px;border-radius:8px;border:1.5px solid var(--line,#e5e7eb);background:#fff;color:" + INK + ";font:inherit;font-size:16px;font-weight:400}" +
    ".tl-box input:focus,.tl-box select:focus{outline:2px solid var(--accent,#0d9488);outline-offset:1px;border-color:var(--accent,#0d9488)}" +
    ".tl-box .tl-rgpd{display:flex;gap:9px;align-items:flex-start;font-size:.78rem;font-weight:400;line-height:1.45;color:var(--muted,#6b7280)}" +
    ".tl-box .tl-rgpd input{margin-top:2px;flex:none;width:17px;height:17px;accent-color:var(--accent,#0d9488)}" +
    ".tl-box .tl-rgpd a{color:var(--accent-dark,#0f766e);text-decoration:underline}" +
    ".tl-send{display:flex;width:100%;align-items:center;justify-content:center;gap:8px;margin-top:8px;padding:14px;border:0;border-radius:6px;background:" + ACC + ";color:#fff;font-family:'Barlow Condensed',sans-serif;font-weight:700;text-transform:uppercase;letter-spacing:.04em;font-size:20px;box-shadow:0 4px 0 " + ACC2 + ";cursor:pointer}" +
    ".tl-send svg{width:18px;height:18px}" +
    ".tl-send:disabled{opacity:.7;cursor:wait}" +
    ".tl-msg{display:none;margin:0 0 12px;padding:10px 12px;border-radius:8px;font-size:.88rem;background:#FDECEC;color:#8A1C1C}" +
    ".tl-msg.on{display:block}" +
    ".tl-ok{display:none;text-align:center;padding:8px 0 2px}" +
    ".tl-ok div{width:56px;height:56px;margin:0 auto 12px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--tint2,#ccfbf1);color:var(--accent-dark,#0f766e);font-size:28px}" +
    ".tl-m.done form{display:none}.tl-m.done .tl-ok{display:block}" +
    "@media (prefers-reduced-motion:no-preference){.tl-m.open .tl-box{animation:tlIn .22s ease-out}}" +
    "@keyframes tlIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}";
  d.head.appendChild(st);

  var esc = function (x) { return String(x).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  var opciones = AREAS.map(function (a) { return '<option value="' + a[0] + '"' + (a[0] === areaPagina ? " selected" : "") + ">" + esc(EN ? a[2] : a[1]) + "</option>"; }).join("");
  var m = d.createElement("div");
  m.className = "tl-m";
  m.setAttribute("role", "dialog");
  m.setAttribute("aria-modal", "true");
  m.setAttribute("aria-labelledby", "tl-t");
  m.innerHTML =
    '<div class="tl-box"><button type="button" class="tl-x" aria-label="' + T.cerrar + '">×</button>' +
    '<form novalidate class="nbf"><h2 id="tl-t">' + T.titulo + "</h2><p>" + T.intro + "</p>" +
    "<label>" + T.que + '<select name="area">' + opciones + "</select></label>" +
    "<label>" + T.nombre + '<input type="text" name="name" autocomplete="name" maxlength="120" required></label>' +
    "<label>" + T.tel + '<input type="tel" name="phone" autocomplete="tel" inputmode="tel" maxlength="30" required></label>' +
    "<label>" + T.cuando + '<select name="cuando">' + T.cuandos.map(function (c) { return "<option>" + c + "</option>"; }).join("") + "</select></label>" +
    '<input type="text" name="empresa_web" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px;width:1px;height:1px">' +
    '<label class="tl-rgpd"><input type="checkbox" name="rgpd" required><span>' + T.rgpd + "</span></label>" +
    '<div class="tl-msg" role="alert"></div>' +
    '<button type="submit" class="tl-send">' + ICO + T.enviar + "</button><p class=nb-rc>Protegido por reCAPTCHA: se aplican la <a href=https://policies.google.com/privacy target=_blank rel=noopener>Política de privacidad</a> y las <a href=https://policies.google.com/terms target=_blank rel=noopener>Condiciones del servicio</a> de Google.</p></form>" +
    '<div class="tl-ok" role="status"><div>✓</div><p>' + T.ok + "</p></div></div>";
  d.body.appendChild(m);

  var f = m.querySelector("form"), msg = m.querySelector(".tl-msg"), env = m.querySelector(".tl-send"), previo = null, flota = null;
  var decir = function (t) { msg.textContent = t; msg.className = "tl-msg on"; };
  var pedido = false;
  var cargarCaptcha = function () {
    if (pedido) return; pedido = true;
    if (window.grecaptcha || d.querySelector('script[src*="recaptcha/api.js"]')) return;
    var s = d.createElement("script"); s.src = "https://www.google.com/recaptcha/api.js?render=" + CLAVE; s.async = true; d.head.appendChild(s);
  };
  var token = function () {
    cargarCaptcha();
    return new Promise(function (res) {
      var t0 = Date.now();
      (function mirar() {
        if (window.grecaptcha && window.grecaptcha.execute) {
          try { window.grecaptcha.ready(function () { window.grecaptcha.execute(CLAVE, { action: "te_llamamos" }).then(res, function () { res(""); }); }); } catch (e) { res(""); }
        } else if (Date.now() - t0 > 8000) res("");
        else setTimeout(mirar, 150);
      })();
    });
  };
  var abrir = function (origen) {
    previo = d.activeElement;
    m.classList.remove("done"); m.classList.add("open");
    m.setAttribute("data-origen", origen || "web");
    d.body.style.overflow = "hidden";
    if (flota) flota.classList.remove("on");
    cargarCaptcha();
    setTimeout(function () { f.elements.name.focus(); }, 30);
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: "te_llamamos_abrir", tl_origen: origen || "web" });
  };
  var cerrar = function () {
    m.classList.remove("open"); d.body.style.overflow = "";
    if (flota) flota.classList.toggle("on", (window.scrollY || 0) > 360);
    if (previo && previo.focus) previo.focus({ preventScroll: true });
  };
  m.querySelector(".tl-x").addEventListener("click", cerrar);
  m.addEventListener("click", function (e) { if (e.target === m) cerrar(); });
  d.addEventListener("keydown", function (e) { if (e.key === "Escape" && m.classList.contains("open")) cerrar(); });

  f.addEventListener("submit", function (e) {
    e.preventDefault();
    if (f.elements.empresa_web.value) return;
    msg.className = "tl-msg";
    var nombre = f.elements.name.value.trim(), tel = f.elements.phone.value.trim();
    if (nombre.length < 2) { decir(T.eNombre); f.elements.name.focus(); return; }
    if (tel.replace(/\D/g, "").length < 9) { decir(T.eTel); f.elements.phone.focus(); return; }
    if (!f.elements.rgpd.checked) { decir(T.eRgpd); return; }
    var a = AREAS.filter(function (x) { return x[0] === f.elements.area.value; })[0] || AREAS[0];
    var datos = {
      domain: "tuwebpor99.es",
      name: nombre, phone: tel, source: "web_form", page: location.pathname,
      category: "Te llamamos · " + a[1], tema: a[1],
      message: "Solicitud de llamada (botón «Te llamamos» · " + (m.getAttribute("data-origen") || "web") + (EN ? " · web en inglés" : "") + ").\nNecesita: " + a[1] + "\nHorario preferido: " + f.elements.cuando.value,
      consent: { finalidades: ["tratamiento_datos"], texto: f.querySelector(".tl-rgpd span").textContent },
      lang: EN ? "en" : "es"
    };
    env.disabled = true;
    var etiqueta = env.innerHTML;
    env.textContent = T.enviando;
    token().then(function (t) {
      if (t) datos.recaptcha_token = t;
      return fetch("https://panel.neutralb.es/api/leads/website", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(datos) });
    }).then(function (r) {
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { throw new Error(j.error || ""); });
      m.classList.add("done"); f.reset();
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: "generate_lead", method: "te_llamamos", tl_area: a[1] });
    }).catch(function (err) { decir(err && err.message ? err.message : T.eEnvio); })
      .then(function () { env.disabled = false; env.innerHTML = etiqueta; });
  });

  var boton = function (clases, origen) {
    var b = d.createElement("button");
    b.type = "button"; b.className = clases + " tl-btn";
    b.innerHTML = ICO + "<span>" + T.btn + "</span>";
    b.addEventListener("click", function () { abrir(origen); });
    return b;
  };
  var iguala = function (b, ref) {
    var g = function () { b.style.height = ""; var h = ref.getBoundingClientRect().height; if (h && h < 100) { b.style.boxSizing = "border-box"; b.style.height = h + "px"; b.style.paddingTop = b.style.paddingBottom = "0"; } };
    g(); addEventListener("resize", function () { setTimeout(g, 260); }); if (d.fonts && d.fonts.ready) d.fonts.ready.then(g);
  };
  // Cabecera (escritorio): junto a «Quiero mi web». Solo si cabe en una línea.
  var nav = d.querySelector("header .nav-cta"), cta = nav && nav.querySelector("a.btn-primary");
  if (cta && !nav.querySelector(".tl-btn")) {
    var bc = boton("tl-cab", "cabecera");
    cta.parentNode.insertBefore(bc, cta.nextSibling);
    iguala(bc, cta);
    var hdr = nav.closest("header");
    var encaja = function () {
      if (window.innerWidth <= 1100) return;
      bc.classList.add("tl-oculto");
      var h0 = hdr.getBoundingClientRect().height, p0 = cta.getBoundingClientRect().height;
      bc.classList.remove("tl-oculto");
      if (hdr.getBoundingClientRect().height > h0 + 2 || cta.getBoundingClientRect().height > p0 + 2 || d.documentElement.scrollWidth > window.innerWidth + 1) bc.classList.add("tl-oculto");
    };
    encaja(); addEventListener("resize", function () { clearTimeout(encaja.t); encaja.t = setTimeout(encaja, 300); });
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(encaja);
  }
  // Portada: debajo de «Pide información». Bloque final oscuro: al lado de «Quiero mi web».
  d.querySelectorAll(".hero-ctas").forEach(function (fila) {
    if (fila.querySelector(".tl-btn")) return;
    var ult = fila.querySelector("a.btn:last-of-type") || fila.querySelector("a.btn");
    if (!ult) return;
    var b = boton("btn btn-ghost", "portada");
    fila.appendChild(b); iguala(b, ult);
  });
  d.querySelectorAll(".cta-final a.btn-primary").forEach(function (ref) {
    if (ref.nextElementSibling && ref.nextElementSibling.classList.contains("tl-btn")) return;
    var b = boton("btn tl-claro", "bloque final");
    ref.parentNode.insertBefore(b, ref.nextSibling); iguala(b, ref);
  });
  d.querySelectorAll("[data-te-llamamos]").forEach(function (el) {
    el.addEventListener("click", function (e) { e.preventDefault(); abrir(el.getAttribute("data-te-llamamos") || "enlace"); });
  });
  // Móvil y tableta: botón flotante abajo a la izquierda al bajar.
  flota = boton("tl-flota", "botón flotante");
  d.body.appendChild(flota);
  var actualizar = function () { flota.classList.toggle("on", (window.scrollY || 0) > 360 && !m.classList.contains("open")); };
  addEventListener("scroll", actualizar, { passive: true });
  actualizar();
})();

/* reCAPTCHA: distintivo oculto y aviso de Google dentro del formulario, como permite Google
   (developers.google.com/recaptcha/docs/faq). Antes el botón tapaba el distintivo. */
(function(){var s=document.createElement("style");s.id="nb-rc-css";s.textContent=".grecaptcha-badge{visibility:hidden!important}.nb-rc{margin:.7em 0 0!important;font-size:.75rem!important;line-height:1.45!important;color:#6b7280!important;text-align:center}.nb-rc a{color:inherit!important;text-decoration:underline}";(document.head||document.documentElement).appendChild(s);})();
