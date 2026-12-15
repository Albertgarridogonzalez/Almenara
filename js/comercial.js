"use strict";
/* Perfil comercial: radar de negocios reales, ficha, noticias, zonas, oportunidades, ruta y panel.
   Los negocios vienen de Google Places y el edificio del Catastro (servidor de AquaRadar);
   la puntuación, las primas y el encaje en suscripción se calculan aquí con tarifas de prueba. */

const COL = { verde: "#1e8927", amarillo: "#d99a00", rojo: "#dc3149", cliente: "#003781" };
const NIVEL = { verde: "Muy interesante", amarillo: "Interés medio", rojo: "Poco interés", cliente: "Ya es cliente" };
const ESTADOS = [["visitar", "Por visitar"], ["visitado", "Visitado"], ["interesado", "Interesado"], ["presupuesto", "Propuesta enviada"], ["ganado", "Ganado"], ["perdido", "Perdido"]];
// ap: apetito de suscripción (sobre 40) · rie: riesgo del sector (sobre 20, más es mejor) · importes por m² de prueba
const SECT = {
  oficina: { label: "Oficinas y despachos", ap: 38, rie: 20, m2: 180, conti: 650, conte: 420, tasa: 0.9, act: "oficina", ciber: 1, gancho: "equipos informáticos, datos de clientes y la responsabilidad civil profesional" },
  salud: { label: "Salud y clínicas", ap: 35, rie: 17, m2: 160, conti: 700, conte: 900, tasa: 1.1, act: "clinica", ciber: 1, gancho: "equipos caros, datos de pacientes y la responsabilidad civil sanitaria" },
  educacion: { label: "Educación y academias", ap: 33, rie: 16, m2: 300, conti: 600, conte: 300, tasa: 1.0, act: "academia", ciber: 1, gancho: "la afluencia de alumnos y los accidentes dentro del centro" },
  comercio: { label: "Comercio", ap: 29, rie: 13, m2: 110, conti: 600, conte: 520, tasa: 1.4, act: "comercio", gancho: "el robo, las lunas del escaparate y la mercancía" },
  atencion: { label: "Atención al público", ap: 27, rie: 13, m2: 140, conti: 620, conte: 380, tasa: 1.2, act: "servicios", gancho: "los clientes que pasan por el local y los daños por agua" },
  deporte: { label: "Gimnasios y deporte", ap: 25, rie: 12, m2: 600, conti: 560, conte: 330, tasa: 1.5, act: "gimnasio", gancho: "las lesiones de los socios y la maquinaria" },
  industria: { label: "Industria, talleres y almacenes", ap: 22, rie: 7, m2: 700, conti: 480, conte: 520, tasa: 2.4, act: "taller", gancho: "el incendio, la maquinaria y la mercancía de terceros" },
  horeca: { label: "Hostelería", ap: 17, rie: 6, m2: 140, conti: 650, conte: 560, tasa: 3.1, act: "restaurante", gancho: "la cocina, la campana de extracción y los clientes" },
  otros: { label: "Otros", ap: 19, rie: 11, m2: 120, conti: 600, conte: 350, tasa: 1.3, act: "servicios", gancho: "el local, lo que hay dentro y la responsabilidad civil" },
};
const EMP_TIPICO = { oficina: 14, salud: 9, deporte: 6, educacion: 16, industria: 12, atencion: 8, comercio: 4, horeca: 6, otros: 5 };

// Propuesta de seguros con tarifas orientativas de prueba
function proponer(sector, m2, empleados) {
  const s = SECT[sector] || SECT.otros;
  m2 = m2 || s.m2; empleados = empleados || EMP_TIPICO[sector] || 5;
  const continente = Math.round(m2 * s.conti / 1000) * 1000, contenido = Math.round(m2 * s.conte / 1000) * 1000;
  const lineas = [
    { producto: "Multirriesgo de empresa", detalle: `continente ${eurC(continente)} y contenido ${eurC(contenido)}`, importe: Math.max(280, Math.round((continente + contenido) * s.tasa / 1000 / 5) * 5) },
    { producto: "Responsabilidad civil", detalle: "explotación y patronal", importe: Math.round((170 + empleados * (sector === "horeca" || sector === "industria" ? 22 : 13)) / 5) * 5 },
  ];
  if (empleados >= 3) lineas.push({ producto: "Accidentes de convenio", detalle: `${empleados} empleados`, importe: empleados * 19 });
  if (s.ciber) lineas.push({ producto: "Ciberriesgo", detalle: "datos y paralización", importe: Math.round((230 + empleados * 9) / 5) * 5 });
  return { m2, empleados, continente, contenido, lineas, totalAnual: lineas.reduce((a, l) => a + l.importe, 0) };
}
function puntuarSeg(n, est) {
  const s = SECT[n.sector] || SECT.otros, pr = est || proponer(n.sector);
  const tam = Math.max(3, Math.min(30, Math.round(Math.log2(1 + pr.totalAnual / 150) * 6)));
  const partes = [
    { clave: "Apetito", puntos: s.ap, max: 40, motivo: `${s.label}: ${s.ap >= 33 ? "actividad preferente para suscripción" : s.ap >= 25 ? "actividad admitida sin condiciones especiales" : "suscripción suele pedir condiciones"}` },
    { clave: "Prima", puntos: tam, max: 30, motivo: `${eur(pr.totalAnual)} al año estimados ${est ? "con la superficie del Catastro" : "(tamaño típico del sector)"}` },
    { clave: "Riesgo", puntos: s.rie, max: 20, motivo: s.rie >= 16 ? "Siniestralidad baja en el sector" : s.rie >= 11 ? "Siniestralidad media en el sector" : "Sector con siniestros frecuentes o graves" },
  ];
  if (n.competencia) partes.push({ clave: "Póliza actual", puntos: -10, max: 0, motivo: "Tiene seguro con otra compañía: habrá que esperar al vencimiento" });
  if (n.cerrado) partes.push({ clave: "Estado", puntos: -30, max: 0, motivo: "Cerrado temporal o definitivamente" });
  const total = Math.max(1, Math.min(99, partes.reduce((a, b) => a + b.puntos, 0) + 9));
  return { total, nivel: n.cliente ? "cliente" : total >= 72 ? "verde" : total >= 52 ? "amarillo" : "rojo", partes };
}
const encaje = (sector) => { const a = ACT[SECT[sector]?.act || "servicios"]; return a.ap; };

/* ── Mapa del radar ───────────────────────────────────────────────── */
let map, capa, capaZonas, meMarker, radioCircle, radarListo = false, datosListos = null;
function iniciarRadar() {
  if (map) return;
  map = baseMap("map", 17, persona("comercial").base);
  capa = L.layerGroup().addTo(map); capaZonas = L.layerGroup().addTo(map);
  map.on("click", () => { cerrarFicha(); if (esMovil()) $("#list").classList.remove("on"); });
  map.on("zoomend", pintarPins);
  pintarFiltros();
}
alEntrar["c-radar"] = () => {
  iniciarRadar(); setTimeout(() => map.invalidateSize(), 60);
  cargarComercial();
  if (!radarListo) { radarListo = true; localizar(true); }
};
alSalir["c-radar"] = () => { if ($("#ficha").classList.contains("on")) cerrarFicha(); };

// Zonas y oportunidades del comercial (se guardan en el servidor, separadas de las de AquaRadar)
function cargarComercial(forzar) {
  if (datosListos && !forzar) return datosListos;
  return (datosListos = (async () => {
    try {
      [S.zonas, S.leads] = await Promise.all([api("/zonas"), api("/leads")]);
      S.zonas.forEach((z) => (z.anillo = typeof z.anillo === "string" ? JSON.parse(z.anillo || "[]") : z.anillo));
      if (!store.get("sembrado." + comercialId())) await sembrarLeads();
    } catch (e) { S.zonas = S.zonas || []; S.leads = S.leads || []; toast("No se pudo conectar con el servidor: " + e.message, 5000); datosListos = null; }
    pintarSelZonas();
  })());
}
function pintarSelZonas() {
  $("#zonaSel").innerHTML = `<option value="">Mis zonas</option>` + S.zonas.map((z) => `<option value="${z.id}">${esc(z.nombre)}</option>`).join("");
  if (!capaZonas) return;
  capaZonas.clearLayers();
  S.zonas.forEach((z) => L.polygon(z.anillo.map(([lo, la]) => [la, lo]), { color: z.color, weight: 2, fillOpacity: 0.05, dashArray: "6 4", interactive: false }).addTo(capaZonas));
}
// Primera vez: unas oportunidades de ejemplo (nombres inventados) para que el tablero no esté vacío
async function sembrarLeads() {
  const [la, lo] = persona("comercial").base, r = rng(hashN(comercialId()));
  const ej = [["Asesoría Montalbán", "oficina", "interesado", 2, "Vence su póliza en marzo. Quiere comparar el multirriesgo y añadir ciberriesgo."], ["Clínica Dental Ribera", "salud", "presupuesto", 5, "Enviada a suscripción. Pendiente de respuesta."], ["Academia Lumen", "educacion", "visitar", 0, ""], ["Óptica Mirador", "comercio", "visitado", 1, "Hablé con la encargada. Volver cuando esté el dueño."], ["Gimnasio Pulso", "deporte", "visitar", 3, ""], ["Gestoría Arce y Vidal", "oficina", "ganado", null, "Multirriesgo y RC contratados."], ["Taberna El Portón", "horeca", "perdido", null, "Renovó con su mediador de siempre."]];
  // Solo se añaden las que falten: si la siembra se cortó a medias, se completa sin pisar lo que ya se ha movido
  const nuevas = await Promise.all(ej.map(([nombre, sector, estado, dias, nota]) => {
    const id = `${comercialId()}-${hashN(nombre).toString(36)}`, lat = +(la + (r() - 0.5) * 0.012).toFixed(6), lon = +(lo + (r() - 0.5) * 0.016).toFixed(6);
    if (S.leads.some((x) => x.id === id)) return null;
    const pr = proponer(sector);
    return api("/leads", { id, nombre, sector, tipo: SECT[sector].label, direccion: "", lat, lon, estado, nota, proximaAccion: dias == null ? null : fechaRel(dias), potencialMes: Math.round(pr.totalAnual / 12), score: puntuarSeg({ sector }).total }).catch(() => null);
  }));
  S.leads.push(...nuevas.filter(Boolean));
  if (nuevas.some((x, i) => x === null && !S.leads.some((l) => l.nombre === ej[i][0]))) return;
  store.set("sembrado." + comercialId(), 1);
}
window.alCambiarPersona = () => {
  if (S.rol !== "comercial") { if (S.rol === "suscripcion") navegar(); return; }
  datosListos = null; S.negocios = []; S.nz = null; radarListo = false;
  if (map) { pintarNegocios(); map.setView(persona("comercial").base, 17); }
  navegar();
};

