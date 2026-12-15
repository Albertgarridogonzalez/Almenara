"use strict";
/* Perfil de dirección: resumen de negocio y mapa de cúmulos. Cifras de prueba. */

alEntrar["d-resumen"] = () => {
  const ps = propuestas(), dec = decisiones(), pen = pendientes(), c = cartera();
  const decididas = ps.filter((p) => dec[p.id]);
  const acept = decididas.filter((p) => ["aceptar", "condicionar"].includes(dec[p.id].decision));
  const primaCartera = c.reduce((a, r) => a + r.prima, 0), capCartera = c.reduce((a, r) => a + r.capital, 0);
  const env = store.get("enviadas", []);
  const coinciden = decididas.filter((p) => dec[p.id].decision === p.ia.rec).length;
  const porMed = Object.entries(ps.reduce((a, p) => { const k = p.origen === "comercial" ? "Radar comercial" : p.mediador; (a[k] = a[k] || []).push(p); return a; }, {})).map(([k, l]) => [k, l.length, `${l.length} · ${eurC(l.reduce((s, p) => s + p.prima, 0))}`]).sort((a, b) => b[1] - a[1]);
  const porAct = Object.entries(c.reduce((a, r) => { a[r.actividad] = (a[r.actividad] || 0) + r.prima; return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([k, v]) => [k, v, eurC(v)]);
  const etapas = ["Por visitar", "Visitado", "Interesado", "Propuesta", "Ganado"];
  const cum = cumulos();
  $("#v-d-resumen").innerHTML = `<div class="wrap wide">
    <header class="vhead"><h1>Resumen de negocio</h1><p class="lead-txt">Lo que entra por el radar de los comerciales, lo que espera en suscripción y cómo queda la cartera. <span class="badge">cifras de prueba</span></p></header>
    <div class="kpis">
      <div class="kpi"><b>${eurC(primaCartera)}</b><small>de prima en cartera, ${c.length} riesgos</small></div>
      <div class="kpi"><b>${eurC(capCartera)}</b><small>de capital asegurado</small></div>
      <div class="kpi"><b>${pen.length}</b><small>propuestas esperando decisión</small></div>
      <div class="kpi"><b>${decididas.length ? Math.round(acept.length / decididas.length * 100) : 0} %</b><small>de las decididas se aceptan</small></div>
    </div>
    <div class="grid2">
      <div class="card span2"><h3>Equipo comercial este trimestre</h3>
        <div class="tablaW"><table class="tabla"><thead><tr><th>Comercial</th><th class="n">Visitas</th>${etapas.map((e) => `<th class="n">${e}</th>`).join("")}<th>Prima ganada sobre objetivo</th></tr></thead>
        <tbody>${EQUIPO.map((e) => `<tr><td><b>${esc(e.nombre)}</b><small>${esc(e.zona)}</small></td><td class="n">${e.visitas}</td>${e.embudo.map((x) => `<td class="n">${x}</td>`).join("")}<td><div class="medidor"><i style="width:${Math.min(100, e.prima / e.meta * 100)}%;background:${e.prima / e.meta >= 0.8 ? SEM.verde : e.prima / e.meta >= 0.55 ? SEM.ambar : SEM.rojo}"></i></div><small>${eur(e.prima)} de ${eur(e.meta)}</small></td></tr>`).join("")}</tbody></table></div></div>
      <div class="card"><h3>Del radar a suscripción</h3>
        <p class="grande">${env.length} <small>propuesta${env.length === 1 ? "" : "s"} enviada${env.length === 1 ? "" : "s"} desde el radar en este navegador</small></p>
        ${env.length ? `<ul class="envL">${env.slice(0, 5).map((e) => { const d = decisionDe(e.id); return `<li><span><b>${esc(e.emp)}</b><small class="muted">${esc(e.comercial)} · ${haceTxt(e.enviada)}</small></span>${d ? chipVer(d.decision) : `<span class="badge">Sin decidir</span>`}</li>`; }).join("")}</ul>` : `<p class="muted">Entra como comercial, abre un negocio del radar y envíalo a suscripción: aparecerá aquí y en la bandeja del suscriptor.</p>`}</div>
      <div class="card"><h3>Pendientes en suscripción, según propone la IA</h3>
        ${barras(NIVELES.map((v) => [VER[v].t, pen.filter((p) => p.ia.rec === v).length]), "var(--azul)")}
        <p class="muted">${decididas.length} decisiones registradas; ${coinciden} coinciden con la IA.</p></div>
      <div class="card"><h3>Propuestas por mediador</h3>${barras(porMed, "var(--azul-2)")}</div>
      <div class="card"><h3>Prima de cartera por actividad</h3>${barras(porAct, "var(--azul-2)")}</div>
      <div class="card span2"><h3>Mayores cúmulos a menos de 150 m</h3>
        <ul class="hoy">${cum.slice(0, 5).map((g, i) => `<li><a href="#/direccion/cumulos/${i}"><span class="prio p-${g.capital > 15e6 ? "rojo" : g.capital > 8e6 ? "ambar" : "gris"}">${eurC(g.capital)}</span><span class="hoyTxt"><b>${g.riesgos.length} riesgos en ${esc(g.ciudad)}</b><small>${g.riesgos.map((r) => esc(r.nombre)).join(", ")}</small></span></a></li>`).join("")}</ul></div>
    </div></div>`;
};

let mapCum, capaCum, circCum = [];
alEntrar["d-cumulos"] = (sel) => {
  if (!mapCum) { mapCum = baseMap("mapCum", 6, [40.3, -2.2]); capaCum = L.layerGroup().addTo(mapCum); }
  setTimeout(() => mapCum.invalidateSize(), 60);
  const cum = cumulos(), c = cartera();
  capaCum.clearLayers(); circCum = [];
  c.forEach((r) => L.circleMarker([r.lat, r.lon], { radius: 4, color: "#fff", weight: 1, fillColor: SEM[r.sem], fillOpacity: 0.9 }).bindTooltip(`${esc(r.nombre)} · ${eurC(r.capital)}`).addTo(capaCum));
  cum.forEach((g, i) => { circCum[i] = L.circle([g.lat, g.lon], { radius: 150, color: g.capital > 15e6 ? SEM.rojo : g.capital > 8e6 ? SEM.ambar : "#003781", weight: 2, fillOpacity: 0.14 }).bindPopup(`<div class="pop"><b>${eurC(g.capital)} en 150 m</b><small>${g.riesgos.length} riesgos · ${esc(g.ciudad)}</small>${g.riesgos.map((r) => `<div class="kv"><span>${esc(r.nombre)}</span><span>${eurC(r.capital)}</span></div>`).join("")}</div>`, { maxWidth: 270 }).addTo(capaCum); });
  mapCum.fitBounds(L.latLngBounds(c.map((r) => [r.lat, r.lon])).pad(0.08));
  $("#cumSide").innerHTML = `<h2>Cúmulos de capital</h2><p class="muted">Grupos de riesgos de la cartera a menos de 150 m entre sí: un mismo incendio puede alcanzarlos a todos. <span class="badge">datos de prueba</span></p>
    <ul class="carLista">${cum.map((g, i) => `<li><button data-i="${i}">${punto(g.capital > 15e6 ? "rojo" : g.capital > 8e6 ? "ambar" : "#003781")}<span><b>${g.riesgos.length} riesgos en ${esc(g.ciudad)}</b><small>${g.riesgos.map((r) => esc(r.nombre)).join(", ")}</small></span><span class="vd">${eurC(g.capital)}</span></button></li>`).join("")}</ul>`;
  const ver = (i) => { const g = cum[i]; if (!g) return; mapCum.flyTo([g.lat, g.lon], 16, { duration: 0.7 }); setTimeout(() => circCum[i].openPopup(), 760); };
  $("#cumSide .carLista").onclick = (e) => { const b = e.target.closest("[data-i]"); if (b) ver(+b.dataset.i); };
  if (sel != null) setTimeout(() => ver(+sel), 200);
};
