"use strict";
/* Perfil de suscripción: inicio, bandeja de propuestas con su lectura, alertas y cartera. */

const chipVer = (v, extra = "") => `<span class="ver v-${VER[v].c} ${extra}">${VER[v].t}</span>`;
const punto = (c) => `<i class="pt" style="background:${SEM[c] || c}"></i>`;

// Cuadro de mando: una casilla por cada cosa que mira un suscriptor
function casillas(p) {
  const colAlta = p.colindantes.filter((c) => c.peligro === "alta").length, colMed = p.colindantes.filter((c) => c.peligro === "media").length;
  return [
    { k: "Actividad", v: p.semBase, t: { verde: "En apetito", ambar: "Condicionada", rojo: "Fuera" }[p.semBase] },
    { k: "Protecciones", v: p.prot.size >= 6 ? "verde" : p.prot.size >= 4 ? "ambar" : "rojo", t: `${p.prot.size} de 8` },
    { k: "Capital", v: p.capital > 10e6 ? "rojo" : p.capital > 5e6 ? "ambar" : "verde", t: eurC(p.capital) },
    { k: "Siniestralidad", v: p.siniestralidad > 100 ? "rojo" : p.siniestralidad > 70 ? "ambar" : "verde", t: p.siniestros ? `${p.siniestralidad} %` : "Sin siniestros" },
    { k: "Materiales", v: p.sandwich ? "rojo" : p.anio < 1970 ? "ambar" : "verde", t: p.sandwich ? "Panel sándwich" : p.anio < 1970 ? `De ${p.anio}` : "Sin reparos" },
    { k: "Colindantes", v: colAlta ? "rojo" : colMed ? "ambar" : "verde", t: colAlta ? `${colAlta} de carga alta` : colMed ? `${colMed} de carga media` : "Sin reparos" },
    { k: "Cúmulo 150 m", v: p.cumulo > 15 ? "rojo" : p.cumulo > 5 ? "ambar" : "verde", t: `${String(p.cumulo).replace(".", ",")} M€` },
    { k: "Solvencia", v: p.informe.jud || "D".includes(p.informe.mor) ? "rojo" : p.informe.mor === "C" ? "ambar" : "verde", t: `Nivel ${p.informe.mor}` },
    { k: "Bomberos", v: p.bomberosMin > 9 ? "rojo" : p.bomberosMin > 6 ? "ambar" : "verde", t: `${p.bomberosMin} min` },
    { k: "Inundación", v: { bajo: "verde", medio: "ambar", alto: "rojo" }[p.inundacion], t: `Riesgo ${p.inundacion}` },
  ];
}
const tira = (p) => `<span class="tira" role="img" aria-label="Semáforos: ${casillas(p).map((c) => `${c.k} ${SEM_TXT[c.v].toLowerCase()}`).join(", ")}">${casillas(p).map((c) => `<i class="s-${c.v}"></i>`).join("")}</span>`;

function pintarContadores() {
  const a = $("#cntProp"), b = $("#cntAl");
  if (a) { const n = pendientes().length; a.textContent = n || ""; a.hidden = !n; }
  if (b) { const n = alertas().filter((x) => x.estado === "nueva" && x.prioridad === "critica").length; b.textContent = n || ""; b.hidden = !n; }
}

/* ═════════ INICIO ═════════ */
let mapIni;
alEntrar["s-inicio"] = () => {
  const ps = propuestas(), pen = pendientes(), dec = decisiones();
  const hora = new Date().getHours(), saludo = hora < 13 ? "Buenos días" : hora < 21 ? "Buenas tardes" : "Buenas noches";
  const deComercial = pen.filter((p) => p.origen === "comercial").length;
  const capPen = pen.reduce((a, p) => a + p.capital, 0);
  const porVer = NIVELES.map((v) => [v, pen.filter((p) => p.ia.rec === v)]);
  const decididas = ps.filter((p) => dec[p.id]), coinciden = decididas.filter((p) => dec[p.id].decision === p.ia.rec).length;
  const conc = decididas.length ? Math.round(coinciden / decididas.length * 100) : 0;
  const senales = [
    ["Protecciones incompletas", ps.filter((p) => p.prot.size < 5).length], ["Panel sándwich", ps.filter((p) => p.sandwich).length],
    ["Fotovoltaica en cubierta", ps.filter((p) => p.fv).length], ["Exposición mayor de 10 M€", ps.filter((p) => p.capital > 10e6).length],
    ["Siniestralidad mayor del 70 %", ps.filter((p) => p.siniestralidad > 70).length], ["Colindante de carga alta", ps.filter((p) => p.colindantes.some((c) => c.peligro === "alta")).length],
  ].sort((a, b) => b[1] - a[1]);
  const hoy = [...pen].sort(porCriticidad).slice(0, 5);
  const als = alertas().filter((a) => a.estado !== "resuelta").slice(0, 4);
  $("#v-s-inicio").innerHTML = `<div class="wrap wide">
    <header class="vhead"><h1>${saludo}, ${persona().nombre.split(" ")[0]}</h1>
      <p class="lead-txt">${pen.length ? `Tienes ${pen.length} propuesta${pen.length > 1 ? "s" : ""} por decidir, con ${eurC(capPen)} de capital en estudio.${deComercial ? ` ${deComercial} ha${deComercial > 1 ? "n" : ""} llegado desde el radar de un comercial.` : ""}` : "No queda ninguna propuesta por decidir."}</p></header>
    <div class="kpis">
      <a class="kpi" href="#/suscripcion/propuestas"><b>${pen.length}</b><small>pendientes de decisión</small></a>
      <div class="kpi"><b>${eurC(capPen)}</b><small>capital en estudio</small></div>
      <div class="kpi"><b>${pen.filter((p) => p.capital > 10e6).length}</b><small>superan los 10 M€ de exposición</small></div>
      <div class="kpi"><b>${pen.filter((p) => p.ia.discrepancia).length}</b><small>en las que la IA discrepa del motor</small></div>
    </div>
    <div class="grid2">
      <div class="card span2"><h3>Qué revisar hoy</h3>
        <ul class="hoy">${hoy.map((p) => `<li><a href="#/suscripcion/propuestas/${p.id}">${chipVer(p.ia.rec)}<span class="hoyTxt"><b>${esc(p.empresa)}</b><small>${esc(p.actividad)} · ${esc(p.localidad)} · ${esc(p.motivos[0])}</small></span>${tira(p)}<span class="hoyCap">${eurC(p.capital)}</span></a></li>`).join("") || `<li class="muted vacioTxt">Nada pendiente. Las propuestas nuevas aparecerán aquí.</li>`}</ul></div>
      <div class="card"><h3>Lo que propone la IA en las pendientes</h3>
        <div class="apilada" role="img" aria-label="${porVer.map(([v, l]) => `${VER[v].t}: ${l.length}`).join(", ")}">${porVer.map(([v, l]) => l.length ? `<i class="v-${VER[v].c}" style="flex:${l.length}"></i>` : "").join("")}</div>
        <ul class="ley">${porVer.map(([v, l]) => `<li><span>${chipVer(v)}</span><b>${l.length}</b><small>${eurC(l.reduce((a, p) => a + p.capital, 0))}</small></li>`).join("")}</ul>
        <p class="note">La IA parte del motor de reglas de apetito y explica cuándo se aparta de él. La decisión es tuya.</p></div>
      <div class="card"><h3>Señales de riesgo en la bandeja</h3>${barras(senales, "var(--azul-2)")}</div>
      <div class="card"><h3>Trazabilidad de decisiones</h3>
        <p class="grande">${decididas.length} <small>decisiones registradas, ${coinciden} coinciden con la IA</small></p>
        <div class="medidor"><i style="width:${conc}%;background:${conc >= 75 ? SEM.verde : conc >= 50 ? SEM.ambar : SEM.rojo}"></i></div><p class="muted">Concordancia entre la IA y el suscriptor: ${conc} %</p>
        ${barras(NIVELES.map((v) => [VER[v].t, decididas.filter((p) => dec[p.id].decision === v).length]), "var(--azul)")}</div>
      <div class="card"><h3>Alertas de cartera sin resolver</h3>
        <ul class="alMini">${als.map((a) => `<li><a href="#/suscripcion/alertas/${a.id}"><span class="prio p-${AL_PRIO[a.prioridad][1]}">${AL_PRIO[a.prioridad][0]}</span><span><b>${esc(a.titulo)}</b><small>${esc(a.riesgo.nombre)} · ${esc(a.riesgo.ciudad)} · ${haceTxt(a.fecha)}</small></span></a></li>`).join("")}</ul>
        <a class="mas" href="#/suscripcion/alertas">Ver todas las alertas</a></div>
      <div class="card span2 conMapa"><h3>Dónde están las propuestas pendientes</h3><div id="mapIni" class="mapaCard"></div></div>
    </div></div>`;
  mapIni?.remove(); mapIni = baseMap("mapIni", 6, [40.3, -2.2], true);
  const pts = pen.map((p) => { L.marker([p.lat, p.lon], { icon: pinSem(SEM[{ aceptar: "verde", condicionar: "ambar", revisar: "gris", rechazar: "rojo" }[p.ia.rec]]) }).bindTooltip(`${esc(p.empresa)} · ${VER[p.ia.rec].t}`).on("click", () => ir("suscripcion", "propuestas", p.id)).addTo(mapIni); return [p.lat, p.lon]; });
  if (pts.length) mapIni.fitBounds(L.latLngBounds(pts).pad(0.25), { maxZoom: 11 });
  setTimeout(() => mapIni.invalidateSize(), 80);
};

