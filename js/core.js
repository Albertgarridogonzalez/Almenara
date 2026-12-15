"use strict";
/* Núcleo: estado, utilidades, perfiles, navegación por hash y piezas comunes de interfaz. */
const API = "https://europe-southwest1-aquaradar-zaorit.cloudfunctions.net/api";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const eur = (n) => (n ?? 0).toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const num = (n) => (n ?? 0).toLocaleString("es-ES");
// Importes grandes en corto: 1,2 M€, 850 k€
const eurC = (n) => { n = n || 0; return n >= 1e6 ? (n / 1e6).toLocaleString("es-ES", { maximumFractionDigits: n >= 1e7 ? 0 : 1 }) + " M€" : n >= 1e4 ? Math.round(n / 1e3).toLocaleString("es-ES") + " k€" : eur(n); };
const hoyISO = () => new Date().toISOString().slice(0, 10);
const diasDesde = (f) => Math.round((new Date(hoyISO()) - new Date(f)) / 864e5);
const fechaCorta = (f) => f ? new Date(f).toLocaleDateString("es-ES", { day: "numeric", month: "short" }) : "";
const fechaLarga = (f) => f ? new Date(f).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" }) : "";
function haceTxt(f) { const d = diasDesde(f); return d <= 0 ? "hoy" : d === 1 ? "ayer" : `hace ${d} días`; }
const esMovil = () => matchMedia("(max-width:820px)").matches;
const dist = (a, b, c, d) => { const R = 6371000, p1 = a * Math.PI / 180, p2 = c * Math.PI / 180; const x = Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((d - b) * Math.PI / 360) ** 2; return Math.round(2 * R * Math.asin(Math.sqrt(x))); };
const iniciales = (n) => String(n || "").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
const hashN = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

