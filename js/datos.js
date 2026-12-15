"use strict";
/* Datos de prueba de suscripción (empresas ficticias) y motor de reglas de apetito.
   Nada de esto son pólizas ni clientes reales. */

const VER = {
  aceptar: { t: "Aceptar", c: "verde", d: "Dentro de apetito, sin condiciones" },
  condicionar: { t: "Condicionar", c: "ambar", d: "Aceptable con condiciones o documentación" },
  revisar: { t: "Revisar", c: "azul", d: "Necesita el análisis del suscriptor" },
  rechazar: { t: "Rechazar", c: "rojo", d: "Fuera de apetito" },
};
const NIVELES = ["aceptar", "condicionar", "revisar", "rechazar"];
const PROT = { extintores: "Extintores", bies: "Bocas de incendio (BIE)", deteccion: "Detección automática", rociadores: "Rociadores", hidrantes: "Hidrantes", alarma: "Alarma de robo", vigilancia: "Vigilancia", plan: "Plan de emergencia" };
const FUENTE = { poliza: "Solicitud", catalogo: "Catálogo de apetito", cartera: "Cartera", informe: "Informe mercantil", entorno: "Entorno", aerea: "Vista aérea", web: "Web" };

// Catálogo de actividades: apetito base, carga de fuego y tasa orientativa (‰ sobre capital)
const ACT = {
  oficina: { n: "Oficinas y despachos", ap: "verde", carga: "baja", tasa: 0.9, peligros: ["Daños por agua", "Robo de equipos informáticos"] },
  clinica: { n: "Clínica y consulta sanitaria", ap: "verde", carga: "baja", tasa: 1.1, peligros: ["Daños eléctricos en equipos", "Responsabilidad civil profesional"] },
  academia: { n: "Academia y centro de formación", ap: "verde", carga: "baja", tasa: 1.0, peligros: ["Afluencia de público", "Daños por agua"] },
  farmacia: { n: "Farmacia y ortopedia", ap: "verde", carga: "baja", tasa: 1.3, peligros: ["Robo", "Deterioro de mercancía refrigerada"] },
  comercio: { n: "Comercio minorista", ap: "verde", carga: "baja", tasa: 1.4, peligros: ["Robo y hurto", "Daños por agua", "Rotura de lunas"] },
  servicios: { n: "Servicios con atención al público", ap: "verde", carga: "baja", tasa: 1.2, peligros: ["Afluencia de público", "Daños por agua"] },
  gimnasio: { n: "Gimnasio y centro deportivo", ap: "verde", carga: "baja", tasa: 1.5, peligros: ["Lesiones de usuarios", "Daños por agua en vestuarios", "Saunas y cuadros eléctricos"] },
  taller: { n: "Taller de reparación de vehículos", ap: "ambar", carga: "media", tasa: 2.4, peligros: ["Líquidos inflamables", "Trabajos de soldadura", "Vehículos de terceros en custodia"] },
  grafica: { n: "Artes gráficas e imprenta", ap: "ambar", carga: "media", tasa: 2.8, peligros: ["Papel y cartón almacenados", "Tintas y disolventes"] },
  logistica: { n: "Almacén y operador logístico", ap: "ambar", carga: "media", tasa: 2.2, peligros: ["Almacenamiento en altura", "Carga de baterías de carretillas", "Mercancía de terceros"] },
  restaurante: { n: "Restaurante con cocina", ap: "ambar", carga: "media", tasa: 3.1, peligros: ["Campana y conducto de extracción", "Freidoras", "Afluencia de público"] },
  hotel: { n: "Hotel", ap: "ambar", carga: "media", tasa: 1.9, peligros: ["Ocupación nocturna", "Cocina industrial", "Lavandería"] },
  textil: { n: "Acabados textiles", ap: "ambar", carga: "alta", tasa: 3.6, peligros: ["Fibras y borra", "Secaderos y ramas", "Almacén de tejido"] },
  carnica: { n: "Industria cárnica con cámaras frigoríficas", ap: "ambar", carga: "media", tasa: 3.0, peligros: ["Panel sándwich en cámaras", "Amoniaco de refrigeración", "Pérdida de frío"] },
  carpinteria: { n: "Carpintería y fabricación de muebles", ap: "ambar", carga: "alta", tasa: 4.4, peligros: ["Serrín y polvo de madera", "Barnices", "Acopio de tablero"] },
  pinturas: { n: "Almacén de pinturas y disolventes", ap: "rojo", carga: "alta", tasa: 5.2, peligros: ["Líquidos inflamables a granel", "Atmósferas explosivas", "Derrames"] },
  reciclaje: { n: "Reciclaje de plásticos", ap: "rojo", carga: "alta", tasa: 6.8, peligros: ["Acopios exteriores de plástico", "Trituradoras", "Incendios de larga duración"] },
};