/* ── Buscar ───────────────────────────────────────────────────────── */
function localizar(auto) {
  const aqui = () => { const c = map.getCenter(); buscarEn(c.lat, c.lng); };
  if (!navigator.geolocation) return aqui();
  $("#stats").textContent = "Detectando tu ubicación…";
  navigator.geolocation.getCurrentPosition(
    (p) => { S.me = [p.coords.latitude, p.coords.longitude]; buscarEn(...S.me, true); },
    () => { if (!auto) toast("Sin permiso de ubicación: busco en el centro del mapa"); aqui(); },
    { enableHighAccuracy: false, timeout: 7000, maximumAge: 300000 });
}
async function buscarEn(lat, lon, esYo) {
  const radio = +$("#radio").value;
  meMarker?.remove(); radioCircle?.remove();
  if (esYo) meMarker = L.marker([lat, lon], { icon: L.divIcon({ html: '<div class="me"></div>', className: "", iconSize: [22, 22] }), zIndexOffset: 1000, interactive: false }).addTo(map);
  radioCircle = L.circle([lat, lon], { radius: radio, color: "#003781", weight: 1.2, dashArray: "4 6", fillColor: "#13a0d3", fillOpacity: 0.06, interactive: false }).addTo(map);
  map.setView([lat, lon], radio <= 300 ? 17 : radio <= 500 ? 16 : 15);
  await ejecutarBusqueda({ lat, lon, radio }, lat, lon);
}
const OSM_SECT = [[/office|lawyer|accountant|estate_agent|insurance|bank|coworking|company|it|consult/, "oficina"], [/dentist|doctors|clinic|pharmacy|veterinary|hospital|optician|physiotherap|medical/, "salud"], [/fitness|sports|gym|swimming|dance/, "deporte"], [/school|college|university|kindergarten|language_school|driving_school|music_school|library/, "educacion"], [/car_repair|car|craft|industrial|warehouse|tyres|carpenter|electrician|plumber|printer/, "industria"], [/hotel|hostel|hairdresser|beauty|laundry|funeral|community|place_of_worship|theatre|cinema/, "atencion"], [/restaurant|cafe|bar|pub|fast_food|bakery|ice_cream|nightclub/, "horeca"], [/shop/, "comercio"]];
// Plan B sin cupo de Google: los negocios con nombre de OpenStreetMap
async function buscarOSM(lat, lon, radio) {
  const q = `[out:json][timeout:20];(nwr["shop"]["name"](around:${radio},${lat},${lon});nwr["amenity"~"restaurant|cafe|bar|pub|fast_food|pharmacy|bank|school|kindergarten|clinic|dentist|doctors|car_repair|veterinary|language_school|driving_school|theatre|cinema"]["name"](around:${radio},${lat},${lon});nwr["office"]["name"](around:${radio},${lat},${lon});nwr["craft"]["name"](around:${radio},${lat},${lon});nwr["leisure"="fitness_centre"]["name"](around:${radio},${lat},${lon});nwr["tourism"="hotel"]["name"](around:${radio},${lat},${lon}););out center tags 300;`;
  const j = await overpassQ(q);
  if (!j) throw new Error("OpenStreetMap no responde");
  return j.elements.map((e) => {
    const t = e.tags, tipo = t.amenity || t.craft || t.office || t.tourism || t.leisure || t.shop, k = `${t.shop ? "shop " : ""}${t.office ? "office " : ""}${tipo}`;
    return { id: `osm-${e.type[0]}${e.id}`, nombre: t.name, direccion: [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(", ") + (t["addr:city"] ? `, ${t["addr:postcode"] || ""} ${t["addr:city"]}` : ""), lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, tipo: TIPO_OSM[tipo] || String(tipo).replace(/_/g, " "), sector: (OSM_SECT.find(([re]) => re.test(k)) || [0, "otros"])[1], telefono: t.phone || t["contact:phone"] || null, web: t.website || t["contact:website"] || null, osm: true };
  }).filter((n) => n.lat);
}
async function ejecutarBusqueda(body, lat, lon) {
  loading("Buscando negocios y puntuándolos");
  let negocios = [], origen = "google";
  try { negocios = (await api("/buscar", body)).negocios; }
  catch (e) {
    try { const c = body.poligono ? null : [body.lat, body.lon, body.radio]; if (!c) throw e; negocios = await buscarOSM(...c); origen = "osm"; toast("Google Places ha llegado al límite de hoy: muestro los negocios de OpenStreetMap", 5200); }
    catch { toast(e.message, 6000); }
  }
  S.origen = origen;
  S.negocios = negocios.map((n) => ({ ...n, score: puntuarSeg(n), distancia: lat != null ? dist(lat, lon, n.lat, n.lon) : null })).sort((a, b) => b.score.total - a.score.total);
  pintarNegocios();
  if (!negocios.length) toast("No hay negocios en esta zona. Prueba con un radio mayor.");
  loading(false);
}
$("#btnAqui").onclick = () => localizar();
$("#btnCentro").onclick = () => { const c = map.getCenter(); buscarEn(c.lat, c.lng); };
$("#zonaSel").onchange = (e) => {
  const z = S.zonas.find((x) => x.id === e.target.value); e.target.value = ""; if (!z) return;
  radioCircle?.remove();
  const pol = L.polygon(z.anillo.map(([lo, la]) => [la, lo])); map.fitBounds(pol.getBounds(), { padding: [30, 30] });
  const c = pol.getBounds().getCenter();
  ejecutarBusqueda({ poligono: z.anillo }, S.me?.[0] ?? c.lat, S.me?.[1] ?? c.lng);
};

/* ── Buscador de direcciones, locales y zonas ─────────────────────── */
let sugs = [], sugT, sugI = -1;
function etiquetaPhoton(p) {
  const calle = [p.street, p.housenumber].filter(Boolean).join(" ");
  const titulo = p.name || calle || p.city;
  const resto = [p.name ? calle : null, p.locality || p.district, p.city, p.state].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i && v !== titulo).join(", ");
  return { titulo, resto };
}
function pintarSugs() {
  $("#sug").innerHTML = sugs.map((s, i) => `<div data-i="${i}" class="${i === sugI ? "on" : ""}">${esc(s.titulo)}<small>${esc(s.resto)}</small></div>`).join("") +
    `<div class="g" data-g="1">Buscar «${esc($("#q").value)}» en Google</div>`;
  $("#sug").classList.toggle("hidden", !$("#q").value.trim());
}
$("#q").oninput = () => {
  clearTimeout(sugT); sugI = -1;
  const t = $("#q").value.trim();
  if (t.length < 3) { sugs = []; return pintarSugs(); }
  sugT = setTimeout(async () => {
    const c = map.getCenter();
    try {
      const j = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(t)}&limit=6&lat=${c.lat}&lon=${c.lng}&bbox=-18.5,27.5,4.6,44`).then((r) => r.json());
      sugs = j.features.map((f) => ({ ...etiquetaPhoton(f.properties), lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], extent: f.properties.extent }));
    } catch { sugs = []; }
    pintarSugs();
  }, 250);
};
async function buscarGoogle() {
  const t = $("#q").value.trim(); if (!t) return;
  const c = map.getCenter();
  $("#sug").innerHTML = `<div class="muted">Buscando en Google…</div>`;
  try {
    const r = await api(`/lugares?q=${encodeURIComponent(t)}&lat=${c.lat.toFixed(4)}&lon=${c.lng.toFixed(4)}`);
    sugs = r.map((p) => ({ titulo: p.nombre, resto: [p.tipo, p.direccion].filter(Boolean).join(" · "), lat: p.lat, lon: p.lon, placeId: p.id }));
    sugI = sugs.length ? 0 : -1; pintarSugs();
    if (!sugs.length) $("#sug").innerHTML = `<div class="muted">No se ha encontrado nada.</div>`;
  } catch (e) { $("#sug").innerHTML = `<div class="muted">${esc(e.message)}</div>`; }
}
function irA(s) {
  $("#sug").classList.add("hidden"); $("#q").value = s.titulo; $("#q").blur();
  if (s.extent) { const [w, n, e, so] = s.extent; const d = dist(n, w, so, e) / 2; $("#radio").value = d > 650 ? "800" : d > 400 ? "500" : "300"; }
  buscarEn(s.lat, s.lon).then(() => { if (s.placeId) { const n = S.negocios.find((x) => x.id === s.placeId); if (n) abrirFicha(n); } });
}
$("#sug").onmousedown = (e) => { e.preventDefault(); const d = e.target.closest("[data-i],[data-g]"); if (!d) return; if (d.dataset.g) buscarGoogle(); else irA(sugs[+d.dataset.i]); };
$("#q").onkeydown = (e) => {
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sugI = Math.max(-1, Math.min(sugs.length - 1, sugI + (e.key === "ArrowDown" ? 1 : -1))); pintarSugs(); }
  if (e.key === "Enter") { e.preventDefault(); if (sugI >= 0 && sugs[sugI]) irA(sugs[sugI]); else buscarGoogle(); }
  if (e.key === "Escape") $("#sug").classList.add("hidden");
};
$("#q").onblur = () => setTimeout(() => $("#sug").classList.add("hidden"), 150);
$("#q").onfocus = () => { if ($("#q").value.trim()) pintarSugs(); };
document.addEventListener("keydown", (e) => { if (e.key === "/" && S.rol === "comercial" && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); ir("comercial", "radar"); setTimeout(() => $("#q").focus(), 80); } });

function visibles() { return S.negocios.filter((n) => S.filtros[n.score.nivel] && (!S.sector || n.sector === S.sector)); }
function pintarFiltros() {
  $("#filters").innerHTML = Object.keys(COL).map((k) => `<button class="chip ${S.filtros[k] ? "" : "off"}" data-f="${k}" aria-pressed="${!!S.filtros[k]}"><i style="background:${COL[k]}"></i>${NIVEL[k]}</button>`).join("") +
    `<select id="fSector" class="chip" aria-label="Sector"><option value="">Todos los sectores</option>${Object.entries(SECT).map(([k, v]) => `<option value="${k}" ${S.sector === k ? "selected" : ""}>${esc(v.label)}</option>`).join("")}</select>`;
  $("#filters").onclick = (e) => { const c = e.target.closest("[data-f]"); if (!c) return; S.filtros[c.dataset.f] ^= 1; pintarFiltros(); pintarNegocios(); };
  $("#fSector").onchange = (e) => { S.sector = e.target.value; pintarNegocios(); };
}
/* Marcadores sin solaparse según el zoom: todos de cerca, el mejor de cada grupo a media distancia y bolas con el recuento de lejos */
const PRIO = { verde: 3, cliente: 2, amarillo: 1, rojo: 0 };
const OFFS = [[0, 0], [0, -27], [0, 27], [39, 0], [-39, 0], [39, -27], [-39, -27], [39, 27], [-39, 27], [0, -54], [0, 54], [78, 0], [-78, 0]];
function pinMarker(n, ll) {
  const nv = n.score.nivel, txt = nv === "cliente" ? "★" : n.score.total;
  return L.marker(ll, { icon: L.divIcon({ html: `<div class="pin p-${nv}">${txt}</div>`, className: "pinw", iconSize: [34, 24], iconAnchor: [17, 12] }), zIndexOffset: PRIO[nv] * 100 + n.score.total, riseOnHover: true })
    .bindTooltip(`${esc(n.nombre)} · ${n.score.total}`).on("click", () => abrirFicha(n));
}
function pintarPins() {
  if (!capa) return;
  capa.clearLayers();
  const vs = S.vis || [], z = map.getZoom();
  if (!vs.length) return;
  if (z <= 14) {
    const grupos = [];
    vs.forEach((n) => {
      const p = map.project([n.lat, n.lon], z);
      const g = grupos.find((q) => Math.hypot(q.x - p.x, q.y - p.y) < 80);
      if (g) { g.m.push(n); g.x += (p.x - g.x) / g.m.length; g.y += (p.y - g.y) / g.m.length; } else grupos.push({ x: p.x, y: p.y, m: [n] });
    });
    grupos.map((q) => q.m).forEach((g) => {
      if (g.length === 1) return pinMarker(g[0], [g[0].lat, g[0].lon]).addTo(capa);
      const lat = g.reduce((a, n) => a + n.lat, 0) / g.length, lon = g.reduce((a, n) => a + n.lon, 0) / g.length;
      const verdes = g.filter((n) => n.score.nivel === "verde").length, d = g.length > 50 ? 54 : g.length > 15 ? 46 : 38;
      L.marker([lat, lon], { icon: L.divIcon({ html: `<div class="clu" style="width:${d}px;height:${d}px"><b>${g.length}</b>${verdes ? `<i>${verdes}</i>` : ""}</div>`, className: "pinw", iconSize: [d, d], iconAnchor: [d / 2, d / 2] }), zIndexOffset: 500 })
        .bindTooltip(`${g.length} negocios · ${verdes} muy interesantes`)
        .on("click", () => map.flyToBounds(L.latLngBounds(g.map((n) => [n.lat, n.lon])).pad(0.3), { maxZoom: 17, duration: 0.6 })).addTo(capa);
    });
    return;
  }
  const W = 38, H = 26, puestos = [], separar = z >= 17;
  const orden = [...vs].sort((a, b) => PRIO[b.score.nivel] - PRIO[a.score.nivel] || b.score.total - a.score.total);
  const choca = (x, y) => puestos.some((q) => Math.abs(q.x - x) < W && Math.abs(q.y - y) < H);
  orden.forEach((n) => {
    const p = map.project([n.lat, n.lon], z);
    const off = (separar ? OFFS : OFFS.slice(0, 1)).find(([dx, dy]) => !choca(p.x + dx, p.y + dy));
    if (!off) return;
    const x = p.x + off[0], y = p.y + off[1]; puestos.push({ x, y });
    const ll = map.unproject([x, y], z);
    if (off[0] || off[1]) {
      L.polyline([[n.lat, n.lon], ll], { color: "#1b2a3d", weight: 1.2, opacity: 0.45, interactive: false }).addTo(capa);
      L.circleMarker([n.lat, n.lon], { radius: 3, color: "#fff", weight: 1.5, fillColor: COL[n.score.nivel], fillOpacity: 1, interactive: false }).addTo(capa);
    }
    pinMarker(n, ll).addTo(capa);
  });
}
function pintarNegocios() {
  const vs = visibles();
  S.vis = vs; pintarPins();
  const c = (k) => S.negocios.filter((n) => n.score.nivel === k).length;
  $("#stats").innerHTML = S.negocios.length ? `<b>${S.negocios.length}</b> negocios <span><i style="background:${COL.verde}"></i>${c("verde")}</span><span><i style="background:${COL.amarillo}"></i>${c("amarillo")}</span><span><i style="background:${COL.rojo}"></i>${c("rojo")}</span><span><i style="background:${COL.cliente}"></i>${c("cliente")} clientes</span>` : "Pulsa «Alrededor de mí» para empezar";
  $("#list").innerHTML = `<div class="listCab"><b>${vs.length} negocio${vs.length === 1 ? "" : "s"}, del más al menos interesante</b><button class="x" data-cerrar aria-label="Cerrar la lista"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>` + vs.map((n) => `<button class="li" data-i="${S.negocios.indexOf(n)}"><span class="sc" style="background:${COL[n.score.nivel]}">${n.score.nivel === "cliente" ? "★" : n.score.total}</span><span><b>${esc(n.nombre)}</b><small>${esc(n.tipo)}${n.distancia != null ? " · " + n.distancia + " m" : ""}${n.competencia ? " · asegurado con otra compañía" : ""}</small></span></button>`).join("") || `<p class="muted pad">Sin resultados con estos filtros.</p>`;
}
$("#list").onclick = (e) => { if (e.target.closest("[data-cerrar]")) return $("#list").classList.remove("on"); const li = e.target.closest(".li"); if (!li) return; if (esMovil()) $("#list").classList.remove("on"); abrirFicha(S.negocios[+li.dataset.i]); };
$("#listToggle").onclick = () => $("#list").classList.toggle("on");
$("#stats").onclick = () => { if (S.negocios.length) $("#list").classList.toggle("on"); else localizar(); };

/* ── Ficha del negocio ────────────────────────────────────────────── */
let selMarker = null;
function marcarSel(n) {
  if (n.lat == null || n.lon == null) return;
  selMarker?.remove();
  selMarker = L.marker([n.lat, n.lon], { icon: L.divIcon({ html: `<div class="selm" style="--c:${COL[n.score?.nivel] || COL.verde}"></div>`, className: "", iconSize: [26, 26] }), zIndexOffset: 2000, interactive: false })
    .bindTooltip(esc(n.nombre), { permanent: true, direction: "top", offset: [0, -16], className: "seltip" }).addTo(map);
  const z = Math.max(map.getZoom(), 18), sz = map.getSize();
  const off = esMovil() ? L.point(0, 0) : L.point(Math.min(220, sz.x / 4), 0);
  map.flyTo(map.unproject(map.project([n.lat, n.lon], z).add(off), z), z, { duration: 0.9 });
}
// En el móvil la ficha ocupa la pantalla: el botón «atrás» del teléfono también la cierra
window.addEventListener("popstate", () => { if ($("#ficha").classList.contains("on") && !history.state?.ficha) cerrarFicha(); });
function cerrarFichaUI() { if (history.state?.ficha) history.back(); else cerrarFicha(); }
function cerrarFicha() { $("#ficha").classList.remove("on"); $("#v-c-radar").classList.remove("conficha"); document.body.classList.remove("conficha"); selMarker?.remove(); selMarker = null; }
function fichaLocal(n) {
  return { ...n, telefonoInt: n.telefono, horario: [], valoracion: null, reseñas: 0, catastro: null, estimacion: { empleados: EMP_TIPICO[n.sector], m2: null, fuente: "Media del sector" } };
}
async function abrirFicha(n) {
  const p = $("#ficha");
  if (esMovil() && !history.state?.ficha) history.pushState({ ficha: 1 }, "");
  marcarSel(n); $("#v-c-radar").classList.add("conficha"); document.body.classList.add("conficha");
  S.ficha = { ...n, cargando: true };
  p.innerHTML = cabecera(n) + `<div class="pb"><div class="skel"></div><div class="skel" style="width:70%"></div><div class="skel"></div><p class="muted">Consultando Google y el Catastro…</p></div>`;
  p.classList.add("on"); p.scrollTop = 0;
  try {
    const f = String(n.id).startsWith("osm-") ? fichaLocal(n) : await api(`/ficha?id=${encodeURIComponent(n.id)}`);
    f.distancia = n.distancia;
    f.seg = proponer(f.sector, f.estimacion?.m2, f.estimacion?.empleados);
    f.score = puntuarSeg(f, f.estimacion?.m2 ? f.seg : null);
    S.ficha = f;
    const i = S.negocios.findIndex((x) => x.id === f.id); if (i >= 0) { S.negocios[i].score = f.score; pintarNegocios(); }
    f.iaCargando = true;
    pintarFicha("resumen");
    argumento(f).then((ia) => { f.arg = ia; }).finally(() => {
      f.iaCargando = false;
      if (S.ficha === f && p.classList.contains("on") && $(".ptabs button.on")?.dataset.t === "resumen") { const y = p.scrollTop; pintarFicha("resumen"); p.scrollTop = y; }
    });
  } catch (e) { $(".pb", p).innerHTML = `<div class="box">No se pudo cargar la ficha: ${esc(e.message)}. <button class="btn sm" id="fReint">Reintentar</button></div>`; $("#fReint").onclick = () => abrirFicha(n); }
}
function argumentoLocal(f) {
  const s = SECT[f.sector] || SECT.otros, c = f.catastro;
  return {
    argumento: `En ${f.nombre} (${String(f.tipo || s.label).toLowerCase()}) lo que más puede preocupar es ${s.gancho}.${c?.año && +c.año < 1975 ? ` El edificio es de ${c.año}, así que conviene preguntar por la instalación eléctrica y las tuberías.` : ""}${f.competencia ? " Ya tiene póliza con otra compañía: ofrécele comparar coberturas antes del vencimiento." : ""}`,
    preguntas: ["¿Cuándo vence el seguro actual y con quién lo tiene?", "¿El local es propio o alquilado, y quién asegura el continente?", f.sector === "horeca" ? "¿Cada cuánto se limpia la campana y el conducto de extracción?" : "¿Ha tenido algún siniestro en los últimos tres años?"],
    riesgos: [c?.viviendas ? "Hay viviendas en el edificio: daños a terceros por agua o humo" : "Estado de la instalación eléctrica", f.sector === "comercio" ? "Protección del escaparate y alarma" : "Extintores revisados y señalizados"],
    local: true,
  };
}
async function argumento(f) {
  if (f.arg) return f.arg;
  if (String(f.id).startsWith("osm-")) return argumentoLocal(f);
  try { const r = await apiSeg(`/argumento?id=${encodeURIComponent(f.id)}`, undefined, () => null); return r?.argumento ? r : argumentoLocal(f); } catch { return argumentoLocal(f); }
}
function cabecera(f, tab) {
  const tabs = [["resumen", "Resumen"], ["noticias", "Noticias"], ["contactar", "Contactar"], ["crm", "Seguimiento"], ["suscripcion", "Suscripción"]];
  return `<div class="ph"><button class="x" onclick="cerrarFichaUI()" aria-label="Cerrar y volver al mapa">${ico("x")}</button>
  <div class="hero"><div class="ring" style="--p:${f.score.total};--c:${COL[f.score.nivel]}"><b>${f.score.total}</b></div>
  <div class="heroTxt"><span class="tag" style="--c:${COL[f.score.nivel]}">${NIVEL[f.score.nivel]}</span>
  <h2>${esc(f.nombre)}</h2><div class="muted">${esc(f.tipo)}${f.distancia != null ? " · a " + f.distancia + " m" : ""}</div></div></div>
  ${tab ? `<div class="ptabs" role="tablist">${tabs.map(([k, v]) => `<button role="tab" aria-selected="${tab === k}" data-t="${k}" class="${tab === k ? "on" : ""}">${v}</button>`).join("")}</div>` : ""}</div>`;
}
const leadDe = (f) => S.leads.find((l) => l.placeId === f.id || l.id === f.id);
const enviadaDe = (f) => store.get("enviadas", []).find((e) => e.placeId === f.id);
function pintarFicha(tab) {
  const f = S.ficha, p = $("#ficha"), lead = leadDe(f), kv = (k, v) => `<div class="kv"><span>${k}</span><span>${v}</span></div>`;
  let body = "";
  if (tab === "resumen") {
    const c = f.catastro, sg = f.seg;
    body = `
    ${f.iaCargando ? `<div class="box ai"><b>Preparando el argumento de visita</b><div class="skel"></div><div class="skel" style="width:65%"></div></div>` : ""}${f.arg?.argumento ? `<div class="box ai"><b>Por qué visitarle</b><p>${esc(f.arg.argumento)}</p>${f.arg.preguntas?.length ? `<b>Preguntas para la visita</b><ul>${f.arg.preguntas.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}${f.arg.riesgos?.length ? `<b>Qué mirar en el local</b><ul>${f.arg.riesgos.map((q) => `<li>${esc(q)}</li>`).join("")}</ul>` : ""}</div>` : ""}
    <div class="sec">Puntuación explicada</div>
    ${f.score.partes.map((x) => `<div class="score"><span>${x.clave}</span><div class="bar"><i style="width:${x.max ? Math.max(0, x.puntos) / x.max * 100 : 100}%;background:${x.puntos < 0 ? COL.rojo : "var(--azul-2)"}"></i></div><b>${x.puntos > 0 ? "+" : ""}${x.puntos}</b></div><div class="scoreM">${esc(x.motivo)}</div>`).join("")}
    <div class="sec">Seguros que encajan <span class="badge">tarifas de prueba</span></div>
    ${sg.lineas.map((l) => `<div class="kv"><span>${esc(l.producto)}<br><small class="muted">${esc(l.detalle)}</small></span><span>${eur(l.importe)}</span></div>`).join("")}
    <div class="kv total"><span><b>Prima potencial</b></span><b>${eur(sg.totalAnual)} al año</b></div>
    ${kv("Local estimado", `${num(sg.m2)} m² <small class="muted">(${f.estimacion?.m2 ? "Catastro" : "típico del sector"})</small>`)}${kv("Empleados estimados", `${sg.empleados} <small class="muted">(${esc(f.estimacion?.fuente || "media del sector")})</small>`)}${kv("Seguro actual", f.competencia ? `Con otra compañía <span class="badge">prueba</span>` : "No se le conoce")}
    <div class="sec">Contacto <span class="badge">${f.osm ? "OpenStreetMap" : "Google"}</span></div>
    ${kv("Dirección", esc(f.direccion || "—"))}${kv("Teléfono", f.telefono ? `<a href="tel:${esc(f.telefonoInt || f.telefono)}">${esc(f.telefono)}</a>` : "—")}${kv("Web", f.web ? `<a href="${esc(f.web)}" target="_blank" rel="noopener">${esc(f.web.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").slice(0, 32))}</a>` : "—")}${kv("Valoración", f.valoracion ? `${String(f.valoracion).replace(".", ",")} sobre 5 (${num(f.reseñas)} reseñas)` : "—")}
    ${f.horario?.length ? `<details class="horario"><summary>Horario</summary>${f.horario.map((h) => `<div>${esc(h)}</div>`).join("")}</details>` : ""}
    <div class="sec">Edificio <span class="badge">Catastro</span></div>
    ${c ? kv("Uso", esc(c.uso || "—")) + kv("Superficie del edificio", c.superficie ? num(c.superficie) + " m²" : "—") + kv("Locales / viviendas", `${c.locales ?? "—"} / ${c.viviendas ?? 0}`) + kv("Año de construcción", esc(c.año || "—")) + kv("Referencia catastral", `<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.referencia)}</a>`) : `<p class="muted">El Catastro no devuelve datos para este punto.</p>`}
    <p class="note">Nombre, contacto y valoración: ${f.osm ? "OpenStreetMap" : "Google Places"}. Edificio: sede electrónica del Catastro. Empleados, capitales y primas: estimación por superficie y sector con tarifas de prueba.</p>`;
  }
  if (tab === "noticias") body = `<div id="newsBox"><div class="skel"></div><div class="skel" style="width:60%"></div><p class="muted">Buscando noticias publicadas de este negocio y su zona…</p></div>`;
  if (tab === "contactar") body = `<p class="muted">Un primer contacto redactado con los datos de la ficha${f.gancho ? " y la noticia más reciente" : ""}. Revísalo antes de enviarlo.</p>
    <div class="seg ancho" id="bTipos" role="tablist"><button data-b="email" role="tab">Correo</button><button data-b="llamada" role="tab">Guion de llamada</button><button data-b="whatsapp" role="tab">WhatsApp</button></div>
    <textarea id="borrador" class="alto" placeholder="Elige un formato" aria-label="Borrador"></textarea>
    <div class="row2"><button class="btn" id="copiar">${ico("copiar")}<span>Copiar</span></button>${f.telefonoInt ? `<a class="btn" href="https://wa.me/${esc(f.telefonoInt.replace(/\D/g, ""))}" target="_blank" rel="noopener">Abrir WhatsApp</a>` : ""}</div>`;
  if (tab === "crm") body = `<label class="campo"><span>Estado</span><select id="lEstado">${ESTADOS.map(([k, v]) => `<option value="${k}" ${lead?.estado === k ? "selected" : ""}>${v}</option>`).join("")}</select></label>
    <label class="campo"><span>Próxima acción</span><input type="date" id="lFecha" value="${esc(lead?.proximaAccion || "")}"></label>
    <label class="campo"><span>Notas</span><textarea id="lNota" placeholder="Con quién hablaste, cuándo vence su póliza, qué necesita">${esc(lead?.nota || "")}</textarea></label>
    <div class="row2"><button class="btn pri" id="lGuardar">Guardar en mis oportunidades</button>${lead ? `<button class="btn" id="lBorrar">${ico("papelera")}<span>Quitar</span></button>` : ""}</div>`;
  if (tab === "suscripcion") {
    const env = enviadaDe(f), ap = encaje(f.sector), dec = env && decisionDe(env.id);
    body = env ? `<div class="box ${dec ? "" : "ai"}"><b>${dec ? `Suscripción ha decidido: ${VER[dec.decision].t.toLowerCase()}` : "Enviada a suscripción"}</b><p>${dec ? `${esc(dec.por)}, ${fechaLarga(dec.fecha)}.${dec.motivo ? ` «${esc(dec.motivo)}»` : ""}` : `Propuesta n.º ${env.id}, enviada ${haceTxt(env.enviada)}. Aún no hay decisión.`}</p></div>
      <p class="muted">Para ver cómo la recibe el suscriptor, cambia al perfil de suscripción.</p><a class="btn" href="#/suscripcion/propuestas/${env.id}">${ico("bandeja")}<span>Abrirla en la bandeja de suscripción</span></a>`
      : `<div class="encaje e-${ap}"><span class="pt" style="background:${SEM[ap]}"></span><div><b>${{ verde: "Encaja en apetito", ambar: "Suele aceptarse con condiciones", rojo: "Fuera de apetito por actividad" }[ap]}</b><small>${esc(ACT[SECT[f.sector]?.act || "servicios"].n)}, según el catálogo de suscripción</small></div></div>
      <p class="muted">Marca lo que hayas visto en la visita. La propuesta llega a la bandeja del suscriptor con estos datos, el edificio del Catastro y los negocios colindantes del radar.</p>
      <fieldset class="checks"><legend>Protecciones que tiene el local</legend>${Object.entries(PROT).map(([k, t]) => `<label><input type="checkbox" name="prot" value="${k}" ${["extintores"].includes(k) ? "checked" : ""}><span>${t}</span></label>`).join("")}</fieldset>
      <label class="campo"><span>Capital a asegurar (continente y contenido)</span><input type="number" id="sCap" inputmode="numeric" min="10000" step="1000" value="${f.seg.continente + f.seg.contenido}"></label>
      <label class="campo"><span>Nota para el suscriptor</span><textarea id="sNota" maxlength="400" placeholder="Lo que no sale en los datos: estado del local, reforma reciente, quién decide"></textarea></label>
      <button class="btn pri ancho" id="sEnviar">${ico("enviar")}<span>Enviar a suscripción</span></button>`;
  }
  p.innerHTML = cabecera(f, tab) + `<div class="pb">${body}</div>
   <div class="acts"><a class="btn" href="https://www.google.com/maps/dir/?api=1&destination=${f.lat},${f.lon}" target="_blank" rel="noopener">${ico("mapa")}<span>Ir</span></a>${f.telefono ? `<a class="btn" href="tel:${esc(f.telefonoInt || f.telefono)}">${ico("tel")}<span>Llamar</span></a>` : ""}<button class="btn pri" id="aRuta">${lead ? `${ico("ok")}<span>En seguimiento</span>` : `${ico("estrella")}<span>A mi ruta</span>`}</button></div>`;
  $$(".ptabs button", p).forEach((b) => (b.onclick = () => { pintarFicha(b.dataset.t); p.scrollTop = 0; }));
  $(".ptabs button.on", p)?.scrollIntoView({ inline: "center", block: "nearest" });
  $("#aRuta").onclick = () => lead ? pintarFicha("crm") : guardarLead({ estado: "visitar" }).then(() => pintarFicha(tab));
  if (tab === "noticias") cargarNoticias();
  if (tab === "contactar") {
    $("#bTipos").onclick = async (e) => {
      const b = e.target.closest("[data-b]"); if (!b) return;
      $$("#bTipos button").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
      $("#borrador").value = "Redactando…";
      const t = await borradorComercial(b.dataset.b, f); if ($("#borrador")) $("#borrador").value = t;
    };
    $("#copiar").onclick = () => copiar($("#borrador").value);
  }
  if (tab === "crm") {
    $("#lGuardar").onclick = () => guardarLead({ estado: $("#lEstado").value, proximaAccion: $("#lFecha").value, nota: $("#lNota").value }, "Guardado en tus oportunidades").then(() => pintarFicha("crm"));
    if ($("#lBorrar")) $("#lBorrar").onclick = async () => { if (!confirm(`¿Quitar «${lead.nombre}» de tus oportunidades?`)) return; await api(`/leads?id=${lead.id}`, null, "DELETE").catch(() => {}); S.leads = S.leads.filter((l) => l !== lead); toast("Quitado de tus oportunidades"); pintarFicha("crm"); };
  }
  if (tab === "suscripcion" && $("#sEnviar")) $("#sEnviar").onclick = () => enviarASuscripcion(f);
}
async function guardarLead(extra, aviso) {
  const f = S.ficha;
  try {
    const l = await api("/leads", { id: f.id, placeId: f.id, nombre: f.nombre, sector: f.sector, tipo: f.tipo, direccion: f.direccion, telefono: f.telefono, lat: f.lat, lon: f.lon, potencialMes: Math.round((f.seg?.totalAnual || 0) / 12), score: f.score.total, ...extra });
    S.leads = [...S.leads.filter((x) => x.id !== l.id), l];
    toast(aviso || "Añadido a tus oportunidades y a la ruta");
  } catch (e) { toast("No se pudo guardar: " + e.message); }
}
function borradorLocal(tipo, f) {
  const yo = comercialNombre(), s = SECT[f.sector] || SECT.otros, g = f.gancho ? f.gancho + " " : "";
  if (tipo === "whatsapp") return `Hola, soy ${yo}, de Allianz. ${g}Trabajo con negocios de la zona y me gustaría revisar con vosotros el seguro del local: muchas veces se paga de más o faltan coberturas de ${s.gancho.split(",")[0]}. ¿Os viene bien que pase diez minutos esta semana?`;
  if (tipo === "llamada") return `Apertura: «Buenos días, soy ${yo}, de Allianz. ${g}Llevo los seguros de varios negocios de esta zona y quería hablar con quien lleva el seguro de ${f.nombre}».\n\nPreguntas:\n1. ¿Cuándo os vence la póliza del local?\n2. ¿Sabéis si os cubre ${s.gancho.split(",")[0]}?\n\nCierre: «Si os parece, paso el martes o el jueves, miro la póliza que tenéis y os digo sin compromiso si estáis bien cubiertos. ¿Qué día os viene mejor?».`;
  return `Asunto: El seguro de ${f.nombre}\n\nHola:\n\nSoy ${yo}, mediador de Allianz en la zona. ${g}Me pongo en contacto porque trabajo con negocios como el vuestro y suelo encontrar pólizas que no cubren bien ${s.gancho}.\n\nMe gustaría revisar la que tenéis ahora, sin compromiso: en una visita de quince minutos os digo qué coberturas os sobran y cuáles os faltan, y os dejo una propuesta por escrito.\n\n¿Os viene bien esta semana?\n\nUn saludo,\n${yo}`;
}
async function borradorComercial(tipo, f) {
  const datos = `Negocio: ${f.nombre} (${f.tipo}). Dirección: ${f.direccion}. Empleados estimados: ${f.seg.empleados}. Seguros que encajan: ${f.seg.lineas.map((l) => l.producto).join(", ")}. Lo que más le puede preocupar: ${(SECT[f.sector] || SECT.otros).gancho}. ${f.competencia ? "Ya tiene póliza con otra compañía: ofrece revisar coberturas sin compromiso." : "No se le conoce seguro."} ${f.gancho ? "Gancho de una noticia reciente: " + f.gancho : ""} El remitente es mediador de Allianz Seguros.`;
  try { const r = await apiSeg("/borrador", { tipo, datos, autor: comercialNombre() }, () => null); return r?.texto || borradorLocal(tipo, f); } catch { return borradorLocal(tipo, f); }
}

/* ── Enviar la propuesta a la bandeja de suscripción ──────────────── */
function enviarASuscripcion(f) {
  const capital = Math.max(10000, +$("#sCap").value || 0), prot = $$("#ficha [name=prot]:checked").map((x) => x.value), s = SECT[f.sector] || SECT.otros, c = f.catastro;
  const partes = String(f.direccion || "").split(",").map((x) => x.trim()).filter(Boolean);
  const conCP = partes.find((x) => /\b\d{5}\b/.test(x)) || partes[partes.length - 2] || "", loc = conCP.replace(/\b\d{5}\b/, "").trim() || persona("comercial").cargo;
  const prov = (partes.find((x) => x !== conCP && x !== "España" && partes.indexOf(x) > partes.indexOf(conCP)) || loc);
  // Colindantes reales: los negocios del radar a menos de 30 m
  const carga = { horeca: "media", industria: "alta", comercio: "media" };
  const col = S.negocios.filter((n) => n.id !== f.id && dist(f.lat, f.lon, n.lat, n.lon) <= 30).slice(0, 4).map((n) => [n.nombre, n.tipo || SECT[n.sector].label, dist(f.lat, f.lon, n.lat, n.lon), carga[n.sector] || "baja"]);
  if (c?.viviendas) col.push(["Viviendas en el edificio", "Residencial", 0, "baja"]);
  const prop = f.seg.continente / (f.seg.continente + f.seg.contenido);
  const enviadas = store.get("enviadas", []), id = 25001 + enviadas.length * 7 + (hashN(f.id) % 5);
  enviadas.unshift({ id, placeId: f.id, enviada: hoyISO(), emp: f.nombre, act: s.act, dir: partes[0] || f.direccion || "Dirección no informada", loc, prov, ll: [f.lat, f.lon], tipo: "Alta nueva", med: "Radar comercial", cap: [Math.round(capital * prop / 1000), Math.round(capital * (1 - prop) / 1000), Math.round(capital * 0.12 / 1000)], anio: +c?.año || 1990, sup: f.seg.m2, prot: prot.join(","), sin: [0, 0], inf: { emp: f.seg.empleados, fact: +(f.seg.empleados * 0.07).toFixed(1), var: 0, mor: "B", jud: 0 }, col, cum: +(0.4 + (hashN(f.id) % 30) / 10).toFixed(1), bom: [+(0.8 + (hashN(f.id) % 25) / 10).toFixed(1), 4 + (hashN(f.id) % 5)], inu: "bajo", fecha: 0, sol: 1, origen: "comercial", comercial: comercialNombre(), real: true, nota: $("#sNota").value.trim() });
  store.set("enviadas", enviadas); invalidarPropuestas();
  guardarLead({ estado: "presupuesto", nota: [leadDe(f)?.nota, `Enviada a suscripción el ${fechaCorta(hoyISO())} (propuesta n.º ${id}).`].filter(Boolean).join(" ") }, "Propuesta enviada a suscripción").then(() => pintarFicha("suscripcion"));
}

/* ── Noticias ─────────────────────────────────────────────────────── */
const NZ_TXT = {
  apertura: ["Negocio nuevo: necesitará multirriesgo y responsabilidad civil antes de abrir.", "Localizar al promotor y ofrecerle el seguro antes de la apertura."],
  ampliacion: ["Si amplía local o actividad, los capitales de su póliza se quedan cortos.", "Proponer una revisión de capitales y de la pérdida de beneficios."],
  traslado: ["Un traslado obliga a rehacer la póliza: buen momento para entrar.", "Llamar antes de la mudanza y cotizar el local nuevo."],
  empleo: ["Más plantilla: toca revisar accidentes de convenio y responsabilidad civil patronal.", "Ofrecer el seguro de convenio junto al multirriesgo."],
  obras: ["Obras en la zona: riesgo de daños y locales que reforman o cambian de manos.", "Recorrer la calle y proponer revisar las pólizas de los comercios afectados."],
  siniestro: ["Un siniestro cercano hace que los vecinos miren su póliza.", "Visitar los negocios de alrededor y ofrecer una revisión de coberturas."],
  evento: ["Un evento con público necesita responsabilidad civil específica.", "Contactar con el organizador."],
  empresa: ["Movimiento en una empresa de la zona: puede revisar sus seguros.", "Pedir una reunión con quien lleve los seguros."],
  otro: ["Puede abrir una conversación con negocios de la zona.", "Valorar si merece una llamada."],
};
function aSeguros(n) { const t = NZ_TXT[n.tipo] || NZ_TXT.otro; return { ...n, oportunidad: t[0], accion: t[1] }; }
function relColor(r) { return r >= 75 ? COL.verde : r >= 50 ? COL.amarillo : "#8a97a6"; }
function tarjetaNoticia(n) {
  return `<article class="nz ${n.demo ? "demo" : ""}">
    <div class="nzTop"><span class="rel" style="background:${relColor(n.relevancia)}" title="Relevancia comercial">${n.relevancia}</span><span class="badge">${esc(n.tipo)}</span>${n.demo ? '<span class="badge demo">ejemplo de prueba</span>' : ""}<small class="muted">${esc([n.medio, fechaCorta(n.fecha)].filter(Boolean).join(", "))}</small></div>
    <h3>${n.url ? `<a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.titulo)}</a>` : esc(n.titulo)}</h3>
    ${n.oportunidad ? `<p class="o"><b>Oportunidad.</b> ${esc(n.oportunidad)}</p>` : ""}${n.accion ? `<p class="a"><b>Qué hacer.</b> ${esc(n.accion)}</p>` : ""}</article>`;
}
function noticiasDemoSeg(l) {
  const b = l.barrio || l.distrito || "el barrio", c = l.ciudad || "la ciudad";
  return [
    [`Una consultora tecnológica abrirá en ${b} una oficina para 120 empleados`, 3, "apertura", 94, "Oficina nueva con equipos y datos: multirriesgo, ciberriesgo y accidentes de convenio desde el primer día.", "Llamar esta semana a servicios generales, antes de que el seguro lo decida la central."],
    [`Abre en ${b} un centro de coworking con 200 puestos`, 9, "apertura", 88, "Un solo edificio con decenas de empresas pequeñas, casi todas sin mediador.", "Proponer al gestor un acuerdo para ofrecer el seguro a los inquilinos."],
    [`Un incendio en una cocina obliga a desalojar un edificio de ${b}`, 5, "siniestro", 81, "Los restaurantes y los vecinos de la zona van a preguntarse si están cubiertos.", "Visitar los locales de hostelería cercanos y revisar la cobertura de la extracción de humos."],
    [`Una cadena de clínicas dentales contratará 40 profesionales en ${c}`, 14, "empleo", 72, "Plantilla nueva y equipos caros: accidentes de convenio y avería de maquinaria.", "Pedir una reunión con administración y ofrecer una póliza para toda la cadena."],
    [`El Ayuntamiento de ${c} aprueba la reforma de las calles comerciales de ${b}`, 18, "obras", 60, "Meses de obra delante de los comercios: daños, menos ventas y locales que cambian de manos.", "Recorrer la calle y explicar la cobertura de pérdida de beneficios."],
  ].map(([titulo, d, tipo, relevancia, oportunidad, accion]) => ({ titulo, medio: "Ejemplo", fecha: fechaRel(-d), tipo, relevancia, oportunidad, accion, url: null, demo: true }));
}
function pintarNoticiasZona() {
  const r = S.nz; if (!r) return;
  const tipo = $("#nzTipo").value, demo = $("#nzDemo").checked, l = r.lugar || {};
  $("#nzLugar").textContent = [[l.barrio, l.distrito, l.ciudad].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", "), `${r.revisadas} titulares revisados`].filter(Boolean).join(" · ");
  const lista = [...r.noticias, ...(demo ? r.demo : [])].filter((n) => !tipo || n.tipo === tipo).sort((a, b) => b.relevancia - a.relevancia);
  $("#nzList").innerHTML = lista.map(tarjetaNoticia).join("") || `<p class="muted">No hay noticias con oportunidad comercial en esta zona estos días. ${demo ? "" : "Activa los ejemplos de prueba para ver cómo se presentan."}</p>`;
}
async function cargarNoticiasZona() {
  const c = S.me || (map ? [map.getCenter().lat, map.getCenter().lng] : persona("comercial").base);
  $("#nzList").innerHTML = `<div class="card"><div class="skel"></div><div class="skel" style="width:60%"></div><p class="muted">Leyendo medios locales y ordenando los titulares…</p></div>`;
  const qs = `?lat=${c[0].toFixed(5)}&lon=${c[1].toFixed(5)}`;
  try {
    let r = await apiSeg("/noticiasZona" + qs, undefined, async () => { const x = await api("/noticiasZona" + qs); return { ...x, noticias: x.noticias.map(aSeguros) }; });
    S.nz = { ...r, demo: noticiasDemoSeg(r.lugar || {}) }; pintarNoticiasZona();
  } catch (e) { $("#nzList").innerHTML = `<div class="box">No se pudieron cargar las noticias: ${esc(e.message)}. <button class="btn sm" onclick="cargarNoticiasZona()">Reintentar</button></div>`; }
}
alEntrar["c-noticias"] = () => { if (!S.nz) cargarNoticiasZona(); };
$("#nzAct").onclick = () => { if (navigator.geolocation) navigator.geolocation.getCurrentPosition((p) => { S.me = [p.coords.latitude, p.coords.longitude]; cargarNoticiasZona(); }, cargarNoticiasZona, { timeout: 6000, maximumAge: 300000 }); else cargarNoticiasZona(); };
$("#nzDemo").onchange = pintarNoticiasZona;
$("#nzTipo").onchange = pintarNoticiasZona;
async function cargarNoticias() {
  const f = S.ficha, body = { id: f.id, nombre: f.nombre, direccion: f.direccion, web: f.web };
  try {
    const n = f.noticias || (f.noticias = await apiSeg("/noticias", body, async () => { const x = await api("/noticias", body); return { ...x, noticias: (x.noticias || []).map(aSeguros) }; }));
    if (n.gancho) f.gancho = n.gancho;
    const box = $("#newsBox"); if (!box) return;
    box.innerHTML = `<div class="box ai"><b>En resumen</b><p>${esc(n.resumen)}</p>${n.gancho ? `<b>Para abrir la llamada</b><p>«${esc(n.gancho)}»</p>` : ""}</div>
      <div class="nzlist una">${(n.noticias || []).map(tarjetaNoticia).join("")}</div>
      <p class="note">Titulares publicados en Google News y en la web. La IA no escribe titulares: solo valora los publicados.</p>`;
  } catch (e) { const box = $("#newsBox"); if (box) box.innerHTML = `<div class="box">No se pudieron buscar noticias: ${esc(e.message)}</div>`; }
}

/* ── Zonas ────────────────────────────────────────────────────────── */
let mapZ, mapR, barriosSel = [], capaZ, capaSel, modoZona = null, consultando = false;
alEntrar["c-zonas"] = async () => {
  if (!mapZ) initZonas();
  setTimeout(() => mapZ.invalidateSize(), 60);
  await cargarComercial(); pintarZonas();
};
alSalir["c-zonas"] = () => { if (modoZona) setModo(null); };
function pedirNombre(defecto) {
  return new Promise((res) => {
    const s = abrirHoja(`<h2>Nombre de la zona</h2><label class="campo"><span>Así aparecerá en el radar</span><input id="zNombre" maxlength="60" value="${esc(defecto)}" autofocus></label><div class="row2 hojaPie"><span class="grow"></span><button class="btn" id="zNo">Cancelar</button><button class="btn pri" id="zSi">Guardar la zona</button></div>`, "estrecha");
    let hecho = false; const fin = (v) => { if (hecho) return; hecho = true; cerrarHoja(); res(v); };
    $("#zSi").onclick = () => fin($("#zNombre").value.trim() || defecto); $("#zNo").onclick = () => fin(null); $(".hojaX", s).onclick = () => fin(null);
    $("#zNombre").onkeydown = (e) => { if (e.key === "Enter") fin($("#zNombre").value.trim() || defecto); }; $("#zNombre").select();
    const bg = $("#sheetBg"), prev = bg.onclick; bg.onclick = () => { bg.onclick = prev; fin(null); };
  });
}
function initZonas() {
  mapZ = baseMap("mapZ", 14, S.me || persona("comercial").base);
  capaZ = L.layerGroup().addTo(mapZ); capaSel = L.layerGroup().addTo(mapZ);
  mapZ.pm.setLang("es");
  mapZ.on("pm:create", async (e) => {
    if (modoZona !== "dibujo") { e.layer.remove(); return; }
    const ring = e.layer.getLatLngs()[0].map((p) => [+p.lng.toFixed(6), +p.lat.toFixed(6)]);
    e.layer.remove(); setModo(null);
    const nombre = await pedirNombre(`Zona ${S.zonas.length + 1}`); if (!nombre) return;
    await guardarZona({ nombre, tipo: "dibujo", anillo: ring });
  });
  mapZ.on("click", async (e) => {
    if (modoZona !== "barrios" || consultando) return;
    consultando = true; $("#mapZ").classList.add("cargando");
    try {
      const sel = await areaEn(e.latlng.lat, e.latlng.lng, mapZ.getZoom());
      if (modoZona !== "barrios") return;
      if (!sel) return toast("No se pudo delimitar esta zona; prueba a dibujarla.");
      const i = barriosSel.findIndex((b) => b.id === sel.id);
      if (i >= 0) barriosSel.splice(i, 1); else barriosSel.push(sel);
      capaSel.clearLayers();
      barriosSel.forEach((b) => L.polygon(b.ring.map(([lo, la]) => [la, lo]), { color: "#f86200", weight: 2, fillOpacity: 0.22, dashArray: b.aprox ? "6 4" : null }).bindTooltip(b.nombre, { permanent: true, direction: "center" }).addTo(capaSel));
      contarSel();
    } catch { toast("No se pudo consultar la zona"); } finally { consultando = false; $("#mapZ").classList.remove("cargando"); }
  });
  mapZ.on("zoomend", () => { if (modoZona === "barrios") { setModo("barrios"); contarSel(); } });
  mapZ.on("pm:drawend", () => { if (modoZona === "dibujo") setModo(null); });
  document.addEventListener("keydown", (k) => { if (k.key === "Escape" && modoZona) setModo(null); });
}
const nivelDeZoom = (z) => (z >= 15 ? "barrio" : z >= 13 ? "distrito" : "municipio");
async function nominatim(lat, lon, zoom) {
  return fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=jsonv2&zoom=${zoom}&polygon_geojson=1&polygon_threshold=0.0002&accept-language=es`).then((r) => r.json());
}
function anillo(g) { return g.type === "Polygon" ? g.coordinates[0] : g.coordinates.sort((a, b) => b[0].length - a[0].length)[0][0]; }
const SUB = ["neighbourhood", "quarter", "suburb", "city_district", "borough", "district"];
async function areaEn(lat, lon, z) {
  const nivel = nivelDeZoom(z);
  if (nivel !== "municipio") {
    const r = await nominatim(lat, lon, nivel === "barrio" ? 14 : 12);
    if (r.geojson && /Polygon/.test(r.geojson.type) && SUB.includes(r.addresstype)) return { id: r.place_id, nombre: r.name, ring: anillo(r.geojson) };
    if (nivel === "barrio") {
      const a = (await nominatim(lat, lon, 17)).address || {};
      const nombre = a.neighbourhood || a.quarter || a.suburb || a.locality || a.road || "Barrio";
      const R = 400, ring = [];
      for (let k = 0; k <= 6; k++) { const t = (Math.PI / 3) * k + Math.PI / 6; ring.push([lon + (R * Math.cos(t)) / (111320 * Math.cos(lat * Math.PI / 180)), lat + (R * Math.sin(t)) / 111320]); }
      return { id: `aprox-${lat.toFixed(4)},${lon.toFixed(4)}`, nombre: `${nombre} (aprox.)`, ring, aprox: true };
    }
  }
  const m = await nominatim(lat, lon, 10);
  if (m.geojson && /Polygon/.test(m.geojson.type)) return { id: m.place_id, nombre: m.name, ring: anillo(m.geojson) };
  return null;
}
async function guardarZona(z) {
  const colores = ["#003781", "#007d8c", "#f86200", "#3da556", "#96368b"];
  try {
    const r = await api("/zonas", { ...z, color: colores[S.zonas.length % colores.length] });
    await cargarComercial(true); pintarZonas(); toast(`Zona «${r.nombre}» guardada`);
  } catch (e) { toast("No se pudo guardar la zona: " + e.message); }
}
function pintarZonas() {
  if (!mapZ) return;
  capaZ.clearLayers();
  S.zonas.forEach((z) => L.polygon(z.anillo.map(([lo, la]) => [la, lo]), { color: z.color, weight: 2, fillOpacity: 0.15 }).bindTooltip(z.nombre).addTo(capaZ));
  $("#zonasList").innerHTML = S.zonas.map((z) => `<li><i style="background:${z.color}"></i><span><b>${esc(z.nombre)}</b><small class="muted">${z.tipo === "barrio" ? "Por barrios" : "Dibujada"}</small></span><button class="btn sm ic" data-ver="${z.id}" aria-label="Ver ${esc(z.nombre)} en el mapa">${ico("ojo")}</button><button class="btn sm ic pri" data-buscar="${z.id}" aria-label="Buscar negocios en ${esc(z.nombre)}">${ico("radar")}</button><button class="btn sm ic" data-del="${z.id}" aria-label="Borrar ${esc(z.nombre)}">${ico("papelera")}</button></li>`).join("") || `<li class="muted">Aún no tienes zonas. Dibuja la primera o elige barrios.</li>`;
}
$("#zonasList").onclick = async (e) => {
  const b = e.target.closest("button"); if (!b) return;
  const id = b.dataset.ver || b.dataset.buscar || b.dataset.del, z = S.zonas.find((x) => x.id === id); if (!z) return;
  if (b.dataset.ver) mapZ.fitBounds(L.polygon(z.anillo.map(([lo, la]) => [la, lo])).getBounds());
  if (b.dataset.buscar) { ir("comercial", "radar"); setTimeout(() => { $("#zonaSel").value = id; $("#zonaSel").onchange({ target: $("#zonaSel") }); }, 250); }
  if (b.dataset.del && confirm(`¿Borrar la zona «${z.nombre}»?`)) { await api(`/zonas?id=${id}`, null, "DELETE").catch(() => {}); await cargarComercial(true); pintarZonas(); toast("Zona borrada"); }
};
function setModo(m) {
  modoZona = m;
  if (m !== "dibujo") try { mapZ.pm.disableDraw(); } catch {}
  if (m !== "barrios") { barriosSel = []; capaSel?.clearLayers(); }
  $("#btnDibujar").disabled = !!m; $("#btnBarrios").disabled = !!m;
  $("#btnDibujar").classList.toggle("activo", m === "dibujo"); $("#btnBarrios").classList.toggle("activo", m === "barrios");
  $("#zonasList").classList.toggle("bloq", !!m);
  const c = $("#mapZ"); c.classList.toggle("modo-dibujo", m === "dibujo"); c.classList.toggle("modo-barrios", m === "barrios");
  const h = $("#barrioHint");
  if (!m) return h.classList.add("hidden");
  h.classList.remove("hidden");
  $("#modoTxt").innerHTML = m === "dibujo"
    ? "<b>Dibujando la zona.</b> Toca el mapa para marcar los vértices y pulsa «Terminar» (o toca el primer punto) para cerrarla."
    : `<b>Eligiendo ${({ barrio: "barrios", distrito: "distritos", municipio: "municipios enteros" })[nivelDeZoom(mapZ.getZoom())]}.</b> Toca el mapa para añadir o quitar. Acerca el zoom para barrios y aléjalo para municipios. <span id="selN"></span>`;
  $("#btnGuardarBarrios").textContent = m === "dibujo" ? "Terminar" : "Guardar selección";
}
function contarSel() { const e = $("#selN"); if (e) e.textContent = barriosSel.length ? `(${barriosSel.length} elegidos)` : ""; }
$("#btnDibujar").onclick = () => { if (modoZona) return; setModo("dibujo"); mapZ.pm.enableDraw("Polygon", { snappable: true, finishOn: "dblclick" }); };
$("#btnBarrios").onclick = () => { if (!modoZona) setModo("barrios"); };
$("#btnCancelarBarrios").onclick = () => setModo(null);
$("#btnGuardarBarrios").onclick = async () => {
  if (modoZona === "dibujo") {
    const d = mapZ.pm.Draw.Polygon;
    if (!d._layer || d._layer.getLatLngs().length < 3) return toast("Marca al menos 3 puntos");
    return d._finishShape();
  }
  if (!barriosSel.length) return toast("Toca algún barrio primero");
  const hull = convexHull(barriosSel.flatMap((b) => b.ring));
  const nombre = await pedirNombre(barriosSel.map((b) => b.nombre).join(" + ").slice(0, 60)); if (!nombre) return;
  await guardarZona({ nombre, tipo: "barrio", anillo: hull.map(([a, b]) => [+a.toFixed(6), +b.toFixed(6)]) });
  setModo(null);
};
function convexHull(p) {
  p = [...p].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const x of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], x) <= 0) lo.pop(); lo.push(x); }
  for (const x of p.reverse()) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], x) <= 0) up.pop(); up.push(x); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