/* ═════════ PROPUESTAS ═════════ */
const F = { q: "", ver: "", estado: "pendientes", orden: "criticidad" };
let propAbierta = null, tabLectura = "porque";
function filtradas() {
  const q = F.q.trim().toLowerCase();
  let l = propuestas().filter((p) => (!q || `${p.id} ${p.empresa} ${p.actividad} ${p.localidad} ${p.mediador}`.toLowerCase().includes(q))
    && (!F.ver || (F.ver === "discrepa" ? !!p.ia.discrepancia : F.ver === "comercial" ? p.origen === "comercial" : p.ia.rec === F.ver))
    && (F.estado === "todas" || (F.estado === "pendientes") === !decisionDe(p.id)));
  l.sort(F.orden === "capital" ? (a, b) => b.capital - a.capital : F.orden === "fecha" ? (a, b) => b.fecha.localeCompare(a.fecha) : porCriticidad);
  return l;
}
function pintarBandeja() {
  const todas = propuestas(), l = filtradas(), n = (f) => todas.filter(f).length;
  const base = todas.filter((p) => F.estado === "todas" || (F.estado === "pendientes") === !decisionDe(p.id));
  const chips = [["", "Todas", base.length], ...NIVELES.map((v) => [v, VER[v].t, base.filter((p) => p.ia.rec === v).length]), ["discrepa", "La IA discrepa", base.filter((p) => p.ia.discrepancia).length], ["comercial", "Del radar", base.filter((p) => p.origen === "comercial").length]];
  $("#bandeja").innerHTML = `<div class="bCab">
      <div class="bTit"><h1>Propuestas</h1><div class="seg" role="tablist" aria-label="Estado">${[["pendientes", `Pendientes ${n((p) => !decisionDe(p.id))}`], ["decididas", `Decididas ${n((p) => !!decisionDe(p.id))}`], ["todas", "Todas"]].map(([k, t]) => `<button role="tab" aria-selected="${F.estado === k}" data-est="${k}" class="${F.estado === k ? "on" : ""}">${t}</button>`).join("")}</div></div>
      <div class="bBusca"><label class="buscar">${ico("radar")}<input id="bQ" type="search" placeholder="Empresa, nº, actividad o localidad" value="${esc(F.q)}" aria-label="Buscar propuestas"></label>
        <select id="bOrden" aria-label="Ordenar por"><option value="criticidad">Más críticas primero</option><option value="capital">Mayor capital</option><option value="fecha">Más recientes</option></select></div>
      <div class="chipsF" role="group" aria-label="Filtrar por propuesta de la IA">${chips.filter((c) => c[2] || !c[0]).map(([k, t, c]) => `<button data-ver="${k}" class="chipF ${F.ver === k ? "on" : ""}" aria-pressed="${F.ver === k}">${t} <b>${c}</b></button>`).join("")}</div>
    </div>
    <ul class="filas" id="filas">${l.map(filaProp).join("") || `<li class="vacio"><b>Ninguna propuesta coincide con los filtros</b><button class="btn sm" id="bLimpia">Limpiar filtros</button></li>`}</ul>`;
  $("#bOrden").value = F.orden;
  $("#bOrden").onchange = (e) => { F.orden = e.target.value; pintarBandeja(); };
  $("#bQ").oninput = (e) => { F.q = e.target.value; const pos = e.target.selectionStart; pintarBandeja(); const i = $("#bQ"); i.focus(); i.setSelectionRange(pos, pos); };
  $(".bCab").onclick = (e) => {
    const a = e.target.closest("[data-est]"), b = e.target.closest("[data-ver]");
    if (a) { F.estado = a.dataset.est; pintarBandeja(); } if (b) { F.ver = b.dataset.ver; pintarBandeja(); }
  };
  if ($("#bLimpia")) $("#bLimpia").onclick = () => { Object.assign(F, { q: "", ver: "", estado: "todas" }); pintarBandeja(); };
}
function filaProp(p) {
  const d = decisionDe(p.id);
  return `<li><a class="fila ${String(propAbierta) === String(p.id) ? "on" : ""} ${d ? "dec" : ""}" href="#/suscripcion/propuestas/${p.id}">
    <span class="fTop"><b>${esc(p.empresa)}</b><span class="fCap">${eurC(p.capital)}</span></span>
    <span class="fSub">${esc(p.actividad)} · ${esc(p.localidad)}</span>
    <span class="fPie">${chipVer(p.ia.rec)}<span class="conf ${p.ia.confianza < 55 ? "baja" : ""}">${p.ia.confianza} %</span>${tira(p)}</span>
    <span class="fMeta">${p.origen === "comercial" ? `<span class="tagR">${ico("radar")}Del radar de ${esc(p.comercial || "un comercial")}</span>` : `<span>${esc(p.tipo)}</span>`}${p.ia.discrepancia ? `<span class="tagD">La IA discrepa</span>` : ""}${p.solicitudes > 1 ? `<span>${p.solicitudes} solicitudes</span>` : ""}<span class="fEst">${d ? `Decidido: ${VER[d.decision].t}` : haceTxt(p.fecha)}</span></span>
  </a></li>`;
}
alEntrar["s-propuestas"] = (id) => {
  let p = id && propuesta(id);
  if (id && !p) toast("Esa propuesta ya no está en la bandeja");
  if (p && F.estado !== "todas" && (F.estado === "pendientes") !== !decisionDe(p.id)) F.estado = "todas";
  if (!p && !esMovil()) p = filtradas()[0] || null;   // en ordenador siempre hay una abierta
  if (!p || String(p.id) !== String(propAbierta)) tabLectura = "porque";
  propAbierta = p ? p.id : null;
  pintarBandeja();
  $("#propSplit").classList.toggle("abierta", !!id && !!p);
  if (p) pintarLectura(p); else $("#lectura").innerHTML = `<div class="vacioL"><b>Elige una propuesta</b><p class="muted">Verás la recomendación razonada, el entorno y podrás registrar tu decisión.</p></div>`;
  $(".fila.on")?.scrollIntoView({ block: "nearest" });
};
alSalir["s-propuestas"] = () => { mapEnt?.remove(); mapEnt = null; };