// Empresas ficticias. cap = [continente, contenido, pérdida de beneficios] en miles de euros
const SEMILLAS = [
  { id: 24817, emp: "Gráficas Albor, S.L.", act: "grafica", dir: "C/ de la Estaño, 14 · P.I. Cobo Calleja", loc: "Fuenlabrada", prov: "Madrid", ll: [40.2647, -3.7669], tipo: "Alta nueva", med: "Correduría Castilla Riesgos", cap: [2100, 1700, 400], anio: 1998, sup: 2400, prot: "extintores,bies,alarma,plan", sin: [58, 1], inf: { emp: 31, fact: 3.9, var: 4, mor: "B", jud: 0 }, col: [["Almacén de palés y embalajes", "Madera y cartón", 9, "alta"], ["Distribuidor de menaje", "Comercio mayorista", 14, "media"]], cum: 6.2, bom: [3.1, 7], inu: "bajo", fecha: -1, sol: 1 },
  { id: 24809, emp: "Clínica Dental Arce", act: "clinica", dir: "C/ de Santa Engracia, 108", loc: "Madrid", prov: "Madrid", ll: [40.4398, -3.6995], tipo: "Alta nueva", med: "Agencia Chamberí", cap: [260, 540, 120], anio: 1972, sup: 210, prot: "extintores,deteccion,alarma,plan", sin: [0, 0], inf: { emp: 9, fact: 0.7, var: 9, mor: "A", jud: 0 }, col: [["Cafetería", "Hostelería sin cocina de humos", 6, "baja"]], cum: 1.1, bom: [1.2, 4], inu: "bajo", fecha: -1, sol: 1 },
  { id: 24796, emp: "Logística Jarama 2000, S.A.", act: "logistica", dir: "Av. de la Industria, 37", loc: "Coslada", prov: "Madrid", ll: [40.4262, -3.5326], tipo: "Renovación", med: "Correduría Castilla Riesgos", cap: [6900, 4600, 1300], anio: 2006, sup: 11800, prot: "extintores,bies,deteccion,hidrantes,alarma,vigilancia,plan", sand: 1, fv: 1, sin: [74, 3], inf: { emp: 86, fact: 14.2, var: -6, mor: "B", jud: 0 }, col: [["Plataforma de paquetería", "Logística", 12, "media"], ["Almacén de neumáticos", "Caucho", 18, "alta"]], cum: 21.4, bom: [2.4, 6], inu: "medio", fecha: -2, sol: 4,
    ia: { rec: "revisar", conf: 46, res: "El motor condiciona, pero la combinación de panel sándwich, cubierta fotovoltaica y un almacén de neumáticos a 18 m pide verla con calma antes de renovar: la exposición supera los 12 M€ y la siniestralidad va al alza.", dis: "Paso de condicionar a revisar porque el cúmulo a 150 m (21,4 M€) y el colindante de caucho no estaban en la renovación anterior." } },
  { id: 24788, emp: "La Brasa de Lola", act: "restaurante", dir: "C/ del Ave María, 22", loc: "Madrid", prov: "Madrid", ll: [40.4102, -3.7008], tipo: "Alta nueva", med: "Agencia Lavapiés Centro", cap: [180, 310, 90], anio: 1931, sup: 160, prot: "extintores,alarma", sin: [0, 0], inf: { emp: 8, fact: 0.5, var: 12, mor: "C", jud: 0 }, col: [["Viviendas en plantas superiores", "Residencial", 0, "baja"], ["Bazar", "Comercio", 4, "media"]], cum: 0.6, bom: [0.9, 4], inu: "bajo", fecha: -3, sol: 1 },
  { id: 24775, emp: "Nexo Formación", act: "academia", dir: "C/ de Bravo Murillo, 251", loc: "Madrid", prov: "Madrid", ll: [40.4605, -3.699], tipo: "Recotización", med: "Agencia Tetuán", cap: [150, 230, 70], anio: 1984, sup: 340, prot: "extintores,bies,deteccion,alarma,plan", sin: [22, 1], inf: { emp: 14, fact: 0.6, var: 2, mor: "A", jud: 0 }, col: [["Gimnasio", "Deporte", 0, "baja"]], cum: 0.9, bom: [1.6, 5], inu: "bajo", fecha: -4, sol: 2 },
  { id: 24761, emp: "Reciclatges Vallès Plàstic, S.L.", act: "reciclaje", dir: "C/ de Venus, 60 · P.I. Santa Margarida", loc: "Terrassa", prov: "Barcelona", ll: [41.5446, 2.0338], tipo: "Alta nueva", med: "Corredoria Egara", cap: [3100, 3600, 800], anio: 1991, sup: 5200, prot: "extintores,bies", sand: 1, sin: [0, 0], inf: { emp: 24, fact: 4.1, var: -31, mor: "D", jud: 2 }, col: [["Fábrica de embalaje de cartón", "Papel y cartón", 7, "alta"], ["Taller de calderería", "Metal", 15, "media"]], cum: 9.8, bom: [4.6, 11], inu: "medio", fecha: -1, sol: 1 },
  { id: 24754, emp: "Fusteria Montcada", act: "carpinteria", dir: "C/ del Molí d'en Bisbe, 9", loc: "Montcada i Reixac", prov: "Barcelona", ll: [41.4872, 2.1881], tipo: "Suplemento", med: "Corredoria Egara", cap: [900, 950, 250], anio: 1979, sup: 1350, prot: "extintores,bies,deteccion,alarma", sin: [112, 2], inf: { emp: 17, fact: 1.8, var: -3, mor: "B", jud: 0 }, col: [["Taller de tapicería", "Textil y espumas", 3, "alta"]], cum: 2.4, bom: [3.8, 9], inu: "alto", fecha: -5, sol: 3 },
  { id: 24743, emp: "Tèxtil Besòs Acabats, S.A.", act: "textil", dir: "Ctra. de Barcelona, 190", loc: "Sabadell", prov: "Barcelona", ll: [41.5311, 2.1139], tipo: "Renovación", med: "Mediación Vallès", cap: [2900, 2200, 500], anio: 1968, sup: 6900, prot: "extintores,bies,deteccion,rociadores,hidrantes,alarma,vigilancia,plan", sin: [41, 2], inf: { emp: 62, fact: 7.3, var: 1, mor: "A", jud: 0 }, col: [["Nave de logística textil", "Logística", 22, "media"]], cum: 8.1, bom: [2.2, 6], inu: "medio", fecha: -6, sol: 5,
    ia: { rec: "aceptar", conf: 78, res: "La actividad tiene carga de fuego alta, pero los rociadores y los hidrantes están probados y la siniestralidad lleva tres años contenida. Propongo aceptar manteniendo la franquicia de la póliza vigente.", dis: "Mejoro la propuesta del motor (condicionar) porque las ocho protecciones están evidenciadas y no hay colindantes a menos de 20 m." } },
  { id: 24739, emp: "Farmàcia Ortopèdia Travessera", act: "farmacia", dir: "Travessera de Gràcia, 187", loc: "Barcelona", prov: "Barcelona", ll: [41.4029, 2.1587], tipo: "Alta nueva", med: "Agència Gràcia", cap: [190, 420, 100], anio: 1958, sup: 140, prot: "extintores,deteccion,alarma,plan", sin: [0, 0], inf: { emp: 7, fact: 1.1, var: 5, mor: "A", jud: 0 }, col: [["Panadería con obrador", "Alimentación", 5, "media"]], cum: 0.8, bom: [1.1, 4], inu: "bajo", fecha: -2, sol: 1 },
  { id: 24722, emp: "Hotel Moll de la Fusta", act: "hotel", dir: "Pg. de Colom, 12", loc: "Barcelona", prov: "Barcelona", ll: [41.3796, 2.1797], tipo: "Renovación", med: "Mediación Vallès", cap: [6200, 2300, 900], anio: 1926, sup: 4100, prot: "extintores,bies,deteccion,alarma,vigilancia,plan", sin: [83, 4], inf: { emp: 48, fact: 5.2, var: 7, mor: "B", jud: 0 }, col: [["Restaurante con cocina de humos", "Hostelería", 0, "media"], ["Edificio de oficinas", "Oficinas", 0, "baja"]], cum: 14.6, bom: [1.4, 5], inu: "alto", fecha: -7, sol: 3 },
  { id: 24716, emp: "Pinturas y Disolventes Turia, S.L.", act: "pinturas", dir: "C/ Ciudad de Sevilla, 41 · P.I. Fuente del Jarro", loc: "Paterna", prov: "Valencia", ll: [39.5196, -0.4577], tipo: "Alta nueva", med: "Correduría Levante", cap: [2400, 3100, 800], anio: 2001, sup: 3800, prot: "extintores,bies,deteccion,hidrantes,alarma,plan", sin: [0, 0], inf: { emp: 22, fact: 5.6, var: 3, mor: "B", jud: 0 }, col: [["Fabricante de envases metálicos", "Metal", 11, "media"]], cum: 4.9, bom: [2.9, 8], inu: "bajo", fecha: -3, sol: 2,
    ia: { rec: "revisar", conf: 52, res: "La actividad está fuera de apetito por catálogo. Aun así el almacén es reciente, tiene cubetos de retención según la solicitud y seis de las ocho protecciones; puede merecer una visita de inspección antes de cerrar la puerta.", dis: "El motor rechaza por actividad. Propongo revisar: una inspección puede confirmar la sectorización y el almacén de inflamables." } },
  { id: 24702, emp: "Cárnicas Albufera, S.A.", act: "carnica", dir: "Camí de l'Alter, 5 · P.I. de Silla", loc: "Silla", prov: "Valencia", ll: [39.3661, -0.4189], tipo: "Renovación", med: "Correduría Levante", cap: [8100, 4700, 1400], anio: 2003, sup: 9400, prot: "extintores,bies,deteccion,hidrantes,alarma,plan", sand: 1, fv: 1, sin: [64, 2], inf: { emp: 110, fact: 21.5, var: 8, mor: "A", jud: 0 }, col: [["Almacén de frutas y hortalizas", "Alimentación", 16, "media"]], cum: 17.3, bom: [3.4, 9], inu: "alto", fecha: -8, sol: 4 },
  { id: 24695, emp: "Talleres Benimaclet", act: "taller", dir: "C/ de Emilio Baró, 63", loc: "València", prov: "Valencia", ll: [39.4874, -0.3604], tipo: "Alta nueva", med: "Agencia Benimaclet", cap: [240, 380, 110], anio: 1976, sup: 420, prot: "extintores,alarma,plan", sin: [0, 0], inf: { emp: 6, fact: 0.4, var: -2, mor: "B", jud: 0 }, col: [["Garaje comunitario", "Aparcamiento", 0, "media"], ["Viviendas en plantas superiores", "Residencial", 0, "baja"]], cum: 0.7, bom: [1.9, 6], inu: "medio", fecha: -4, sol: 1 },
  { id: 24688, emp: "Ágora Consultores", act: "oficina", dir: "C/ de Colón, 60", loc: "València", prov: "Valencia", ll: [39.4697, -0.3713], tipo: "Recotización", med: "Agencia Benimaclet", cap: [420, 610, 180], anio: 1995, sup: 780, prot: "extintores,bies,deteccion,alarma,vigilancia,plan", sin: [12, 1], inf: { emp: 44, fact: 3.2, var: 11, mor: "A", jud: 0 }, col: [["Tienda de moda", "Comercio", 0, "baja"]], cum: 3.3, bom: [0.8, 4], inu: "bajo", fecha: -9, sol: 2 },
];
// Decisiones ya registradas en la demo (para que haya trazabilidad desde el primer día)
const DECISIONES_DEMO = {
  24688: { decision: "aceptar", motivo: "", por: "Marta Rubio", dias: 7 },
  24775: { decision: "aceptar", motivo: "", por: "Diego Salas", dias: 3 },
  24754: { decision: "rechazar", motivo: "Siniestralidad del 112 % y tapicería colindante a 3 m: no renuevo el suplemento sin sectorizar.", por: "Marta Rubio", dias: 4 },
  24722: { decision: "condicionar", motivo: "Franquicia de 6.000 € en daños por agua y revisión de la campana del restaurante colindante.", por: "Diego Salas", dias: 5 },
};