/* ── Oportunidades: tablero con arrastrar y soltar ────────────────── */
let crmCol = "visitar", sortables = [];
const primaLead = (l) => (l.potencialMes || 0) * 12;
function fechaTxt(f) {
  if (!f) return "";
  const d = -diasDesde(f);
  const t = d === 0 ? "Hoy" : d === 1 ? "Mañana" : d === -1 ? "Ayer" : d < 0 ? `Hace ${-d} días` : `En ${d} días`;
  return `<span class="fecha ${d < 0 ? "tarde" : d === 0 ? "hoy" : ""}">${ico("reloj")}${t}</span>`;
}
function tarjetaLead(l) {
  return `<div class="lead" data-id="${esc(l.id)}" tabindex="0" role="button" aria-label="${esc(l.nombre)}">
    <div class="lt"><b>${esc(l.nombre)}</b>${l.score ? `<span class="sb">${l.score}</span>` : ""}</div>
    <div class="ls">${esc(SECT[l.sector]?.label || l.tipo || "")}</div>
    <div class="lm">${l.potencialMes ? `<span class="eur">${eur(primaLead(l))}/año</span>` : ""}${fechaTxt(l.proximaAccion)}</div>
    ${l.nota ? `<div class="ln">${esc(l.nota.slice(0, 90))}</div>` : ""}
  </div>`;
}
alEntrar["c-crm"] = async () => { $("#kanban").innerHTML = `<div class="skel"></div>`; await cargarComercial(); pintarCRM(); };
function pintarCRM() {
  document.body.classList.remove("arrastrando");
  const total = S.leads.filter((l) => !["perdido", "ganado"].includes(l.estado)).reduce((a, l) => a + primaLead(l), 0);
  $("#crmResumen").textContent = `${S.leads.length} oportunidades, ${eur(total)} de prima anual en juego`;
  $("#crmTabs").innerHTML = ESTADOS.map(([k, v]) => `<button class="ct ${k === crmCol ? "on" : ""}" data-col="${k}"><span>${v}</span><b>${S.leads.filter((l) => l.estado === k).length}</b><div class="drop" data-estado="${k}"></div></button>`).join("");
  $("#kanban").innerHTML = ESTADOS.map(([k, v]) => {
    const ls = S.leads.filter((l) => l.estado === k).sort((a, b) => (a.proximaAccion || "9").localeCompare(b.proximaAccion || "9"));
    const suma = ls.reduce((a, l) => a + primaLead(l), 0);
    return `<div class="col k-${k}" id="col-${k}" data-col="${k}"><h3><span>${v}</span><span class="muted">${ls.length}${suma ? " · " + eurC(suma) : ""}</span></h3>
      <div class="cards" data-estado="${k}">${ls.map(tarjetaLead).join("")}</div>
      ${ls.length ? "" : `<div class="vacioK">Arrastra aquí una oportunidad</div>`}</div>`;
  }).join("");
  sortables.forEach((s) => s.destroy()); sortables = [];
  const opts = {
    group: "crm", animation: 180, delay: 160, delayOnTouchOnly: true, ghostClass: "ghost", chosenClass: "chosen", dragClass: "dragging",
    forceFallback: true, fallbackOnBody: true, scroll: true, scrollSensitivity: 80, bubbleScroll: true,
    onStart: () => document.body.classList.add("arrastrando"), onEnd: () => document.body.classList.remove("arrastrando"),
    onAdd: (ev) => moverLead(ev.item.dataset.id, ev.to.dataset.estado),
  };
  $$("#kanban .cards").forEach((el) => sortables.push(new Sortable(el, opts)));
  $$("#crmTabs .drop").forEach((el) => sortables.push(new Sortable(el, { group: { name: "crm", pull: false, put: true }, onAdd: (ev) => { ev.item.remove(); moverLead(ev.item.dataset.id, el.dataset.estado); } })));
  if (esMovil()) irCol(crmCol, false);
}
async function moverLead(id, estado) {
  const l = S.leads.find((x) => x.id === id); if (!l || !estado || l.estado === estado) return pintarCRM();
  const antes = l.estado; l.estado = estado;
  if (navigator.vibrate) navigator.vibrate(15);
  toast(`${l.nombre}: ${ESTADOS.find((e) => e[0] === estado)[1].toLowerCase()}`);
  pintarCRM();
  try { await api("/leads", l); } catch (er) { l.estado = antes; pintarCRM(); toast("No se pudo guardar: " + er.message); }
}
function irCol(k, suave = true) {
  crmCol = k;
  $$("#crmTabs .ct").forEach((b) => b.classList.toggle("on", b.dataset.col === k));
  const c = $(`#col-${k}`); if (c) $("#kanban").scrollTo({ left: c.offsetLeft - 12, behavior: suave ? "smooth" : "auto" });
  $(`#crmTabs [data-col="${k}"]`)?.scrollIntoView({ inline: "center", block: "nearest", behavior: suave ? "smooth" : "auto" });
}
$("#crmTabs").onclick = (e) => { const b = e.target.closest(".ct"); if (b) irCol(b.dataset.col); };
let scrollT;
$("#kanban").addEventListener("scroll", () => {
  if (!esMovil()) return;
  clearTimeout(scrollT);
  scrollT = setTimeout(() => {
    const x = $("#kanban").scrollLeft + 40;
    const col = $$("#kanban .col").reduce((a, c) => (c.offsetLeft <= x ? c : a), null);
    if (col && col.dataset.col !== crmCol) { crmCol = col.dataset.col; $$("#crmTabs .ct").forEach((b) => b.classList.toggle("on", b.dataset.col === crmCol)); $(`#crmTabs [data-col="${crmCol}"]`)?.scrollIntoView({ inline: "center", block: "nearest" }); }
  }, 80);
});
$("#kanban").onclick = (e) => { const c = e.target.closest(".lead"); if (c) abrirLead(c.dataset.id); };
$("#kanban").onkeydown = (e) => { if (e.key === "Enter" && e.target.classList.contains("lead")) abrirLead(e.target.dataset.id); };
function abrirLead(id) {
  const l = S.leads.find((x) => x.id === id); if (!l) return;
  const i = ESTADOS.findIndex((e) => e[0] === l.estado); let nuevo = l.estado;
  const s = abrirHoja(`<h2>${esc(l.nombre)}</h2><p class="muted">${esc([SECT[l.sector]?.label, l.direccion].filter(Boolean).join(" · "))}</p>
    <div class="estados" role="radiogroup" aria-label="Estado">${ESTADOS.map(([k, v], j) => `<button role="radio" aria-checked="${k === l.estado}" data-e="${k}" class="${k === l.estado ? "on" : ""} ${j < i ? "past" : ""}">${v}</button>`).join("")}</div>
    <div class="kv"><span>Prima potencial</span><b>${l.potencialMes ? eur(primaLead(l)) + " al año" : "—"}</b></div>
    <label class="campo"><span>Próxima acción</span><input type="date" id="lsFecha" value="${esc(l.proximaAccion || "")}"></label>
    <label class="campo"><span>Notas</span><textarea id="lsNota" placeholder="Notas de la visita">${esc(l.nota || "")}</textarea></label>
    <div class="row2 hojaPie">${l.telefono ? `<a class="btn" href="tel:${esc(l.telefono)}">${ico("tel")}<span>Llamar</span></a>` : ""}${l.lat ? `<a class="btn" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${l.lat},${l.lon}">${ico("mapa")}<span>Ir</span></a>` : ""}${l.placeId ? `<button class="btn" id="lsFicha">Ficha</button>` : ""}<span class="grow"></span><button class="btn pri" id="lsGuardar">Guardar</button></div>`, "estrecha");
  $(".estados", s).onclick = (e) => { const b = e.target.closest("[data-e]"); if (!b) return; nuevo = b.dataset.e; $$(".estados button", s).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-checked", x === b); }); };
  $("#lsGuardar").onclick = async () => {
    l.proximaAccion = $("#lsFecha").value || null; l.nota = $("#lsNota").value; cerrarHoja();
    if (nuevo !== l.estado) await moverLead(l.id, nuevo); else { await api("/leads", l).catch((er) => toast(er.message)); pintarCRM(); toast("Guardado"); }
  };
  if ($("#lsFicha")) $("#lsFicha").onclick = () => { cerrarHoja(); ir("comercial", "radar"); setTimeout(() => abrirFicha({ id: l.placeId, lat: l.lat, lon: l.lon, nombre: l.nombre, tipo: l.tipo, sector: l.sector, score: { nivel: "verde", total: l.score || 0, partes: [] } }), 300); };
}

/* ── Ruta ─────────────────────────────────────────────────────────── */
let capaR;
alEntrar["c-ruta"] = async () => { if (!mapR) mapR = baseMap("mapR", 14, S.me || persona("comercial").base); setTimeout(() => mapR.invalidateSize(), 60); await cargarComercial(); if (!capaR) calcularRuta(true); };
function calcularRuta(silencio) {
  const origen = S.me || persona("comercial").base;
  let pend = S.leads.filter((l) => ["visitar", "interesado"].includes(l.estado) && l.lat);
  if (!pend.length) { $("#rutaList").innerHTML = `<li class="muted sinNum">No hay visitas pendientes. Añade negocios con «A mi ruta» desde el radar.</li>`; if (!silencio) toast("Añade negocios con «A mi ruta» desde el radar"); return; }
  const orden = []; let cur = origen;
  while (pend.length && orden.length < 10) {
    pend.sort((a, b) => dist(cur[0], cur[1], a.lat, a.lon) - dist(cur[0], cur[1], b.lat, b.lon));
    const n = pend.shift(); n._d = dist(cur[0], cur[1], n.lat, n.lon); orden.push(n); cur = [n.lat, n.lon];
  }
  capaR?.remove(); capaR = L.layerGroup().addTo(mapR);
  const pts = [origen, ...orden.map((o) => [o.lat, o.lon])];
  L.polyline(pts, { color: "#003781", weight: 4, dashArray: "8 6" }).addTo(capaR);
  L.marker(origen, { icon: L.divIcon({ html: '<div class="me"></div>', className: "", iconSize: [22, 22] }) }).addTo(capaR);
  orden.forEach((o, i) => L.marker([o.lat, o.lon], { icon: L.divIcon({ html: `<div class="rnum">${i + 1}</div>`, className: "", iconSize: [28, 28] }) }).bindTooltip(esc(o.nombre)).addTo(capaR));
  mapR.fitBounds(L.latLngBounds(pts), { padding: [40, 40] });
  const km = orden.reduce((a, o) => a + o._d, 0) / 1000;
  $("#rutaList").innerHTML = orden.map((o) => `<li><b>${esc(o.nombre)}</b><small class="muted">${o._d >= 1000 ? (o._d / 1000).toFixed(1).replace(".", ",") + " km" : o._d + " m"}</small></li>`).join("") + `<li class="muted sinNum">Unos ${km.toFixed(1).replace(".", ",")} km en total${km < 6 ? ` (${Math.round(km * 12)} minutos a pie)` : ""}, sin contar las visitas.</li>`;
  const wp = orden.slice(0, -1).map((o) => `${o.lat},${o.lon}`).join("|"), last = orden[orden.length - 1];
  const g = $("#btnGmaps"); g.hidden = false;
  g.href = `https://www.google.com/maps/dir/?api=1&origin=${origen[0]},${origen[1]}&destination=${last.lat},${last.lon}&travelmode=${km < 6 ? "walking" : "driving"}${wp ? "&waypoints=" + encodeURIComponent(wp) : ""}`;
}
$("#btnRuta").onclick = () => { if (navigator.geolocation) navigator.geolocation.getCurrentPosition((p) => { S.me = [p.coords.latitude, p.coords.longitude]; calcularRuta(); }, () => calcularRuta(), { timeout: 5000, maximumAge: 300000 }); else calcularRuta(); };

/* ── Panel ────────────────────────────────────────────────────────── */
alEntrar["c-panel"] = async () => {
  await cargarComercial();
  const verdes = S.negocios.filter((n) => n.score.nivel === "verde");
  const abiertas = S.leads.filter((l) => !["ganado", "perdido"].includes(l.estado)), ganadas = S.leads.filter((l) => l.estado === "ganado");
  const env = store.get("enviadas", []).filter((e) => e.comercial === comercialNombre());
  $("#panelSub").textContent = `${comercialNombre()} · ${persona("comercial").cargo}`;
  $("#kpis").innerHTML = [...(S.negocios.length ? [[S.negocios.length, "negocios en el radar"], [verdes.length, "muy interesantes"]] : []), [abiertas.length, "oportunidades abiertas"], [eur(abiertas.reduce((a, l) => a + primaLead(l), 0)), "de prima anual en juego"], [ganadas.length, "ganadas"], [eur(ganadas.reduce((a, l) => a + primaLead(l), 0)), "de prima ganada"]].map(([v, t]) => `<div class="kpi"><b>${v}</b><small>${t}</small></div>`).join("");
  $("#embudo").innerHTML = barras(ESTADOS.map(([k, v]) => [v, S.leads.filter((l) => l.estado === k).length]), "var(--azul)");
  $("#radarSect").innerHTML = S.negocios.length ? barras(Object.keys(SECT).map((k) => [SECT[k].label, S.negocios.filter((n) => n.sector === k).length]).filter((f) => f[1]).sort((a, b) => b[1] - a[1]), "var(--azul-2)") : `<p class="muted">Haz una búsqueda en el radar para ver qué sectores tienes alrededor.</p>`;
  $("#proximas").innerHTML = S.leads.filter((l) => l.proximaAccion && !["ganado", "perdido"].includes(l.estado)).sort((a, b) => a.proximaAccion.localeCompare(b.proximaAccion)).slice(0, 8)
    .map((l) => `<li>${fechaTxt(l.proximaAccion)}<span><b>${esc(l.nombre)}</b><small class="muted">${ESTADOS.find((e) => e[0] === l.estado)?.[1]}</small></span></li>`).join("") || `<li class="muted">Nada pendiente.</li>`;
  $("#enviadas").innerHTML = env.length ? `<ul class="envL">${env.map((e) => { const d = decisionDe(e.id); return `<li><span><b>${esc(e.emp)}</b><small class="muted">N.º ${e.id} · ${haceTxt(e.enviada)}</small></span>${d ? chipVer(d.decision) : `<span class="badge">Sin decidir</span>`}</li>`; }).join("")}</ul>` : `<p class="muted">Todavía no has enviado ninguna propuesta. Abre un negocio en el radar y entra en la pestaña «Suscripción».</p>`;
};