/* Iconos de línea (24 px, trazo heredado) */
const ICO = {
  inicio: '<path d="M4 11.5 12 4l8 7.5V20h-5.5v-5.5h-5V20H4z"/>',
  bandeja: '<path d="M4 13.5 6.3 5h11.4L20 13.5V19H4z"/><path d="M4 13.5h4.5l1 2.5h5l1-2.5H20"/>',
  alerta: '<path d="M12 4 21 19.5H3z"/><path d="M12 10v4.5M12 17h.01"/>',
  cartera: '<path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20z"/><path d="M9 4v13.5M15 6.5V20"/>',
  radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l5.5-5.5"/>',
  noticias: '<rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M7 9h10M7 12.5h10M7 16h5"/>',
  kanban: '<rect x="3" y="4" width="5" height="16" rx="1.4"/><rect x="10" y="4" width="5" height="10" rx="1.4"/><rect x="17" y="4" width="4" height="13" rx="1.4"/>',
  ruta: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  panel: '<path d="M3 20.5h18M6.5 16.5v-5M11.5 16.5V6M16.5 16.5V9.5"/>',
  cumulo: '<circle cx="9" cy="10" r="5.5"/><circle cx="15.5" cy="14.5" r="5"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>', volver: '<path d="M15 5 8 12l7 7"/>', ir: '<path d="M9 5l7 7-7 7"/>',
  copiar: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  correo: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6.5L20 7"/>',
  tel: '<path d="M5 4h4l1.5 4.5L8 10a12 12 0 0 0 6 6l1.500-2.500L20 15v4a1.500 1.500 0 0 1-1.500 1.500A15.500 15.500 0 0 1 3.500 5.500 1.500 1.500 0 0 1 5 4z"/>',
  mapa: '<path d="M12 21s-6.5-5.600-6.500-11a6.500 6.500 0 0 1 13 0c0 5.400-6.500 11-6.500 11z"/><circle cx="12" cy="10" r="2.300"/>',
  ok: '<path d="m5 12.500 4.500 4.500L19 7.500"/>', mas: '<path d="M12 5v14M5 12h14"/>',
  descarga: '<path d="M12 4v11m0 0-4.500-4.500M12 15l4.500-4.500M5 19.500h14"/>',
  chispa: '<path d="M12 3.500l1.600 4.400 4.400 1.600-4.400 1.600L12 15.500l-1.600-4.400L6 9.500l4.400-1.600z"/>',
  edificio: '<path d="M5 20V5.500L13 4v16M13 9.500l6 1.500v9M3.500 20h17M8 8.500h2M8 12h2M8 15.500h2"/>',
  ojo: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12z"/><circle cx="12" cy="12" r="2.800"/>',
  papelera: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>',
  enviar: '<path d="M4 12 20 4.500 14.500 20l-3-6.500z"/>', reloj: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  estrella: '<path d="m12 4 2.400 5.200 5.600.700-4.200 3.900 1.100 5.600L12 16.600 7.100 19.400l1.100-5.600L4 9.900l5.600-.700z"/>',
  ayuda: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.400-1 1-1 1.700M12 17h.01"/>',
};
const ico = (k, cls = "") => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICO[k] || ""}</svg>`;

/* ── Perfiles ─────────────────────────────────────────────────────── */
const ROLES = {
  suscripcion: {
    nombre: "Suscripción", corto: "Suscripción", persona: "Suscriptor de riesgos",
    lema: "Decide las propuestas de empresa con los semáforos, el entorno y el análisis de la IA a la vista.",
    vistas: [["inicio", "Inicio", "inicio"], ["propuestas", "Propuestas", "bandeja"], ["alertas", "Alertas", "alerta"], ["cartera", "Cartera", "cartera"]],
    personas: [{ id: "marta", nombre: "Marta Rubio", cargo: "Suscriptora sénior" }, { id: "diego", nombre: "Diego Salas", cargo: "Suscriptor de empresas" }],
  },
  comercial: {
    nombre: "Comercial", corto: "Comercial", persona: "Mediador o comercial",
    lema: "Encuentra a pie de calle los negocios que encajan, prepara la visita y envía la propuesta a suscripción.",
    vistas: [["radar", "Radar", "radar"], ["noticias", "Noticias", "noticias"], ["zonas", "Zonas", "cartera"], ["crm", "Ventas", "kanban"], ["ruta", "Ruta", "ruta"], ["panel", "Panel", "panel"]],
    personas: [{ id: "alz-lucia", nombre: "Lucía Ortega", cargo: "Madrid centro", base: [40.4203, -3.7058] }, { id: "alz-pau", nombre: "Pau Ferrer", cargo: "Barcelona y Vallès", base: [41.3926, 2.164] }, { id: "alz-ines", nombre: "Inés Navarro", cargo: "Valencia", base: [39.4699, -0.3763] }],
  },
  direccion: {
    nombre: "Dirección", corto: "Dirección", persona: "Dirección técnica y comercial",
    lema: "Sigue de un vistazo el embudo comercial, la carga de suscripción y dónde se acumula el capital asegurado.",
    vistas: [["resumen", "Resumen", "panel"], ["cumulos", "Cúmulos", "cumulo"]],
    personas: [{ id: "elena", nombre: "Elena Prieto", cargo: "Directora técnica" }],
  },
};
const PREF = { suscripcion: "s", comercial: "c", direccion: "d" };

const store = {
  get(k, def) { try { const v = localStorage.getItem("ar2." + k); return v == null ? def : JSON.parse(v); } catch { return def; } },
  set(k, v) { try { localStorage.setItem("ar2." + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem("ar2." + k); } catch {} },
};

const S = {
  rol: null, vista: null, param: null,
  personas: store.get("personas", { suscripcion: "marta", comercial: "alz-lucia", direccion: "elena" }),
  // comercial
  negocios: [], filtros: { verde: 1, amarillo: 1, rojo: 1, cliente: 1 }, sector: "", me: null, zonas: [], leads: [], ficha: null,
  chat: [],
};
const persona = (rol = S.rol) => ROLES[rol].personas.find((p) => p.id === S.personas[rol]) || ROLES[rol].personas[0];
const comercialId = () => persona("comercial").id;
const comercialNombre = () => persona("comercial").nombre;

/* ── API del servidor de AquaRadar ────────────────────────────────── */
async function api(path, body, method) {
  const sep = path.includes("?") ? "&" : "?";
  const r = await fetch(`${API}${path}${sep}comercial=${comercialId()}`, {
    method: method || (body ? "POST" : "GET"),
    headers: body ? { "Content-Type": "application/json" } : {},
    body: body ? JSON.stringify({ ...body, comercial: comercialId() }) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || `Error ${r.status}`), { status: r.status });
  return j;
}
// Rutas de seguros: si el servidor aún no las tiene (404) se usa el plan B que se le pasa
let segOk = store.get("segOk", null);
async function apiSeg(path, body, planB) {
  if (segOk !== false) {
    try { const r = await api("/seg" + path, body); segOk = true; return r; }
    catch (e) { if (e.status === 404) { segOk = false; } else if (!planB) throw e; }
  }
  if (planB) return planB();
  throw new Error("El asistente no está disponible ahora mismo");
}

/* ── Avisos, carga y hoja inferior ────────────────────────────────── */
function toast(t, ms = 3200) { const e = $("#toast"); e.textContent = t; e.classList.add("on"); clearTimeout(e._t); e._t = setTimeout(() => e.classList.remove("on"), ms); }
function loading(t) { $("#loading").classList.toggle("hidden", !t); if (t) $("#loadingTxt").textContent = t; }
let sheetPrev = null;
function abrirHoja(html, cls = "") {
  const s = $("#sheet"); sheetPrev = document.activeElement;
  s.className = "sheet on " + cls; s.innerHTML = `<button class="x hojaX" aria-label="Cerrar">${ico("x")}</button>` + html;
  $("#sheetBg").classList.add("on"); document.body.classList.add("conHoja");
  $(".hojaX", s).onclick = cerrarHoja; s.scrollTop = 0;
  setTimeout(() => ($("[autofocus]", s) || $(".hojaX", s))?.focus({ preventScroll: true }), 60);
  return s;
}
function cerrarHoja() { $("#sheet").classList.remove("on"); $("#sheetBg").classList.remove("on"); document.body.classList.remove("conHoja"); sheetPrev?.focus?.({ preventScroll: true }); }
$("#sheetBg").onclick = cerrarHoja;
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { if ($("#sheet").classList.contains("on")) cerrarHoja(); else if (!$("#chat").classList.contains("hidden")) $("#chat").classList.add("hidden"); } });
async function copiar(t) { try { await navigator.clipboard.writeText(t); toast("Copiado al portapapeles"); } catch { toast("No se pudo copiar: selecciona el texto y cópialo a mano"); } }

/* ── Mapas ────────────────────────────────────────────────────────── */
// Overpass (OpenStreetMap): varios espejos, porque el principal se satura a menudo
const OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://maps.mail.ru/osm/tools/overpass/api/interpreter"];
async function overpassQ(q) {
  for (let i = 0; i < OVERPASS.length; i++) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), i === OVERPASS.length - 1 ? 22000 : 12000);
    try {
      const r = await fetch(OVERPASS[i] + "?data=" + encodeURIComponent(q), { signal: ctl.signal });
      if (r.ok) { const j = JSON.parse(await r.text()); if (j && Array.isArray(j.elements)) { clearTimeout(t); if (i) OVERPASS.unshift(OVERPASS.splice(i, 1)[0]); return j; } }
    } catch {}
    clearTimeout(t);
  }
  return null;
}
function baseMap(id, zoom = 16, centro = [40.4203, -3.7058], enPagina = false) {
  const m = L.map(id, { zoomControl: false, attributionControl: true, scrollWheelZoom: !enPagina, dragging: !(enPagina && L.Browser.mobile), tap: false }).setView(centro, zoom);
  L.control.zoom({ position: "bottomleft" }).addTo(m);
  m.attributionControl.setPrefix(false);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap", maxZoom: 19, className: "tOSM" }).addTo(m);
  return m;
}
const SEM = { verde: "#1e8927", ambar: "#e0a100", rojo: "#dc3149", gris: "#8a97a6" };
const SEM_TXT = { verde: "Favorable", ambar: "A revisar", rojo: "Desfavorable", gris: "Sin dato" };
function pinSem(color, txt = "", extra = "") { return L.divIcon({ html: `<div class="spin-pin ${extra}" style="--c:${color}">${txt}</div>`, className: "", iconSize: [28, 28], iconAnchor: [14, 14] }); }

/* ── Barras horizontales sencillas ────────────────────────────────── */
function barras(filas, color = "var(--azul-2)") {
  const max = Math.max(1, ...filas.map((f) => f[1]));
  return filas.map(([k, v, t]) => `<div class="hb"><span>${esc(k)}</span><div class="bar"><i style="width:${Math.max(v ? 3 : 0, v / max * 100)}%;background:${color}"></i></div><b>${t ?? num(v)}</b></div>`).join("") || `<p class="muted">Sin datos todavía.</p>`;
}

/* ── Navegación ───────────────────────────────────────────────────── */
const alEntrar = {};   // alEntrar["s-inicio"] = (param) => {…}
const alSalir = {};
function ruta() {
  const [, rol, vista, ...resto] = location.hash.split("/");
  if (!ROLES[rol]) return { rol: null };
  const v = ROLES[rol].vistas.find((x) => x[0] === vista) ? vista : ROLES[rol].vistas[0][0];
  return { rol, vista: v, param: resto.length ? decodeURIComponent(resto.join("/")) : null };
}
function ir(rol, vista, param) { location.hash = `#/${rol}/${vista || ROLES[rol].vistas[0][0]}${param ? "/" + encodeURIComponent(param) : ""}`; }
function pintarCabecera() {
  $("#roles").innerHTML = Object.entries(ROLES).map(([k, r]) => `<button role="tab" aria-selected="${k === S.rol}" data-rol="${k}" class="${k === S.rol ? "on" : ""}">${r.corto}</button>`).join("");
  const r = ROLES[S.rol], p = persona();
  $("#whoAv").textContent = iniciales(p.nombre); $("#whoNombre").textContent = p.nombre; $("#whoRol").textContent = `${r.nombre} · ${p.cargo}`;
  $("#nav").innerHTML = r.vistas.map(([v, t, i]) => `<a href="#/${S.rol}/${v}" data-v="${v}" class="${v === S.vista ? "on" : ""}" ${v === S.vista ? 'aria-current="page"' : ""}>${ico(i)}<span>${t}</span>${S.rol === "suscripcion" && v === "propuestas" ? `<b class="cnt" id="cntProp"></b>` : ""}${S.rol === "suscripcion" && v === "alertas" ? `<b class="cnt warn" id="cntAl"></b>` : ""}</a>`).join("");
  document.body.dataset.rol = S.rol;
  $("#chatSub").textContent = `Asistente de ${r.nombre.toLowerCase()}`;
  if (window.pintarContadores) pintarContadores();
}
$("#roles").onclick = (e) => { const b = e.target.closest("button"); if (b) ir(b.dataset.rol, store.get("ultima." + b.dataset.rol)); };
function navegar() {
  const r = ruta();
  if (!r.rol) { mostrarPortada(); return; }
  $("#portada").classList.add("hidden");
  const antes = S.rol && `${PREF[S.rol]}-${S.vista}`, ahora = `${PREF[r.rol]}-${r.vista}`;
  const cambiaRol = r.rol !== S.rol;
  if (antes && antes !== ahora) alSalir[antes]?.();
  Object.assign(S, r);
  store.set("rol", r.rol); store.set("ultima." + r.rol, r.vista);
  pintarCabecera();
  $$(".view").forEach((s) => s.classList.toggle("on", s.id === "v-" + ahora));
  document.body.dataset.vista = ahora;
  if (cambiaRol && window.chatReinicia) chatReinicia();
  alEntrar[ahora]?.(r.param);
  if (antes !== ahora) $("#v-" + ahora).scrollTop = 0;
}
window.addEventListener("hashchange", navegar);