function fechaRel(d) { return new Date(Date.now() + d * 864e5).toISOString().slice(0, 10); }

/* ── Motor de reglas ──────────────────────────────────────────────── */
const minus = (t) => t.toLowerCase().replace(/ m€/g, " M€").replace(/ m²/g, " m²");
function construir(s) {
  const a = ACT[s.act], prot = new Set(String(s.prot || "").split(",").filter(Boolean));
  const [cont, conten, pb] = s.cap.map((x) => x * 1000), capital = cont + conten + pb;
  const basicas = ["extintores", "bies", "deteccion"].filter((k) => !prot.has(k));
  const grande = s.sup >= 500;
  const colAlta = (s.col || []).filter((c) => c[3] === "alta" && c[2] < 20);
  const motivos = [];
  let nivel = { verde: 0, ambar: 1, rojo: 3 }[a.ap], esc = 0;
  if (a.ap === "rojo") motivos.push("Actividad fuera de apetito por catálogo");
  if (grande && basicas.length === 3) { esc += 2; motivos.push("Sin extintores, BIE ni detección automática"); }
  else if (grande && basicas.length) { esc += 1; motivos.push("Protecciones incompletas: falta " + basicas.map((k) => PROT[k].toLowerCase()).join(" y ")); }
  else if (!grande && !prot.has("extintores")) { esc += 1; motivos.push("Sin extintores"); }
  if (s.sand) { esc += 1; motivos.push("Panel sándwich en cerramientos o cubierta"); }
  if (capital > 10e6) { esc += 1; motivos.push(`Exposición de ${eurC(capital)}, por encima de 10 M€`); }
  nivel = Math.min(3, nivel + Math.min(esc, 2));
  if (s.sin[0] > 100) { nivel = Math.min(3, nivel + 1); motivos.push(`Siniestralidad del ${s.sin[0]} % sobre primas`); }
  else if (s.sin[0] > 70) { nivel = Math.max(nivel, 1); motivos.push(`Siniestralidad del ${s.sin[0]} % sobre primas`); }
  if (colAlta.length) { nivel = Math.max(nivel, 1); motivos.push(`Colindante de alta carga de fuego a ${colAlta[0][2]} m`); }
  if (!motivos.length) motivos.push("Actividad en apetito y protecciones suficientes para su tamaño");
  const motor = NIVELES[nivel];
  const semProp = nivel === 0 ? "verde" : nivel === 1 ? "ambar" : "rojo";
  const prima = Math.round(capital * a.tasa / 1000 * (s.sand ? 1.15 : 1) / 10) * 10;

  // Razones con su fuente
  const R = [];
  const r = (titulo, detalle, fuente, impacto) => R.push({ titulo, detalle, fuente, impacto });
  r(a.ap === "verde" ? "Actividad dentro de apetito" : a.ap === "ambar" ? "Actividad admitida con condiciones" : "Actividad fuera de apetito", `«${a.n}» figura en el catálogo con apetito ${a.ap === "verde" ? "favorable" : a.ap === "ambar" ? "condicionado" : "desfavorable"} y carga de fuego ${a.carga}. Peligros propios: ${a.peligros.join(", ").toLowerCase()}.`, "catalogo", a.ap === "verde" ? "favorable" : a.ap === "ambar" ? "neutro" : "desfavorable");
  r(`${prot.size} de 8 protecciones declaradas`, basicas.length ? `Faltan ${basicas.map((k) => PROT[k].toLowerCase()).join(", ")}. Declaradas: ${[...prot].map((k) => PROT[k].toLowerCase()).join(", ")}.` : `Declaradas: ${[...prot].map((k) => PROT[k].toLowerCase()).join(", ")}.`, "poliza", prot.size >= 6 ? "favorable" : basicas.length && grande ? "desfavorable" : "neutro");
  if (s.sand) r("Panel sándwich sin Euroclase acreditada", "La solicitud declara panel sándwich y la vista aérea lo confirma en cubierta. Sin la Euroclase del núcleo no se puede descartar que sea combustible.", "aerea", "desfavorable");
  if (s.fv) r("Cubierta con placas fotovoltaicas", "Se aprecian placas en buena parte de la cubierta. Añaden un foco de ignición y dificultan la intervención de bomberos.", "aerea", "desfavorable");
  if (capital > 5e6) r(`Capital de ${eurC(capital)}`, `Continente ${eurC(cont)}, contenido ${eurC(conten)} y pérdida de beneficios ${eurC(pb)}.${capital > 10e6 ? " Supera el umbral de exposición de 10 M€." : ""}`, "poliza", capital > 10e6 ? "desfavorable" : "neutro");
  if (s.sin[1]) r(`Siniestralidad del ${s.sin[0]} %`, `${s.sin[1]} siniestro${s.sin[1] > 1 ? "s" : ""} en los últimos 48 meses.`, "cartera", s.sin[0] > 70 ? "desfavorable" : "neutro");
  else if (s.tipo !== "Alta nueva") r("Sin siniestros en 48 meses", "La póliza vigente no registra siniestros.", "cartera", "favorable");
  (s.col || []).forEach((c) => { if (c[3] !== "baja") r(`${c[0]} a ${c[2] ? c[2] + " m" : "pared con pared"}`, `Actividad vecina: ${c[1].toLowerCase()}. Carga de fuego ${c[3]}${c[2] < 20 ? "; por distancia cuenta como colindante" : ""}.`, "entorno", c[3] === "alta" ? "desfavorable" : "neutro"); });
  if (s.cum > 5) r(`Cúmulo de ${String(s.cum).replace(".", ",")} M€ en 150 m`, "Suma del capital ya asegurado en la cartera a menos de 150 m de este riesgo.", "cartera", s.cum > 15 ? "desfavorable" : "neutro");
  r(`Solvencia ${s.inf.mor} y ${s.inf.emp} empleados`, `Factura ${String(s.inf.fact).replace(".", ",")} M€ (${s.inf.var >= 0 ? "+" : ""}${s.inf.var} % respecto al año anterior).${s.inf.jud ? ` Constan ${s.inf.jud} incidencias judiciales.` : " Sin incidencias judiciales."}`, "informe", s.inf.jud || s.inf.var <= -30 ? "desfavorable" : "AB".includes(s.inf.mor) ? "favorable" : "neutro");
  r(`Bomberos a ${String(s.bom[0]).replace(".", ",")} km`, `Tiempo de respuesta estimado de ${s.bom[1]} minutos. Riesgo de inundación ${s.inu}.`, "entorno", s.bom[1] <= 6 && s.inu !== "alto" ? "favorable" : s.bom[1] > 9 || s.inu === "alto" ? "desfavorable" : "neutro");

  // Condiciones y lo que hay que pedir
  const C = [], P = [];
  if (s.sand) { C.push({ tipo: "documentacion", texto: "Certificado de Euroclase del panel sándwich (núcleo y revestimiento)." }); P.push("Ficha técnica o certificado de Euroclase del panel sándwich."); }
  if (s.fv) { C.push({ tipo: "documentacion", texto: "Boletín de la instalación fotovoltaica y contrato de mantenimiento con termografía anual." }); P.push("Boletín y contrato de mantenimiento de la instalación fotovoltaica."); }
  if (grande && !prot.has("deteccion")) C.push({ tipo: "medida", texto: "Instalar detección automática de incendios conectada a central receptora en un plazo de 6 meses." });
  if (grande && !prot.has("bies")) C.push({ tipo: "medida", texto: "Dotar la nave de bocas de incendio equipadas conforme al reglamento." });
  if (s.act === "restaurante") { C.push({ tipo: "medida", texto: "Extinción automática en campana y limpieza semestral del conducto de extracción con certificado." }); P.push("Último certificado de limpieza del conducto de extracción."); }
  if (s.sin[0] > 70) C.push({ tipo: "franquicia", texto: `Franquicia general de ${eur(capital > 5e6 ? 6000 : 1500)} por siniestro.` });
  if (capital > 10e6) C.push({ tipo: "lmi", texto: `Límite máximo de indemnización de ${eurC(Math.round(capital * 0.7 / 1e5) * 1e5)} para incendio y pérdida de beneficios.` });
  if (colAlta.length) { C.push({ tipo: "medida", texto: `Acreditar muro cortafuegos o separación suficiente respecto a «${colAlta[0][0]}».` }); P.push(`Fotografías de la medianera con «${colAlta[0][0]}».`); }
  if (s.inu === "alto") C.push({ tipo: "franquicia", texto: "Franquicia del 10 % del siniestro en daños por agua e inundación, con mínimo de 3.000 €." });
  if (basicas.length && grande) P.push("Certificado de mantenimiento de las instalaciones de protección contra incendios.");
  if (s.inf.jud) P.push("Aclaración de las incidencias judiciales que constan en el informe mercantil.");
  if (s.tipo === "Alta nueva") P.push("Historial de siniestros de los últimos cinco años con la aseguradora anterior.");

  // Alertas a revisar
  const A = [];
  if (s.sand) A.push({ crit: 1, tipo: "Materiales de la nave", texto: "Panel sándwich sin Euroclase acreditada." });
  colAlta.forEach((c) => A.push({ crit: 1, tipo: "Colindante peligroso", texto: `${c[0]} (${c[1].toLowerCase()}) a ${c[2]} m.` }));
  if (s.inf.jud) A.push({ crit: 1, tipo: "Informe mercantil", texto: `${s.inf.jud} incidencias judiciales del tomador.` });
  if (s.inf.var <= -30) A.push({ crit: 1, tipo: "Informe mercantil", texto: `La facturación cae un ${-s.inf.var} %.` });
  if (s.anio < 1980 && ["carpinteria", "textil", "taller", "reciclaje"].includes(s.act)) A.push({ crit: 1, tipo: "Posible fibrocemento", texto: `Nave de ${s.anio}: comprobar si la cubierta es de fibrocemento con amianto.` });
  (s.col || []).filter((c) => c[3] === "media" && c[2] < 20).forEach((c) => A.push({ crit: 0, tipo: "Colindante combustible", texto: `${c[0]} a ${c[2] ? c[2] + " m" : "pared con pared"}.` }));
  if (s.fv) A.push({ crit: 0, tipo: "Fotovoltaica", texto: "Placas en cubierta no recogidas en la póliza vigente." });
  if (s.cum > 15) A.push({ crit: 0, tipo: "Cúmulo", texto: `${String(s.cum).replace(".", ",")} M€ asegurados a menos de 150 m.` });
  if (s.inu === "alto") A.push({ crit: 0, tipo: "Inundación", texto: "Zona con riesgo alto de inundación pluvial." });

  const criticas = A.filter((x) => x.crit).length;
  const confAuto = Math.max(22, Math.min(94, 88 - criticas * 11 - (A.length - criticas) * 4 - (s.tipo === "Alta nueva" ? 5 : 0)));
  const rec = s.ia?.rec || motor;
  const resumenAuto = motor === "aceptar" ? `Riesgo en apetito, con ${prot.size} de 8 protecciones y sin colindantes que preocupen. Se puede aceptar tal como llega.`
    : motor === "condicionar" ? `Aceptable si se cumplen ${C.length} condicion${C.length === 1 ? "" : "es"}: ${minus(motivos.slice(0, 2).join(" y "))}.`
    : motor === "revisar" ? `Necesita análisis antes de cotizar: ${minus(motivos.slice(0, 3).join("; "))}.`
    : `Fuera de apetito: ${minus(motivos.slice(0, 3).join("; "))}.`;

  // Historial de solicitudes del mismo riesgo
  const H = [];
  for (let i = 0; i < s.sol; i++) {
    const ult = i === 0, f = fechaRel(s.fecha - i * 190 - (i ? 20 : 0));
    const cambios = [];
    if (i < s.sol - 1) {
      cambios.push(["Capital asegurado", eurC(capital * (1 - 0.06 * (i + 1))), eurC(capital * (1 - 0.06 * i))]);
      if (i === 0 && s.fv) cambios.push(["Fotovoltaica", "No", "Sí"]);
      if (i === 0 && s.sin[0] > 60) cambios.push(["Siniestralidad", `${Math.max(0, s.sin[0] - 27)} %`, `${s.sin[0]} %`]);
      if (i === 1 && s.sand) cambios.push(["Panel sándwich", "No declarado", "Declarado"]);
    }
    H.push({ id: s.id - i * 311 - (i ? 87 : 0), fecha: f, tipo: ult ? s.tipo : i === s.sol - 1 ? "Alta nueva" : ["Renovación", "Suplemento", "Recotización"][i % 3], capital: capital * (1 - 0.06 * i), actual: ult, cambios, sem: ult ? semProp : i === s.sol - 1 ? a.ap : semProp });
  }

  return {
    id: s.id, empresa: s.emp, act: s.act, actividad: a.n, direccion: s.dir, localidad: s.loc, provincia: s.prov, lat: s.ll[0], lon: s.ll[1],
    tipo: s.tipo, mediador: s.med, fecha: fechaRel(s.fecha), origen: s.origen || "mediador", comercial: s.comercial || null, real: !!s.real,
    capital, continente: cont, contenido: conten, pb, prima, tasa: a.tasa,
    anio: s.anio, superficie: s.sup, prot, sandwich: !!s.sand, fv: !!s.fv,
    siniestralidad: s.sin[0], siniestros: s.sin[1], informe: s.inf, colindantes: (s.col || []).map(([nombre, actividad, d, peligro]) => ({ nombre, actividad, dist: d, peligro })),
    cumulo: s.cum, bomberosKm: s.bom[0], bomberosMin: s.bom[1], inundacion: s.inu,
    semBase: a.ap, semProp, motor, motivos,
    ia: { rec, confianza: s.ia?.conf ?? confAuto, resumen: s.ia?.res || resumenAuto, discrepancia: s.ia?.dis || null, razones: R, condiciones: C, pedir: P },
    alertas: A, historial: H, solicitudes: s.sol, peligros: a.peligros, nota: s.nota || null,
  };
}