function pintarLectura(p) {
  const d = decisionDe(p.id), ia = p.ia, cola = pendientes().sort(porCriticidad), i = cola.findIndex((x) => x.id === p.id);
  const sig = cola[(i + 1) % cola.length], ant = cola[(i - 1 + cola.length) % cola.length];
  const crit = p.alertas.filter((a) => a.crit).length;
  const tabs = [["porque", "Por qué"], ["condiciones", `Condiciones${ia.condiciones.length ? ` ${ia.condiciones.length}` : ""}`], ["entorno", "Entorno 250 m"], ["datos", "Datos"], ["historial", "Historial y parecidas"]];
  const L_ = $("#lectura");
  L_.innerHTML = `
    <div class="lCab">
      <a class="btn sm soloMovil" href="#/suscripcion/propuestas">${ico("volver")}Bandeja</a>
      <span class="lRef">Propuesta n.º ${p.id} · ${esc(p.tipo)} · recibida ${haceTxt(p.fecha)}</span>
      ${cola.length > 1 && !d ? `<span class="lNav"><a class="btn sm ic" href="#/suscripcion/propuestas/${ant.id}" aria-label="Pendiente anterior">${ico("volver")}</a><small>${i + 1} de ${cola.length}</small><a class="btn sm ic" href="#/suscripcion/propuestas/${sig.id}" aria-label="Pendiente siguiente">${ico("ir")}</a></span>` : ""}
    </div>
    <div class="lCuerpo">
      <header class="lHero"><h2>${esc(p.empresa)}</h2>
        <p>${esc(p.actividad)}</p><p class="muted">${esc(p.direccion)}, ${esc(p.localidad)} (${esc(p.provincia)}) · ${p.origen === "comercial" ? `enviada por ${esc(p.comercial)} desde el radar` : `mediador: ${esc(p.mediador)}`}</p>
        ${p.nota ? `<p class="notaCom">${ico("radar")}<span><b>Nota del comercial:</b> ${esc(p.nota)}</span></p>` : ""}
        <dl class="cifras"><div><dt>Capital</dt><dd>${eurC(p.capital)}</dd></div><div><dt>Prima estimada</dt><dd>${eur(p.prima)}</dd></div><div><dt>Superficie</dt><dd>${num(p.superficie)} m²</dd></div><div><dt>Construcción</dt><dd>${p.anio}</dd></div></dl>
      </header>
      ${d ? `<div class="yaDec v-${VER[d.decision].c}"><b>${ico("ok")}Decisión registrada: ${VER[d.decision].t}</b><span>${esc(d.por)}, ${fechaLarga(d.fecha)}${d.decision !== ia.rec ? " · difiere de la IA" : ""}</span>${d.motivo ? `<p>«${esc(d.motivo)}»</p>` : ""}</div>` : ""}
      <section class="rec v-${VER[ia.rec].c}">
        <div class="recTop"><div><small>Propuesta de la IA</small><b class="recVer">${VER[ia.rec].t}</b></div>
          <div class="recConf"><small>Confianza</small><b>${ia.confianza} %</b><div class="medidor"><i style="width:${ia.confianza}%"></i></div></div></div>
        <p class="recRes">${esc(ia.resumen)}</p>
        ${ia.discrepancia ? `<p class="recDis"><b>Discrepa del motor.</b> ${esc(ia.discrepancia)}</p>` : ""}
        <p class="recMotor">Motor de reglas: <b>${VER[p.motor].t}</b> · semáforo de apetito ${punto(p.semBase)} ${SEM_TXT[p.semBase].toLowerCase()} por catálogo${p.semBase !== p.semProp ? `, ${punto(p.semProp)} ${SEM_TXT[p.semProp].toLowerCase()} tras protecciones, materiales y exposición` : ", sin cambios"}</p>
      </section>
      <div class="mando">${casillas(p).map((c) => `<div class="cas s-${c.v}"><small>${c.k}</small><b>${esc(c.t)}</b></div>`).join("")}</div>
      <div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button role="tab" aria-selected="${tabLectura === k}" data-t="${k}" class="${tabLectura === k ? "on" : ""}">${t}</button>`).join("")}</div>
      <div class="tabBody" id="tabBody"></div>
    </div>
    <div class="lPie"><span class="antes">${crit ? `<b>${crit} alerta${crit > 1 ? "s" : ""} crítica${crit > 1 ? "s" : ""}</b> · ` : ""}${ia.pedir.length} cosa${ia.pedir.length === 1 ? "" : "s"} por pedir</span>
      <button class="btn" id="bCorreo">${ico("correo")}<span>Correo al mediador</span></button>
      <button class="btn pri" id="bDecidir">${d ? "Cambiar la decisión" : "Decidir"}</button></div>`;
  $(".tabs", L_).onclick = (e) => { const b = e.target.closest("[data-t]"); if (!b) return; tabLectura = b.dataset.t; $$(".tabs button", L_).forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); }); pintarTab(p); };
  $("#bDecidir").onclick = () => abrirDecision(p);
  $("#bCorreo").onclick = () => abrirCorreo(p, d?.decision || ia.rec);
  pintarTab(p);
  $(".lCuerpo", L_).scrollTop = 0;
}
const ICO_IMP = { favorable: ["ok", "verde"], desfavorable: ["alerta", "rojo"], neutro: ["reloj", "gris"] };
const COND_T = { franquicia: "Franquicia", lmi: "Límite de indemnización", medida: "Medida de prevención", documentacion: "Documentación", otro: "Otra condición" };
function pintarTab(p) {
  const b = $("#tabBody"), ia = p.ia;
  mapEnt?.remove(); mapEnt = null;
  if (tabLectura === "porque") {
    b.innerHTML = `<h3>Por qué lo propone</h3>
      <ul class="razones">${ia.razones.map((r) => `<li class="i-${ICO_IMP[r.impacto][1]}"><details><summary>${ico(ICO_IMP[r.impacto][0])}<span><b>${esc(r.titulo)}</b><small>${FUENTE[r.fuente]}</small></span></summary><p>${esc(r.detalle)}</p></details></li>`).join("")}</ul>
      <h3>Alertas a revisar ${p.alertas.length ? `<span class="cuenta">${p.alertas.length}</span>` : ""}</h3>
      ${p.alertas.length ? `<ul class="alProp">${[...p.alertas].sort((x, y) => y.crit - x.crit).map((a) => `<li class="${a.crit ? "crit" : ""}"><span class="prio p-${a.crit ? "rojo" : "ambar"}">${a.crit ? "Crítica" : "A revisar"}</span><span><b>${esc(a.tipo)}</b> ${esc(a.texto)}</span></li>`).join("")}</ul>` : `<p class="muted">Nada destacable que revisar.</p>`}
      <h3>Peligros propios de la actividad</h3><p class="etqs">${p.peligros.map((x) => `<span>${esc(x)}</span>`).join("")}</p>`;
  }
  if (tabLectura === "condiciones") {
    b.innerHTML = `<div class="dos"><div><h3>Condiciones propuestas</h3>${ia.condiciones.length ? `<ul class="conds">${ia.condiciones.map((c) => `<li><small>${COND_T[c.tipo]}</small>${esc(c.texto)}</li>`).join("")}</ul>` : `<p class="muted">Ninguna condición adicional.</p>`}</div>
      <div><h3>Qué pedir al mediador</h3>${ia.pedir.length ? `<ul class="pedir">${ia.pedir.map((t, i) => `<li><label><input type="checkbox" data-i="${i}" ${store.get("pedido." + p.id, []).includes(i) ? "checked" : ""}><span>${esc(t)}</span></label></li>`).join("")}</ul><p class="note">Marca lo que ya has recibido.</p>` : `<p class="muted">Nada pendiente.</p>`}</div></div>`;
    b.onchange = (e) => { if (e.target.dataset.i == null) return; const k = "pedido." + p.id, s = new Set(store.get(k, [])); e.target.checked ? s.add(+e.target.dataset.i) : s.delete(+e.target.dataset.i); store.set(k, [...s]); };
  }
  if (tabLectura === "entorno") pintarEntorno(p, b);
  if (tabLectura === "datos") {
    const kv = (k, v) => `<div class="kv"><span>${k}</span><span>${v}</span></div>`, inf = p.informe;
    b.innerHTML = `<div class="dos"><div><h3>Solicitud</h3>
        ${kv("Continente", eur(p.continente))}${kv("Contenido", eur(p.contenido))}${kv("Pérdida de beneficios", eur(p.pb))}${kv("Capital total", `<b>${eur(p.capital)}</b>`)}${kv("Tasa orientativa", `${String(p.tasa).replace(".", ",")} ‰`)}${kv("Prima estimada", `<b>${eur(p.prima)}</b> al año`)}${kv("Siniestros en 48 meses", p.siniestros ? `${p.siniestros} (siniestralidad del ${p.siniestralidad} %)` : "Ninguno")}
        <h3>Edificio</h3>${kv("Año de construcción", p.anio)}${kv("Superficie", num(p.superficie) + " m²")}${kv("Panel sándwich", p.sandwich ? "Sí, sin Euroclase acreditada" : "No declarado")}${kv("Fotovoltaica en cubierta", p.fv ? "Sí" : "No")}</div>
      <div><h3>Protecciones</h3><ul class="prots">${Object.entries(PROT).map(([k, t]) => `<li class="${p.prot.has(k) ? "si" : "no"}">${ico(p.prot.has(k) ? "ok" : "x")}${t}</li>`).join("")}</ul>
        <h3>Informe mercantil <span class="badge">dato de prueba</span></h3>${kv("Empleados", inf.emp)}${kv("Facturación", `${String(inf.fact).replace(".", ",")} M€ (${inf.var >= 0 ? "+" : ""}${inf.var} %)`)}${kv("Nivel de solvencia", inf.mor)}${kv("Incidencias judiciales", inf.jud || "Ninguna")}
        <h3>Entorno</h3>${kv("Parque de bomberos", `${String(p.bomberosKm).replace(".", ",")} km, unos ${p.bomberosMin} min`)}${kv("Riesgo de inundación pluvial", p.inundacion)}${kv("Cúmulo de cartera en 150 m", `${String(p.cumulo).replace(".", ",")} M€`)}</div></div>`;
  }
  if (tabLectura === "historial") {
    const sim = propuestas().filter((x) => x.id !== p.id).map((x) => ({ x, s: (x.act === p.act ? 45 : ACT[x.act].carga === ACT[p.act].carga ? 20 : 0) + (x.provincia === p.provincia ? 20 : 0) + Math.max(0, 20 - Math.abs(Math.log(x.capital / p.capital)) * 14) + (x.sandwich === p.sandwich ? 8 : 0) + (x.fv === p.fv ? 7 : 0) })).filter((y) => y.s >= 30).sort((a, c) => c.s - a.s).slice(0, 4);
    b.innerHTML = `<h3>Historial de solicitudes</h3>
      ${p.historial.length > 1 ? `<p class="muted">Este riesgo ha recibido ${p.historial.length} solicitudes. En la bandeja aparece solo la más reciente.</p>` : ""}
      <ol class="linea">${p.historial.map((h) => `<li class="${h.actual ? "act" : ""}"><b>${fechaLarga(h.fecha)}</b> <span class="muted">n.º ${h.id} · ${esc(h.tipo)}</span>${h.actual ? ` <span class="badge az">Esta solicitud</span>` : ""}
        <div class="lDat">${punto(h.sem)} ${eurC(h.capital)}</div>
        ${h.cambios.length ? `<ul class="cambios">${h.cambios.map(([k, a, d]) => `<li>${k}: <s>${a}</s> ${ico("ir")} <b>${d}</b></li>`).join("")}</ul>` : `<p class="muted">${p.historial.length === 1 || h === p.historial[p.historial.length - 1] ? "Primera solicitud registrada." : "Sin cambios en los datos clave."}</p>`}</li>`).join("")}</ol>
      <h3>Propuestas parecidas</h3>
      ${sim.length ? `<ul class="sims">${sim.map(({ x, s }) => { const dx = decisionDe(x.id); return `<li><a href="#/suscripcion/propuestas/${x.id}"><span><b>${esc(x.empresa)}</b><small>${esc(x.actividad)} · ${esc(x.localidad)} · ${eurC(x.capital)}</small></span><span class="simR"><small>Parecido ${Math.min(96, Math.round(s))} %</small>${dx ? `<span>Decidido: ${chipVer(dx.decision)}</span>` : `<span>IA: ${chipVer(x.ia.rec)}</span>`}</span></a></li>`; }).join("")}</ul>` : `<p class="muted">No hay propuestas parecidas en la bandeja.</p>`}`;
  }
}

/* ── Entorno 250 m: mapa, ortofoto oficial, Catastro y negocios de alrededor ── */
let mapEnt;
const CARGA = { alta: ["Alta carga de fuego", SEM.rojo], media: ["Carga de fuego media", SEM.ambar], baja: ["Carga de fuego baja", SEM.verde] };
function cargaOSM(t) {
  const v = [t.shop, t.amenity, t.craft, t.industrial, t.man_made, t.building, t.landuse].filter(Boolean).join(" ");
  if (/fuel|paint|chemical|carpenter|upholster|furniture|tyres|fireworks|gas|wood|scrap|recycling|plastic|printer|industrial|warehouse|works/.test(v)) return "alta";
  if (/restaurant|fast_food|bar|pub|cafe|bakery|car_repair|car|motorcycle|supermarket|hardware|doityourself|clothes|fabric|laundry|dry_cleaning|butcher|nightclub|electronics|variety_store|convenience|books|paper|hotel/.test(v)) return "media";
  return "baja";
}
const TIPO_OSM = { distillery: "Destilería", brewery: "Cervecería", winery: "Bodega", electrician: "Electricista", plumber: "Fontanero", metal_construction: "Carpintería metálica", painter: "Pintor", tailor: "Sastrería", shoemaker: "Zapatero", photographer: "Fotógrafo", restaurant: "Restaurante", fast_food: "Comida rápida", bar: "Bar", pub: "Bar", cafe: "Cafetería", fuel: "Gasolinera", bakery: "Panadería", car_repair: "Taller de coches", supermarket: "Supermercado", pharmacy: "Farmacia", bank: "Banco", school: "Colegio", clothes: "Tienda de ropa", hairdresser: "Peluquería", convenience: "Tienda de alimentación", hardware: "Ferretería", furniture: "Tienda de muebles", carpenter: "Carpintería", kindergarten: "Escuela infantil", clinic: "Clínica", dentist: "Dentista", doctors: "Consulta médica", hotel: "Hotel", laundry: "Lavandería", butcher: "Carnicería", greengrocer: "Frutería", optician: "Óptica", beauty: "Centro de estética", bicycle: "Tienda de bicicletas", electronics: "Electrónica", books: "Librería", kiosk: "Quiosco", industrial: "Nave industrial", warehouse: "Almacén", theatre: "Teatro", cinema: "Cine", place_of_worship: "Lugar de culto", parking: "Aparcamiento", library: "Biblioteca", gym: "Gimnasio", fitness_centre: "Gimnasio" };
async function overpass(lat, lon) {
  const k = `osm.${lat.toFixed(4)},${lon.toFixed(4)}`;
  try { const c = localStorage.getItem(k); if (c) return JSON.parse(c); } catch {}
  const q = `[out:json][timeout:20];(way["building"](around:250,${lat},${lon});nwr["shop"]["name"](around:250,${lat},${lon});nwr["amenity"~"restaurant|fast_food|bar|pub|cafe|fuel|pharmacy|bank|school|kindergarten|clinic|dentist|doctors|car_repair|theatre|cinema|nightclub|library"]["name"](around:250,${lat},${lon});nwr["craft"](around:250,${lat},${lon});nwr["tourism"="hotel"](around:250,${lat},${lon});nwr["leisure"="fitness_centre"](around:250,${lat},${lon}););out geom tags 700;`;
  const j = await overpassQ(q);
  if (!j) return null;
  const edificios = [], negocios = [];
  (j.elements || []).forEach((e) => {
    const t = e.tags || {}, esNegocio = t.shop || t.amenity || t.craft || t.tourism || t.leisure;
    const c = e.type === "node" ? [e.lat, e.lon] : e.geometry?.length ? [e.geometry.reduce((a, g) => a + g.lat, 0) / e.geometry.length, e.geometry.reduce((a, g) => a + g.lon, 0) / e.geometry.length] : e.bounds ? [(e.bounds.minlat + e.bounds.maxlat) / 2, (e.bounds.minlon + e.bounds.maxlon) / 2] : null;
    if (!c) return;
    if (e.type === "way" && t.building && e.geometry && edificios.length < 420) edificios.push({ g: e.geometry.map((p) => [+p.lat.toFixed(6), +p.lon.toFixed(6)]), ind: /industrial|warehouse|retail|commercial/.test(t.building), plantas: t["building:levels"] || null });
    if (esNegocio && (t.name || t.craft)) { const tipo = t.craft || t.shop || t.amenity || t.tourism || t.leisure; negocios.push({ nombre: t.name || TIPO_OSM[tipo] || tipo, tipo: TIPO_OSM[tipo] || String(tipo).replace(/_/g, " "), lat: c[0], lon: c[1], carga: cargaOSM(t), d: dist(lat, lon, c[0], c[1]) }); }
  });
  const vistos = new Set(), res = { edificios, negocios: negocios.filter((n) => n.d <= 260 && !vistos.has(n.nombre + n.d) && vistos.add(n.nombre + n.d)).sort((a, b) => a.d - b.d) };
  try { sessionStorage.setItem(k, JSON.stringify(res)); } catch {}
  return res;
}
function pintarEntorno(p, b) {
  b.innerHTML = `<div class="entCab"><div class="seg" id="entCapas" role="tablist" aria-label="Fondo del mapa"><button class="on" data-c="mapa" role="tab" aria-selected="true">Mapa</button><button data-c="orto" role="tab" aria-selected="false">Ortofoto</button><button data-c="cat" role="tab" aria-selected="false">Catastro</button></div>
      <span class="entEnl"><a class="btn sm" target="_blank" rel="noopener" href="https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${p.lat},${p.lon}">Ver a pie de calle</a><a class="btn sm" target="_blank" rel="noopener" href="https://www1.sedecatastro.gob.es/Cartografia/mapa.aspx?buscar=S">Sede del Catastro</a></span></div>
    <div id="mapEnt" class="mapaEnt"></div>
    <ul class="leyM">${Object.values(CARGA).map(([t, c]) => `<li>${punto(c)}${t}</li>`).join("")}<li><i class="pt cuad"></i>Riesgo propuesto</li></ul>
    <div class="dos"><div><h3>Lo que hay junto al edificio</h3><div id="entLista"><div class="skel"></div><div class="skel" style="width:70%"></div><p class="muted">Consultando OpenStreetMap…</p></div></div>
      <div><h3>Colindantes declarados y vista aérea</h3><ul class="alProp">${p.colindantes.map((c) => `<li><span class="prio p-${{ alta: "rojo", media: "ambar", baja: "gris" }[c.peligro]}">${c.dist ? c.dist + " m" : "Pared"}</span><span><b>${esc(c.nombre)}</b> ${esc(c.actividad)}</span></li>`).join("")}
        ${p.sandwich ? `<li><span class="prio p-rojo">Cubierta</span><span><b>Panel sándwich</b> apreciable en la ortofoto</span></li>` : ""}${p.fv ? `<li><span class="prio p-ambar">Cubierta</span><span><b>Placas fotovoltaicas</b> en buena parte de la cubierta</span></li>` : ""}</ul>
        <p class="note">La ubicación de las empresas de prueba es aproximada. Los negocios y edificios de alrededor salen de OpenStreetMap; la ortofoto es la del PNOA (Instituto Geográfico Nacional) y el parcelario, del Catastro.</p></div></div>`;
  const m = (mapEnt = baseMap("mapEnt", 17, [p.lat, p.lon]));
  const osm = Object.values(m._layers).find((l) => l instanceof L.TileLayer);
  const orto = L.tileLayer.wms("https://www.ign.es/wms-inspire/pnoa-ma", { layers: "OI.OrthoimageCoverage", format: "image/jpeg", attribution: "PNOA © IGN", maxZoom: 20 });
  const cat = L.tileLayer.wms("https://ovc.catastro.meh.es/Cartografia/WMS/ServidorWMS.aspx", { layers: "Catastro", format: "image/png", transparent: true, attribution: "© D. G. del Catastro", maxZoom: 20 });
  $("#entCapas").onclick = (e) => {
    const bt = e.target.closest("[data-c]"); if (!bt) return;
    $$("#entCapas button").forEach((x) => { x.classList.toggle("on", x === bt); x.setAttribute("aria-selected", x === bt); });
    [orto, cat].forEach((l) => m.removeLayer(l)); if (!m.hasLayer(osm)) osm.addTo(m);
    if (bt.dataset.c === "orto") { m.removeLayer(osm); orto.addTo(m); }
    if (bt.dataset.c === "cat") cat.addTo(m);
    capaEd.eachLayer((l) => l.setStyle({ opacity: bt.dataset.c === "mapa" ? 1 : 0.9, fillOpacity: bt.dataset.c === "mapa" ? 0.18 : 0 }));
  };
  const capaEd = L.layerGroup().addTo(m), capaNeg = L.layerGroup().addTo(m);
  L.circle([p.lat, p.lon], { radius: 250, color: "#003781", weight: 1.5, dashArray: "5 6", fillOpacity: 0.03, interactive: false }).addTo(m);
  L.circle([p.lat, p.lon], { radius: 20, color: SEM.rojo, weight: 1, fillOpacity: 0.06, interactive: false }).addTo(m);
  L.marker([p.lat, p.lon], { icon: L.divIcon({ html: '<div class="propPin"></div>', className: "", iconSize: [22, 22], iconAnchor: [11, 11] }), zIndexOffset: 900 }).bindTooltip(esc(p.empresa), { permanent: !esMovil(), direction: "top", offset: [0, -12], className: "seltip" }).addTo(m);
  m.fitBounds(L.latLng(p.lat, p.lon).toBounds(560));
  setTimeout(() => m.invalidateSize(), 60);
  overpass(p.lat, p.lon).then((r) => {
    if (mapEnt !== m) return;
    const lista = $("#entLista"); if (!lista) return;
    if (!r) { lista.innerHTML = `<p class="muted">OpenStreetMap no responde ahora. Quedan los colindantes declarados en la solicitud; vuelve a abrir la pestaña para reintentarlo.</p>`; return; }
    r.edificios.forEach((e) => L.polygon(e.g, { color: e.ind ? "#7a5a00" : "#5b7fa6", weight: 1, fillOpacity: 0.18, interactive: false }).addTo(capaEd));
    r.negocios.forEach((n) => L.circleMarker([n.lat, n.lon], { radius: 6, color: "#fff", weight: 1.5, fillColor: CARGA[n.carga][1], fillOpacity: 1 }).bindTooltip(`${esc(n.nombre)} · ${esc(n.tipo)} · ${n.d} m`).addTo(capaNeg));
    const c = (k) => r.negocios.filter((n) => n.carga === k).length;
    lista.innerHTML = r.negocios.length ? `<p class="muted">${r.negocios.length} negocios y ${r.edificios.length} edificios a menos de 250 m: ${c("alta")} de carga alta, ${c("media")} de carga media.</p>
      <ul class="vecinos">${[...r.negocios].sort((x, y) => ({ alta: 0, media: 1, baja: 2 }[x.carga] - { alta: 0, media: 1, baja: 2 }[y.carga]) || x.d - y.d).slice(0, 14).map((n) => `<li>${punto(CARGA[n.carga][1])}<span><b>${esc(n.nombre)}</b><small>${esc(n.tipo)}</small></span><span class="vd">${n.d} m</span></li>`).join("")}</ul>` : `<p class="muted">OpenStreetMap no tiene negocios con nombre a menos de 250 m (${r.edificios.length} edificios dibujados). Suele pasar en polígonos industriales: manda la inspección o las fotos de calle.</p>`;
  });
}

/* ── Decidir ──────────────────────────────────────────────────────── */
function abrirDecision(p) {
  const d = decisionDe(p.id), ia = p.ia, crit = p.alertas.filter((a) => a.crit).length, sinEv = 8 - p.prot.size;
  let elegido = d?.decision || null;
  const s = abrirHoja(`<h2>Tu decisión</h2><p class="muted">${esc(p.empresa)} · ${eurC(p.capital)}</p>
    <p class="antesDe">${crit || ia.pedir.length || sinEv ? `Antes de decidir: ${[crit && `${crit} alerta${crit > 1 ? "s" : ""} crítica${crit > 1 ? "s" : ""}`, ia.pedir.length && `${ia.pedir.length} cosa${ia.pedir.length > 1 ? "s" : ""} por pedir al mediador`, sinEv && `${sinEv} protecciones sin declarar`].filter(Boolean).join(", ")}.` : "Sin pendientes: listo para decidir."}</p>
    <div class="opciones" role="radiogroup" aria-label="Decisión">${NIVELES.map((v) => `<button role="radio" aria-checked="${elegido === v}" data-d="${v}" class="op v-${VER[v].c} ${elegido === v ? "on" : ""}"><b>${VER[v].t}</b><small>${VER[v].d}</small>${ia.rec === v ? `<span class="marcaIA">Propuesta de la IA</span>` : ""}</button>`).join("")}</div>
    <label class="campo"><span>Comentario o condiciones <small id="oblig"></small></span><textarea id="dMotivo" maxlength="1000" placeholder="Qué pides, en qué plazo o por qué te apartas de la propuesta">${esc(d?.motivo || "")}</textarea></label>
    <p class="err" id="dErr" role="alert" hidden></p>
    <div class="row2 hojaPie">${ia.condiciones.length ? `<button class="btn" id="dSug">Usar las condiciones sugeridas</button>` : ""}<span class="grow"></span><button class="btn pri" id="dOk" disabled>Registrar la decisión</button></div>`, "estrecha");
  const upd = () => {
    $$(".op", s).forEach((b) => { const on = b.dataset.d === elegido; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    $("#dOk").disabled = !elegido; $("#oblig").textContent = elegido && elegido !== ia.rec ? "(obligatorio: te apartas de la IA)" : "(opcional)";
    $("#dOk").textContent = elegido ? `Registrar: ${VER[elegido].t.toLowerCase()}` : "Registrar la decisión"; $("#dErr").hidden = true;
  };
  $(".opciones", s).onclick = (e) => { const b = e.target.closest("[data-d]"); if (b) { elegido = b.dataset.d; upd(); } };
  if ($("#dSug")) $("#dSug").onclick = () => { $("#dMotivo").value = "Condiciones: " + ia.condiciones.map((c) => c.texto.replace(/\.$/, "")).join("; ") + "."; if (!elegido) { elegido = "condicionar"; upd(); } };
  $("#dOk").onclick = () => {
    const motivo = $("#dMotivo").value.trim();
    if (elegido !== ia.rec && !motivo) { const e = $("#dErr"); e.textContent = "Indica el motivo: tu decisión difiere de la propuesta de la IA."; e.hidden = false; $("#dMotivo").focus(); return; }
    registrarDecision(p, elegido, motivo); cerrarHoja(); toast(`Decisión registrada: ${VER[elegido].t.toLowerCase()}`);
    pintarContadores(); pintarBandeja(); pintarLectura(p);
    const sig = pendientes().sort(porCriticidad)[0];
    if (sig) setTimeout(() => { if (S.vista === "propuestas" && String(propAbierta) === String(p.id)) toast(`Quedan ${pendientes().length} por decidir. Siguiente: ${sig.empresa}`, 4200); }, 1500);
  };
  upd();
}

/* ── Correo al mediador ───────────────────────────────────────────── */
function correoLocal(p, dec) {
  const ia = p.ia, quien = persona("suscripcion").nombre, dest = p.origen === "comercial" ? (p.comercial || "").split(" ")[0] : "";
  const saludo = `Hola${dest ? ", " + dest : ""}:`;
  const conds = ia.condiciones.map((c) => `- ${c.texto}`).join("\n"), pedir = ia.pedir.map((c) => `- ${c}`).join("\n");
  const cuerpo = {
    aceptar: `${saludo}\n\nHemos revisado la propuesta de ${p.empresa} (${p.actividad.toLowerCase()}, ${p.localidad}) y la aceptamos con un capital de ${eur(p.capital)}. La prima orientativa es de ${eur(p.prima)} al año, a falta de la emisión.\n\n${pedir ? "Para emitir necesitamos:\n" + pedir + "\n\n" : ""}Cuando lo tengas, emitimos.`,
    condicionar: `${saludo}\n\nPodemos asegurar a ${p.empresa} (${p.actividad.toLowerCase()}, ${p.localidad}) con estas condiciones:\n${conds || "- Las habituales de la actividad."}\n\n${pedir ? "Además necesitamos:\n" + pedir + "\n\n" : ""}El motivo principal: ${minus(p.motivos.slice(0, 2).join(" y "))}. Si el cliente las acepta, seguimos con un capital de ${eur(p.capital)}.`,
    revisar: `${saludo}\n\nAntes de cotizar la propuesta de ${p.empresa} (${p.actividad.toLowerCase()}, ${p.localidad}) necesitamos aclarar algunos puntos: ${minus(p.motivos.slice(0, 3).join("; "))}.\n\n${pedir ? "¿Puedes enviarnos lo siguiente?\n" + pedir + "\n\n" : ""}Con eso la estudiamos y te damos respuesta en 48 horas.`,
    rechazar: `${saludo}\n\nSentimos decirte que no podemos asegurar a ${p.empresa} (${p.actividad.toLowerCase()}, ${p.localidad}). Los motivos: ${p.motivos.slice(0, 3).join("; ").toLowerCase()}.\n\nSi el cliente corrige alguno de estos puntos, la volvemos a estudiar con gusto.`,
  }[dec];
  return `Asunto: Propuesta n.º ${p.id} · ${p.empresa}: ${{ aceptar: "aceptada", condicionar: "aceptada con condiciones", revisar: "necesitamos documentación", rechazar: "no podemos asegurarla" }[dec]}\n\n${cuerpo}\n\nUn saludo,\n${quien}\nSuscripción de empresas`;
}
function abrirCorreo(p, dec) {
  const s = abrirHoja(`<h2>Correo al mediador</h2>
    <label class="campo"><span>Decisión que se comunica</span><select id="cDec">${NIVELES.map((v) => `<option value="${v}" ${v === dec ? "selected" : ""}>${VER[v].t}</option>`).join("")}</select></label>
    <label class="campo"><span>Borrador</span><textarea id="cTxt" class="alto" aria-busy="true">Redactando el borrador…</textarea></label>
    <p class="note" id="cNota">Borrador automático: revísalo antes de enviarlo.</p>
    <div class="row2 hojaPie"><button class="btn" id="cReg">Volver a redactar</button><span class="grow"></span><button class="btn" id="cCopiar">${ico("copiar")}<span>Copiar</span></button><a class="btn pri" id="cMail">${ico("correo")}<span>Abrir en el correo</span></a></div>`);
  let turno = 0;
  const poner = (t, ia) => { $("#cTxt").value = t; $("#cTxt").removeAttribute("aria-busy"); $("#cNota").textContent = (ia ? "Borrador redactado con Gemini" : "Borrador de plantilla") + ": revísalo antes de enviarlo."; };
  const redactar = async () => {
    const v = $("#cDec").value, n = ++turno, local = correoLocal(p, v);
    $("#cTxt").value = "Redactando el borrador…"; $("#cTxt").setAttribute("aria-busy", "true");
    const datos = `Decisión: ${VER[v].t}. Empresa: ${p.empresa}. Actividad: ${p.actividad}. Localidad: ${p.localidad}. Capital: ${eur(p.capital)}. Prima orientativa: ${eur(p.prima)}/año. Motivos: ${p.motivos.join("; ")}. Condiciones: ${p.ia.condiciones.map((c) => c.texto).join(" ") || "ninguna"}. Pedir al mediador: ${p.ia.pedir.join(" ") || "nada"}. Destinatario: ${p.origen === "comercial" ? p.comercial : p.mediador}.`;
    const r = await apiSeg("/borrador", { tipo: "agente", datos, autor: `${persona("suscripcion").nombre}, suscripción de empresas` }, () => null).catch(() => null);
    if (n !== turno || !$("#cTxt")) return;
    poner(r?.texto || local, !!r?.texto);
  };
  $("#cDec").onchange = redactar; $("#cReg").onclick = redactar;
  $("#cCopiar").onclick = () => copiar($("#cTxt").value);
  $("#cMail").onclick = (e) => { const t = $("#cTxt").value, m = t.match(/^Asunto:\s*(.+)\n+/i); e.currentTarget.href = `mailto:?subject=${encodeURIComponent(m ? m[1] : `Propuesta n.º ${p.id}`)}&body=${encodeURIComponent(m ? t.slice(m[0].length) : t)}`; };
  redactar();
}

/* ═════════ ALERTAS ═════════ */
const FA = { q: "", prio: "", tipo: "" };
alEntrar["s-alertas"] = (id) => {
  const todas = alertas(), q = FA.q.trim().toLowerCase();
  const l = todas.filter((a) => (!FA.prio || a.prioridad === FA.prio) && (!FA.tipo || a.tipo === FA.tipo) && (!q || `${a.titulo} ${a.detalle} ${a.riesgo.nombre} ${a.riesgo.ciudad} ${a.riesgo.id}`.toLowerCase().includes(q)));
  const c = (f) => todas.filter(f).length, tipos = [...new Set(todas.map((a) => a.tipo))];
  $("#v-s-alertas").innerHTML = `<div class="wrap wide">
    <header class="vhead conAcc"><div><h1>Alertas de cartera</h1><p class="lead-txt">Cambios de riesgo detectados al comparar cómo estaba cada póliza en el alta con cómo está ahora: imagen aérea, entorno, cartera vecina y datos financieros.</p></div>
      <button class="btn" id="alCsv">${ico("descarga")}<span>Exportar a CSV</span></button></header>
    <div class="kpis"><div class="kpi rojo"><b>${c((a) => a.prioridad === "critica" && a.estado !== "resuelta")}</b><small>críticas sin resolver</small></div><div class="kpi"><b>${c((a) => a.estado === "revision")}</b><small>en revisión</small></div><div class="kpi"><b>${c((a) => a.estado === "resuelta")}</b><small>resueltas</small></div><div class="kpi"><b>${eur(todas.filter((a) => a.estado !== "resuelta").reduce((s, a) => s + Math.max(0, a.impacto), 0))}</b><small>de prima por regularizar</small></div></div>
    <div class="bar-ctl"><label class="buscar">${ico("radar")}<input id="alQ" type="search" placeholder="Riesgo, ciudad o descripción" value="${esc(FA.q)}" aria-label="Buscar alertas"></label>
      <select id="alPrio" aria-label="Prioridad"><option value="">Todas las prioridades</option><option value="critica">Crítica</option><option value="media">Media</option><option value="baja">Baja</option></select></div>
    <div class="chipsF" id="alTipos">${[["", "Todos", todas.length], ...tipos.map((t) => [t, AL_TIPOS[t], c((a) => a.tipo === t)])].map(([k, t, n]) => `<button data-tipo="${k}" class="chipF ${FA.tipo === k ? "on" : ""}" aria-pressed="${FA.tipo === k}">${t} <b>${n}</b></button>`).join("")}</div>
    <ul class="alLista">${l.map((a) => `<li><button class="alFila est-${a.estado}" data-id="${a.id}"><span class="prio p-${AL_PRIO[a.prioridad][1]}">${AL_PRIO[a.prioridad][0]}</span>
        <span class="alTxt"><b>${esc(a.titulo)}</b><small>${esc(a.detalle)}</small></span>
        <span class="alRie"><b>${esc(a.riesgo.nombre)}</b><small>${esc(a.riesgo.id)} · ${esc(a.riesgo.ciudad)}</small></span>
        <span class="alImp">${a.impacto ? (a.impacto > 0 ? "+" : "−") + eur(Math.abs(a.impacto)) : "—"}<small>${AL_TIPOS[a.tipo]}</small></span>
        <span class="alEst"><span class="badge e-${a.estado}">${AL_ESTADO[a.estado]}</span><small>${haceTxt(a.fecha)}</small></span></button></li>`).join("") || `<li class="vacio"><b>Ninguna alerta coincide con los filtros</b></li>`}</ul></div>`;
  $("#alPrio").value = FA.prio;
  $("#alPrio").onchange = (e) => { FA.prio = e.target.value; alEntrar["s-alertas"](); };
  $("#alQ").oninput = (e) => { FA.q = e.target.value; const pos = e.target.selectionStart; alEntrar["s-alertas"](); const i = $("#alQ"); i.focus(); i.setSelectionRange(pos, pos); };
  $("#alTipos").onclick = (e) => { const b = e.target.closest("[data-tipo]"); if (b) { FA.tipo = b.dataset.tipo; alEntrar["s-alertas"](); } };
  $(".alLista").onclick = (e) => { const b = e.target.closest("[data-id]"); if (b) abrirAlerta(b.dataset.id); };
  $("#alCsv").onclick = () => {
    const cab = ["ID", "Póliza", "Riesgo", "Ciudad", "Prioridad", "Tipo de cambio", "Título", "Detalle", "Antes", "Después", "Impacto en prima", "Detectada", "Estado", "Fuente", "Recomendación"];
    const filas = l.map((a) => [a.id, a.riesgo.id, a.riesgo.nombre, a.riesgo.ciudad, AL_PRIO[a.prioridad][0], AL_TIPOS[a.tipo], a.titulo, a.detalle, a.antes, a.despues, a.impacto, a.fecha, AL_ESTADO[a.estado], a.fuente, a.recomendacion]);
    const csv = "﻿" + [cab, ...filas].map((f) => f.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `alertas-cartera-${hoyISO()}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast(`Exportadas ${l.length} alertas`);
  };
  pintarContadores();
  if (id) abrirAlerta(id);
};
function abrirAlerta(id) {
  const a = alertas().find((x) => x.id === id); if (!a) return;
  const s = abrirHoja(`<p class="lRef">${a.id} · detectada ${haceTxt(a.fecha)} · ${AL_TIPOS[a.tipo]}</p><h2>${esc(a.titulo)}</h2>
    <p><span class="prio p-${AL_PRIO[a.prioridad][1]}">${AL_PRIO[a.prioridad][0]}</span> <span class="badge e-${a.estado}">${AL_ESTADO[a.estado]}</span></p>
    <p>${esc(a.detalle)}</p>
    <div class="compara"><div><small>Situación anterior</small><b>${esc(a.antes)}</b></div>${ico("ir")}<div class="ahora"><small>Situación actual</small><b>${esc(a.despues)}</b></div></div>
    <div class="kv"><span>Riesgo</span><span><b>${esc(a.riesgo.nombre)}</b> · ${esc(a.riesgo.id)}</span></div>
    <div class="kv"><span>Actividad</span><span>${esc(a.riesgo.actividad)}</span></div>
    <div class="kv"><span>Capital asegurado</span><span>${eur(a.riesgo.capital)}</span></div>
    <div class="kv"><span>Fuente</span><span>${esc(a.fuente)}</span></div>
    <div class="kv"><span>Impacto estimado en prima</span><span>${a.impacto ? (a.impacto > 0 ? "+" : "−") + eur(Math.abs(a.impacto)) + " al año" : "No estimado"}</span></div>
    <div class="box"><b>Qué hacer</b><p>${esc(a.recomendacion)}</p></div>
    <div class="row2 hojaPie"><a class="btn" href="#/suscripcion/cartera/${a.riesgo.id}">${ico("mapa")}<span>Ver en la cartera</span></a><span class="grow"></span>
      ${a.estado !== "revision" && a.estado !== "resuelta" ? `<button class="btn" data-e="revision">Pasar a revisión</button>` : ""}${a.estado !== "resuelta" ? `<button class="btn pri" data-e="resuelta">Marcar como resuelta</button>` : `<button class="btn" data-e="nueva">Reabrir</button>`}</div>`, "estrecha");
  s.onclick = (e) => { const b = e.target.closest("[data-e]"); if (b) { estadoAlerta(a.id, b.dataset.e); cerrarHoja(); toast(`Alerta ${a.id}: ${AL_ESTADO[b.dataset.e].toLowerCase()}`); alEntrar["s-alertas"](); } if (e.target.closest("a.btn")) cerrarHoja(); };
}