/* ── Portada y selector de persona ────────────────────────────────── */
function tarjetasRol() {
  return Object.entries(ROLES).map(([k, r]) => `<button class="rolCard" data-rol="${k}"><span class="rcIco">${ico(r.vistas[k === "direccion" ? 0 : k === "comercial" ? 0 : 1][2])}</span><span class="rcTxt"><b>${r.persona}</b><span>${r.lema}</span></span>${ico("ir", "go")}</button>`).join("");
}
function mostrarPortada() {
  const p = $("#portada");
  p.innerHTML = `<div class="portadaIn">
    <div class="pMark"><svg class="mark" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="12.5"/><circle cx="16" cy="16" r="6.5"/><path class="hand" d="M16 16 25 7"/><circle class="dot" cx="16" cy="16" r="2"/></svg><span class="bname">AquaRadar<sup>2</sup></span></div>
    <h1 id="portadaT">El riesgo de una empresa, visto desde la calle y desde la mesa del suscriptor</h1>
    <p class="pLead">El comercial localiza negocios, prepara la visita y envía la propuesta. El suscriptor la recibe con los semáforos, el entorno a 250 m y una recomendación razonada, y decide. Elige con qué perfil quieres entrar; podrás cambiarlo arriba en cualquier momento.</p>
    <div class="rolCards">${tarjetasRol()}</div>
    <p class="pNota">Demostración preparada para Allianz Seguros. Los negocios del radar, el Catastro y las noticias son datos reales; las propuestas, las primas y la cartera son de prueba.</p>
  </div>`;
  p.classList.remove("hidden");
  $(".rolCards", p).onclick = (e) => { const b = e.target.closest("[data-rol]"); if (b) ir(b.dataset.rol, store.get("ultima." + b.dataset.rol)); };
}
$("#whoBtn").onclick = () => {
  const s = abrirHoja(`<h2>Perfil</h2><p class="muted">Cada perfil ve su parte de la herramienta. La propuesta que envía un comercial aparece en la bandeja de suscripción de este mismo navegador.</p>
    <div class="perfiles">${Object.entries(ROLES).map(([k, r]) => `<div class="perfil ${k === S.rol ? "on" : ""}"><b>${r.nombre}</b><div class="pers">${r.personas.map((p) => `<button data-rol="${k}" data-p="${p.id}" class="${k === S.rol && p.id === S.personas[k] ? "on" : ""}"><span class="av">${iniciales(p.nombre)}</span><span><b>${esc(p.nombre)}</b><small>${esc(p.cargo)}</small></span></button>`).join("")}</div></div>`).join("")}</div>
    <div class="row2 hojaPie"><button class="btn" id="btnPortada">Ver la presentación</button><button class="btn" id="btnReset">Restablecer la demo</button></div>`, "estrecha");
  s.onclick = (e) => {
    const b = e.target.closest("[data-p]");
    if (b) {
      const cambia = S.personas[b.dataset.rol] !== b.dataset.p;
      S.personas[b.dataset.rol] = b.dataset.p; store.set("personas", S.personas); cerrarHoja();
      if (b.dataset.rol !== S.rol) ir(b.dataset.rol, store.get("ultima." + b.dataset.rol));
      else { pintarCabecera(); if (cambia) { window.alCambiarPersona?.(); toast(`Hola, ${persona().nombre.split(" ")[0]}`); } }
    }
    if (e.target.closest("#btnPortada")) { cerrarHoja(); location.hash = "#/"; }
    if (e.target.closest("#btnReset")) {
      if (!confirm("Se borrarán las decisiones, las alertas revisadas y las propuestas enviadas desde este navegador. Las oportunidades y zonas del comercial no se tocan.")) return;
      ["decisiones", "alertas", "enviadas", "tour"].forEach((k) => store.del(k)); cerrarHoja(); toast("Demo restablecida"); window.alRestablecer?.(); navegar();
    }
  };
};

// Estética: clara (azules corporativos) u oscura «sonar»
function pintarTema() {
  const sonar = document.documentElement.dataset.tema === "sonar", b = $("#temaBtn");
  b.setAttribute("aria-pressed", sonar); b.setAttribute("aria-label", sonar ? "Cambiar a la estética clara" : "Cambiar a la estética oscura"); b.title = sonar ? "Estética clara" : "Estética oscura";
  document.querySelector('meta[name="theme-color"]').content = sonar ? "#070b12" : "#003781";
  document.querySelector('meta[name="color-scheme"]').content = sonar ? "dark" : "light";
}
$("#temaBtn").onclick = () => {
  const sonar = document.documentElement.dataset.tema !== "sonar";
  if (sonar) document.documentElement.dataset.tema = "sonar"; else delete document.documentElement.dataset.tema;
  store.set("tema", sonar ? "sonar" : "");
  pintarTema();
};
pintarTema();