/* ── Acceso a propuestas y decisiones ─────────────────────────────── */
let _props = null;
function propuestas() {
  if (!_props) {
    const enviadas = store.get("enviadas", []);
    _props = [...enviadas, ...SEMILLAS].map(construir);
  }
  return _props;
}
function invalidarPropuestas() { _props = null; }
const propuesta = (id) => propuestas().find((p) => String(p.id) === String(id));
function decisiones() {
  const d = {};
  Object.entries(DECISIONES_DEMO).forEach(([id, x]) => (d[id] = { ...x, fecha: fechaRel(-x.dias), demo: true }));
  return { ...d, ...store.get("decisiones", {}) };
}
const decisionDe = (id) => decisiones()[id] || null;
function registrarDecision(p, decision, motivo) {
  const d = store.get("decisiones", {});
  d[p.id] = { decision, motivo, por: persona("suscripcion").nombre, fecha: hoyISO(), coincide: decision === p.ia.rec };
  store.set("decisiones", d);
}
const pendientes = () => propuestas().filter((p) => !decisionDe(p.id));
const ORDEN_CRIT = { rechazar: 0, revisar: 1, condicionar: 2, aceptar: 3 };
const porCriticidad = (a, b) => (!!decisionDe(a.id) - !!decisionDe(b.id)) || ORDEN_CRIT[a.ia.rec] - ORDEN_CRIT[b.ia.rec] || b.capital - a.capital;

