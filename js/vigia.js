"use strict";
/* Vigía: el asistente. Usa Gemini en el servidor de AquaRadar si las rutas de seguros están
   desplegadas; si no, responde con reglas sobre los datos que hay en pantalla. */

function md(t) {
  return esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|\n)\s*[*-] /g, "$1• ")
    .replace(/#\/(suscripcion|comercial|direccion)\/[\w/-]+/g, (m) => `<a href="${m}">abrir</a>`);
}
function msg(rol, texto) { S.chat.push({ rol, texto }); const d = document.createElement("div"); d.className = "msg " + rol; d.innerHTML = md(texto); $("#chatBody").append(d); $("#chatBody").scrollTop = 1e9; return d; }

const propActual = () => (S.rol === "suscripcion" && S.vista === "propuestas" && propAbierta ? propuesta(propAbierta) : null);
function sugerencias() {
  if (S.rol === "suscripcion") return propActual() ? ["¿Qué me recomiendas hacer con esta propuesta y por qué?", "¿Qué debería pedir al mediador?", "¿Qué condiciones pondrías para aceptarla?"] : ["¿Qué propuestas puedo aceptar rápido?", "¿Cuáles son las más arriesgadas y por qué?", "Resume la bandeja por actividad"];
  if (S.rol === "comercial") return ["¿A quién visito hoy?", "Resume mis oportunidades", "¿Qué ofrezco a una clínica dental?", "¿Qué negocios encajan mejor en suscripción?"];
  return ["¿Cómo va el equipo comercial?", "¿Dónde están los mayores cúmulos?", "¿Qué espera en suscripción?"];
}
function chatReinicia() {
  S.chat = []; $("#chatBody").innerHTML = "";
  const hola = { suscripcion: "Hola, soy Vigía. Pregúntame por la bandeja o por la propuesta que tengas abierta.", comercial: "Hola, soy Vigía. Conozco los negocios de tu radar y tus oportunidades. ¿A quién quieres visitar?", direccion: "Hola, soy Vigía. Te resumo el embudo comercial, la carga de suscripción y los cúmulos de la cartera." }[S.rol || "suscripcion"];
  msg("ia", hola); pintarChips();
}
function pintarChips() { $("#chatChips").innerHTML = sugerencias().map((t) => `<button>${t}</button>`).join(""); }

/* Contexto en texto para el modelo */
function contexto() {
  if (S.rol === "suscripcion") {
    const p = propActual(), l = propuestas().map((x) => `n.º ${x.id} | ${x.empresa} | ${x.actividad} | ${x.localidad} | ${eurC(x.capital)} | motor: ${x.motor} | IA: ${x.ia.rec} (${x.ia.confianza} %) | ${decisionDe(x.id) ? "decidida: " + decisionDe(x.id).decision : "pendiente"} | ${x.motivos.join("; ")}`).join("\n");
    return `Suscriptor: ${persona().nombre}.\nBandeja de propuestas:\n${l}` + (p ? `\n\nPROPUESTA ABIERTA n.º ${p.id}: ${p.empresa}, ${p.actividad}, ${p.direccion}, ${p.localidad}. Capital ${eur(p.capital)} (continente ${eur(p.continente)}, contenido ${eur(p.contenido)}, PB ${eur(p.pb)}). Prima ${eur(p.prima)}. Año ${p.anio}, ${p.superficie} m². Protecciones: ${[...p.prot].join(", ") || "ninguna"}. Panel sándwich: ${p.sandwich ? "sí" : "no"}. Fotovoltaica: ${p.fv ? "sí" : "no"}. Siniestralidad ${p.siniestralidad} % (${p.siniestros} siniestros). Colindantes: ${p.colindantes.map((c) => `${c.nombre} (${c.actividad}, ${c.dist} m, carga ${c.peligro})`).join("; ")}. Cúmulo 150 m: ${p.cumulo} M€. Bomberos a ${p.bomberosMin} min. Inundación: ${p.inundacion}. Informe mercantil: solvencia ${p.informe.mor}, ${p.informe.emp} empleados, facturación ${p.informe.fact} M€ (${p.informe.var} %), incidencias judiciales ${p.informe.jud}.\nRecomendación IA: ${p.ia.rec}. ${p.ia.resumen}\nCondiciones sugeridas: ${p.ia.condiciones.map((c) => c.texto).join(" ") || "ninguna"}\nPedir al mediador: ${p.ia.pedir.join(" ") || "nada"}\nAlertas: ${p.alertas.map((a) => a.tipo + ": " + a.texto).join(" ") || "ninguna"}` : "");
  }
  if (S.rol === "comercial") {
    const neg = S.negocios.slice(0, 70).map((n) => `${n.nombre} | ${n.tipo} | ${SECT[n.sector]?.label} | ${n.score.total} pts | ${NIVEL[n.score.nivel]}${n.competencia ? " | asegurado con otra compañía" : ""} | ${n.distancia ?? "?"} m`).join("\n");
    const leads = S.leads.map((l) => `${l.nombre} | ${ESTADOS.find((e) => e[0] === l.estado)?.[1]} | ${eur((l.potencialMes || 0) * 12)}/año | próxima acción ${l.proximaAccion || "-"} | ${l.nota || ""}`).join("\n");
    const news = [...(S.nz?.noticias || []), ...(S.nz?.demo || [])].slice(0, 12).map((n) => `[${n.demo ? "EJEMPLO inventado" : "REAL"}] ${n.titulo} | ${n.oportunidad}`).join("\n");
    return `Comercial: ${comercialNombre()} (${persona("comercial").cargo}), mediador de Allianz Seguros.\nProductos (primas orientativas de prueba): multirriesgo de empresa, responsabilidad civil, accidentes de convenio, ciberriesgo.\nNegocios en su radar (nombre | tipo | sector | puntuación | nivel | distancia):\n${neg || "ninguno todavía"}\nOportunidades:\n${leads || "ninguna"}\nNoticias de la zona:\n${news || "sin cargar"}`;
  }
  const cum = cumulos().slice(0, 6).map((g) => `${g.ciudad}: ${g.riesgos.length} riesgos, ${eurC(g.capital)}`).join("; ");
  return `Dirección: ${persona().nombre}.\nEquipo comercial (nombre | zona | visitas | embudo por visitar/visitado/interesado/propuesta/ganado | prima ganada/objetivo):\n${EQUIPO.map((e) => `${e.nombre} | ${e.zona} | ${e.visitas} | ${e.embudo.join("/")} | ${eur(e.prima)}/${eur(e.meta)}`).join("\n")}\nSuscripción: ${pendientes().length} propuestas pendientes de ${propuestas().length}; por recomendación IA: ${NIVELES.map((v) => `${v} ${pendientes().filter((p) => p.ia.rec === v).length}`).join(", ")}.\nCartera: ${cartera().length} riesgos, ${eurC(cartera().reduce((a, r) => a + r.prima, 0))} de prima, ${eurC(cartera().reduce((a, r) => a + r.capital, 0))} de capital.\nMayores cúmulos a 150 m: ${cum}.`;
}