/* ═════════ CARTERA ═════════ */
let mapCar, capaCar, marcasCar = {};
const FC = { q: "", sem: "", orden: "capital" };
alEntrar["s-cartera"] = (id) => {
  if (!mapCar) { mapCar = baseMap("mapCartera", 6, [40.3, -2.2]); capaCar = L.layerGroup().addTo(mapCar); }
  setTimeout(() => mapCar.invalidateSize(), 60);
  pintarCartera(true);
  if (id) setTimeout(() => enfocarRiesgo(id), 150);
};
function pintarCartera(encuadra) {
  const todos = cartera(), q = FC.q.trim().toLowerCase();
  const l = todos.filter((r) => (!FC.sem || r.sem === FC.sem) && (!q || `${r.nombre} ${r.id} ${r.ciudad} ${r.actividad}`.toLowerCase().includes(q)))
    .sort(FC.orden === "capital" ? (a, b) => b.capital - a.capital : FC.orden === "sin" ? (a, b) => b.siniestralidad - a.siniestralidad : (a, b) => a.vence.localeCompare(b.vence));
  capaCar.clearLayers(); marcasCar = {};
  l.forEach((r) => { marcasCar[r.id] = L.circleMarker([r.lat, r.lon], { radius: Math.max(6, Math.min(16, Math.sqrt(r.capital / 1e6) * 4.5)), color: "#fff", weight: 1.5, fillColor: SEM[r.sem], fillOpacity: 0.88 }).bindPopup(popRiesgo(r), { maxWidth: 260 }).addTo(capaCar); });
  if (encuadra && l.length) mapCar.fitBounds(L.latLngBounds(l.map((r) => [r.lat, r.lon])).pad(0.1));
  const cap = l.reduce((s, r) => s + r.capital, 0);
  $("#carteraSide").innerHTML = `<h2>Cartera asegurada</h2><p class="muted">${l.length} riesgos · ${eurC(cap)} de capital · ${eurC(l.reduce((s, r) => s + r.prima, 0))} de prima <span class="badge">datos de prueba</span></p>
    <label class="buscar">${ico("radar")}<input id="caQ" type="search" placeholder="Póliza, nombre, ciudad o actividad" value="${esc(FC.q)}" aria-label="Buscar en la cartera"></label>
    <div class="row2"><div class="seg" id="caSem" role="group" aria-label="Semáforo">${[["", "Todos"], ["verde", "Verde"], ["ambar", "Ámbar"], ["rojo", "Rojo"]].map(([k, t]) => `<button data-s="${k}" class="${FC.sem === k ? "on" : ""}" aria-pressed="${FC.sem === k}">${k ? punto(k) : ""}${t}</button>`).join("")}</div></div>
    <select id="caOrden" aria-label="Ordenar"><option value="capital">Mayor capital primero</option><option value="sin">Mayor siniestralidad primero</option><option value="vence">Vencimiento más próximo</option></select>
    <ul class="carLista">${l.slice(0, 60).map((r) => `<li><button data-id="${r.id}">${punto(r.sem)}<span><b>${esc(r.nombre)}</b><small>${esc(r.id)} · ${esc(r.ciudad)} · ${esc(r.actividad)}</small></span><span class="vd">${eurC(r.capital)}</span></button></li>`).join("") || `<li class="muted">Ningún riesgo coincide.</li>`}</ul>`;
  $("#caOrden").value = FC.orden;
  $("#caOrden").onchange = (e) => { FC.orden = e.target.value; pintarCartera(); };
  $("#caQ").oninput = (e) => { FC.q = e.target.value; const pos = e.target.selectionStart; pintarCartera(true); const i = $("#caQ"); i.focus(); i.setSelectionRange(pos, pos); };
  $("#caSem").onclick = (e) => { const b = e.target.closest("[data-s]"); if (b) { FC.sem = b.dataset.s; pintarCartera(true); } };
  $(".carLista").onclick = (e) => { const b = e.target.closest("[data-id]"); if (b) enfocarRiesgo(b.dataset.id); };
}
function popRiesgo(r) {
  const al = alertas().filter((a) => a.riesgo.id === r.id && a.estado !== "resuelta");
  return `<div class="pop"><b>${esc(r.nombre)}</b><small>${esc(r.id)} · ${esc(r.actividad)}</small>
    <div class="kv"><span>Capital</span><span>${eur(r.capital)}</span></div><div class="kv"><span>Prima</span><span>${eur(r.prima)}</span></div><div class="kv"><span>Siniestralidad</span><span>${r.siniestralidad} %</span></div><div class="kv"><span>Vence</span><span>${fechaCorta(r.vence)}</span></div>
    ${al.length ? `<a class="mas" href="#/suscripcion/alertas/${al[0].id}">${al.length} alerta${al.length > 1 ? "s" : ""} sin resolver</a>` : ""}</div>`;
}
function enfocarRiesgo(id) {
  const r = cartera().find((x) => x.id === id), m = marcasCar[id]; if (!r) return;
  if (!m) { FC.q = ""; FC.sem = ""; pintarCartera(); return enfocarRiesgo(id); }
  mapCar.flyTo([r.lat, r.lon], 16, { duration: 0.7 }); setTimeout(() => m.openPopup(), 750);
  if (esMovil()) $("#v-s-cartera").scrollTo?.(0, 0);
}

window.alRestablecer = () => { invalidarPropuestas(); pintarContadores(); };