/* ── Cartera asegurada (para el mapa de cartera, las alertas y los cúmulos) ── */
const CIUDADES = [["Madrid", 40.4203, -3.7058, 20], ["Barcelona", 41.3926, 2.164, 16], ["València", 39.4699, -0.3763, 12], ["Terrassa", 41.563, 2.0089, 7], ["Fuenlabrada", 40.2842, -3.7942, 5], ["Paterna", 39.5028, -0.4406, 5], ["Coslada", 40.4262, -3.5326, 5]];
const NOMBRES = ["Albor", "Cierzo", "Atalaya Norte", "Ribera", "Montejo", "Vallés", "Turia", "Ponent", "Mirasierra", "Levante", "Brisa", "Alcor", "Encina", "Miralbueno", "Garbí", "Xaloc", "Arlanza", "Tormes", "Segre", "Jiloca"];
function rng(seed) { let x = seed >>> 0 || 1; return () => ((x = (Math.imul(x, 1664525) + 1013904223) >>> 0) / 4294967296); }
let _cartera = null;
function cartera() {
  if (_cartera) return _cartera;
  const r = rng(20261215), acts = Object.keys(ACT), out = [];
  CIUDADES.forEach(([ciudad, la, lo, n]) => {
    for (let i = 0; i < n; i++) {
      const act = acts[Math.floor(r() * acts.length)], a = ACT[act];
      // algunos riesgos se agrupan para que haya cúmulos que enseñar
      const grupo = i % 4 === 0, ang = r() * 6.283, d = grupo ? 0.0007 + r() * 0.0006 : 0.004 + r() * 0.022;
      const base = grupo && out.length ? out[out.length - 1] : null;
      const lat = (base && base.ciudad === ciudad ? base.lat : la) + Math.sin(ang) * d, lon = (base && base.ciudad === ciudad ? base.lon : lo) + Math.cos(ang) * d * 1.3;
      const capital = Math.round((a.carga === "baja" ? 0.3 + r() * 2.2 : 0.8 + r() * 11) * 100) * 1e4;
      const sin = Math.round(r() * r() * 130), sem = a.ap === "rojo" || sin > 100 ? "rojo" : a.ap === "ambar" || sin > 70 ? "ambar" : "verde";
      out.push({ id: "POL-" + (480000 + out.length * 137 + Math.floor(r() * 90)), nombre: `${a.n.split(" ")[0]} ${NOMBRES[Math.floor(r() * NOMBRES.length)]}`, act, actividad: a.n, ciudad, lat, lon, capital, prima: Math.round(capital * a.tasa / 1000), siniestralidad: sin, sem, anio: 1960 + Math.floor(r() * 62), vence: fechaRel(Math.floor(r() * 330) + 5) });
    }
  });
  return (_cartera = out);
}
// Cúmulos: grupos de riesgos de la cartera a menos de 150 m entre sí
function cumulos(radio = 150) {
  const c = cartera(), usados = new Set(), grupos = [];
  c.forEach((a, i) => {
    if (usados.has(i)) return;
    const g = [a]; usados.add(i);
    c.forEach((b, j) => { if (!usados.has(j) && dist(a.lat, a.lon, b.lat, b.lon) <= radio) { g.push(b); usados.add(j); } });
    if (g.length > 1) grupos.push({ riesgos: g, capital: g.reduce((s, x) => s + x.capital, 0), lat: g.reduce((s, x) => s + x.lat, 0) / g.length, lon: g.reduce((s, x) => s + x.lon, 0) / g.length, ciudad: a.ciudad });
  });
  return grupos.sort((a, b) => b.capital - a.capital);
}