/* Respuestas sin servidor: reglas sobre los mismos datos */
function responderLocal(t) {
  const q = t.toLowerCase(), lista = (l) => l.map((x) => `- ${x}`).join("\n");
  if (S.rol === "suscripcion") {
    const p = propActual(), pen = pendientes();
    if (p && /recom|hacer|por qu|opin|decid/.test(q)) return `Para **${p.empresa}** propongo **${VER[p.ia.rec].t.toLowerCase()}** (confianza del ${p.ia.confianza} %). ${p.ia.resumen}\n\nLo que más pesa:\n${lista(p.ia.razones.filter((r) => r.impacto !== "neutro").slice(0, 4).map((r) => `${r.titulo} (${FUENTE[r.fuente].toLowerCase()})`))}`;
    if (p && /pedir|mediador|agente|document/.test(q)) return p.ia.pedir.length ? `Al mediador de **${p.empresa}** le pediría:\n${lista(p.ia.pedir)}` : `No hace falta pedir nada más para **${p.empresa}**.`;
    if (p && /condici|franquic|límite|limite/.test(q)) return p.ia.condiciones.length ? `Condiciones para aceptar **${p.empresa}**:\n${lista(p.ia.condiciones.map((c) => `${COND_T[c.tipo]}: ${c.texto}`))}` : `**${p.empresa}** se puede aceptar sin condiciones adicionales.`;
    if (p && /colind|entorno|vecin/.test(q)) return `Alrededor de **${p.empresa}**:\n${lista(p.colindantes.map((c) => `${c.nombre}, ${c.actividad.toLowerCase()}, a ${c.dist || 0} m (carga ${c.peligro})`))}\nCúmulo de cartera en 150 m: ${String(p.cumulo).replace(".", ",")} M€. Bomberos a ${p.bomberosMin} minutos.`;
    if (/acept|rápid|rapid|fácil|facil/.test(q)) { const l = pen.filter((x) => x.ia.rec === "aceptar"); return l.length ? `Estas ${l.length} se pueden aceptar tal como llegan:\n${lista(l.map((x) => `**${x.empresa}** (${x.actividad.toLowerCase()}, ${eurC(x.capital)}) #/suscripcion/propuestas/${x.id}`))}` : "Ahora mismo no hay ninguna pendiente que la IA proponga aceptar sin condiciones."; }
    if (/arriesg|peligr|crític|critic|peor|rechaz/.test(q)) { const l = [...pen].sort(porCriticidad).slice(0, 5); return `Las más delicadas de la bandeja:\n${lista(l.map((x) => `**${x.empresa}**: ${VER[x.ia.rec].t.toLowerCase()}. ${x.motivos.slice(0, 2).join("; ")} #/suscripcion/propuestas/${x.id}`))}`; }
    if (/activ|resum|bandeja|cola/.test(q)) { const g = Object.entries(pen.reduce((a, x) => { (a[x.actividad] = a[x.actividad] || []).push(x); return a; }, {})); return `Hay ${pen.length} propuestas pendientes con ${eurC(pen.reduce((a, x) => a + x.capital, 0))} de capital:\n${lista(g.map(([k, l]) => `${k}: ${l.length} (${eurC(l.reduce((a, x) => a + x.capital, 0))})`))}`; }
    if (/alerta/.test(q)) { const a = alertas().filter((x) => x.estado !== "resuelta"); return `Hay ${a.length} alertas de cartera sin resolver, ${a.filter((x) => x.prioridad === "critica").length} críticas. La más reciente: ${a[0].titulo.toLowerCase()} en ${a[0].riesgo.nombre}.`; }
    return `Puedo ayudarte con la bandeja (${pen.length} pendientes) o con la propuesta abierta. Prueba con una de las preguntas de abajo.`;
  }
  if (S.rol === "comercial") {
    const top = S.negocios.filter((n) => n.score.nivel === "verde").slice(0, 5);
    if (/visit|hoy|mejor|encaj|top/.test(q)) return top.length ? `Empezaría por estos, que puntúan más alto y están cerca:\n${lista(top.map((n) => `**${n.nombre}** (${n.tipo}), ${n.score.total} puntos${n.distancia != null ? `, a ${n.distancia} m` : ""}`))}` : "Todavía no hay negocios en tu radar. Pulsa «Alrededor de mí» en el mapa y te digo por dónde empezar.";
    if (/oportunid|embudo|resum|venta/.test(q)) { const ab = S.leads.filter((l) => !["ganado", "perdido"].includes(l.estado)); return `Tienes ${S.leads.length} oportunidades, ${ab.length} abiertas, con ${eur(ab.reduce((a, l) => a + (l.potencialMes || 0) * 12, 0))} de prima anual en juego:\n${lista(ESTADOS.map(([k, v]) => `${v}: ${S.leads.filter((l) => l.estado === k).length}`))}`; }
    const sec = Object.entries({ salud: /cl[ií]nic|dent|m[eé]dic|farmac/, horeca: /restaur|bar|hostel|cafeter/, oficina: /oficin|despacho|asesor|gestor/, deporte: /gimnas|deport/, comercio: /tienda|comerci/, educacion: /academ|colegio|escuela/, industria: /taller|nave|almac|industri/ }).find(([, re]) => re.test(q));
    if (sec) { const pr = proponer(sec[0]); return `A un negocio de ${SECT[sec[0]].label.toLowerCase()} de tamaño típico le ofrecería:\n${lista(pr.lineas.map((l) => `${l.producto}: unos ${eur(l.importe)} al año`))}\nEn total, unos ${eur(pr.totalAnual)} al año (tarifas de prueba). Lo que más le preocupa suele ser ${SECT[sec[0]].gancho}.`; }
    return "Puedo decirte a quién visitar, resumir tus oportunidades o preparar qué ofrecer a un tipo de negocio. Prueba con una de las preguntas de abajo.";
  }
  if (/equipo|comercial|venta/.test(q)) return `El equipo este trimestre:\n${lista(EQUIPO.map((e) => `**${e.nombre}** (${e.zona}): ${e.visitas} visitas, ${e.embudo[4]} ganadas, ${eur(e.prima)} de ${eur(e.meta)} (${Math.round(e.prima / e.meta * 100)} %)`))}`;
  if (/c[uú]mul|acumul|concentr/.test(q)) return `Los mayores cúmulos a menos de 150 m:\n${lista(cumulos().slice(0, 5).map((g) => `${g.ciudad}: ${g.riesgos.length} riesgos, ${eurC(g.capital)}`))}`;
  return `En suscripción esperan ${pendientes().length} propuestas (${NIVELES.map((v) => `${pendientes().filter((p) => p.ia.rec === v).length} para ${VER[v].t.toLowerCase()}`).join(", ")}). La cartera suma ${eurC(cartera().reduce((a, r) => a + r.prima, 0))} de prima en ${cartera().length} riesgos.`;
}

$("#chatChips").onclick = (e) => { if (e.target.tagName === "BUTTON") { $("#chatIn").value = e.target.textContent; $("#chatForm").requestSubmit(); } };
$("#chatBtn").onclick = () => { const c = $("#chat"); c.classList.toggle("hidden"); if (!c.classList.contains("hidden")) { if (!S.chat.length) chatReinicia(); else pintarChips(); if (!esMovil()) $("#chatIn").focus(); } };
$("#chatClose").onclick = () => $("#chat").classList.add("hidden");
$("#chatBody").onclick = (e) => { if (e.target.closest("a[href^='#/']") && esMovil()) $("#chat").classList.add("hidden"); };
$("#chatForm").onsubmit = async (e) => {
  e.preventDefault();
  const t = $("#chatIn").value.trim(); if (!t) return; $("#chatIn").value = "";
  msg("yo", t); const d = msg("ia", "…"); d.classList.add("pensando");
  let texto;
  try {
    const r = await apiSeg("/chat", { mensajes: S.chat.slice(1, -1), rol: S.rol, contexto: contexto() }, () => null);
    texto = r?.texto || responderLocal(t);
  } catch { texto = responderLocal(t); }
  d.classList.remove("pensando"); d.innerHTML = md(texto); S.chat[S.chat.length - 1].texto = texto; $("#chatBody").scrollTop = 1e9;
  pintarChips();
};