/* ── Alertas de cambio de riesgo en cartera ───────────────────────── */
const AL_TIPOS = { colindante: "Colindante", cumulo: "Cúmulo", financiero: "Financiero", fotovoltaica: "Fotovoltaica", superficie: "Superficie", actividad: "Actividad", exterior: "Exterior", protecciones: "Protecciones", entorno: "Entorno" };
const AL_PRIO = { critica: ["Crítica", "rojo"], media: ["Media", "ambar"], baja: ["Baja", "gris"] };
const AL_ESTADO = { nueva: "Nueva", revision: "En revisión", resuelta: "Resuelta" };
const AL_PLANTILLAS = [
  ["colindante", "critica", "Nuevo colindante de alta carga de fuego", "Se ha instalado un almacén de palés a 8 m de la medianera.", "Sin actividad en la parcela vecina", "Almacén de palés y embalajes a 8 m", "Vista aérea de este mes frente a la del año pasado", "Pedir al mediador confirmación de la separación y valorar un recargo por agravación.", 1850],
  ["financiero", "critica", "Incidencias judiciales del asegurado", "El informe mercantil recoge dos reclamaciones de cantidad nuevas.", "Sin incidencias", "2 reclamaciones de cantidad en 90 días", "Informe mercantil (dato de prueba)", "Revisar la forma de pago y pasar a cobro trimestral anticipado.", 0],
  ["fotovoltaica", "media", "Instalación fotovoltaica no declarada", "La cubierta aparece con placas que la póliza no recoge.", "Cubierta libre", "Placas en un 60 % de la cubierta, aprox.", "Vista aérea de este mes", "Solicitar boletín de la instalación y emitir suplemento.", 640],
  ["cumulo", "media", "Cúmulo de riesgos asegurados", "Ya son cuatro los riesgos de la cartera a menos de 150 m.", "3 riesgos · 9,1 M€", "4 riesgos · 13,6 M€", "Cartera propia", "Comprobar la retención y avisar a reaseguro si se supera el pleno.", 0],
  ["superficie", "media", "Superficie observada distinta de la declarada", "La nave se ha ampliado con un anexo que no consta.", "2.400 m² declarados", "3.050 m² medidos sobre la ortofoto", "Vista aérea y Catastro", "Actualizar el capital de continente con el mediador.", 920],
  ["actividad", "media", "Posible cambio de actividad", "El rótulo y la ficha pública indican otra actividad.", "Almacén de menaje", "Venta de baterías y patinetes eléctricos", "Fotos de calle y ficha pública del negocio", "Confirmar la actividad y recalificar el riesgo si procede.", 1320],
  ["exterior", "baja", "Acopios en el exterior", "Se ven palés apilados junto a la fachada trasera.", "Patio despejado", "Acopio de palés pegado a fachada", "Vista aérea de este mes", "Recordar la condición de mantener 5 m libres junto a fachada.", 0],
  ["financiero", "media", "Caída de facturación del 34 %", "Las últimas cuentas depositadas muestran una caída fuerte.", "4,2 M€ de facturación", "2,8 M€ de facturación", "Informe mercantil (dato de prueba)", "Revisar la suma de pérdida de beneficios en el vencimiento.", -380],
  ["protecciones", "media", "Protección no evidenciada: hidrantes", "No se localiza el hidrante exterior que declara la póliza.", "Hidrante declarado en fachada", "Sin hidrante visible a menos de 100 m", "Fotos de calle", "Pedir fotografía y certificado de la red de hidrantes.", 0],
  ["entorno", "baja", "Obras de urbanización junto al riesgo", "El ayuntamiento ha empezado a reurbanizar la calle de acceso.", "Acceso libre para bomberos", "Calle cortada parcialmente hasta primavera", "Noticias locales", "Sin acción: anotar para el siguiente vencimiento.", 0],
  ["colindante", "media", "Nuevo riesgo asegurado colindante", "Otra póliza de la cartera comparte medianera desde este mes.", "Colindante sin asegurar con nosotros", "Colindante asegurado: suma 5,4 M€", "Cartera propia", "Tener en cuenta el cúmulo al fijar el límite.", 0],
  ["exterior", "baja", "Contenedores de residuos pegados a la nave", "Dos contenedores abiertos junto al muelle de carga.", "Zona de carga despejada", "Dos contenedores a menos de 3 m", "Fotos de calle", "Recomendar al asegurado alejarlos o cerrarlos.", 0],
];
function alertas() {
  const c = cartera(), est = store.get("alertas", {});
  return AL_PLANTILLAS.map((t, i) => {
    const r = c[(i * 7 + 3) % c.length], id = "AL-" + (3100 + i * 13);
    return { id, riesgo: r, tipo: t[0], prioridad: t[1], titulo: t[2], detalle: t[3], antes: t[4], despues: t[5], fuente: t[6], recomendacion: t[7], impacto: t[8], fecha: fechaRel(-Math.floor(i * 1.7)), estado: est[id] || (i === 3 || i === 8 ? "revision" : i === 9 ? "resuelta" : "nueva") };
  });
}
function estadoAlerta(id, estado) { const e = store.get("alertas", {}); e[id] = estado; store.set("alertas", e); }

/* ── Equipo comercial (cifras de prueba para Dirección) ───────────── */
const EQUIPO = [
  { nombre: "Lucía Ortega", zona: "Madrid centro", visitas: 46, embudo: [18, 12, 9, 6, 4], prima: 41200, meta: 60000 },
  { nombre: "Pau Ferrer", zona: "Barcelona y Vallès", visitas: 39, embudo: [22, 10, 7, 5, 5], prima: 53800, meta: 60000 },
  { nombre: "Inés Navarro", zona: "Valencia", visitas: 31, embudo: [14, 9, 5, 3, 2], prima: 22900, meta: 45000 },
];
