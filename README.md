# AquaRadar Seguros

Demostración de una herramienta de seguros de empresa con tres perfiles conectados:

- **Suscripción**: bandeja de propuestas con semáforos, recomendación razonada, entorno a 250 m (OpenStreetMap, ortofoto del PNOA y Catastro), decisión con motivo, correo al mediador, alertas de cartera y mapa de cartera.
- **Comercial**: radar de negocios a pie de calle, ficha con seguros que encajan, envío de la propuesta a suscripción, noticias de la zona, zonas, tablero de oportunidades, ruta y panel.
- **Dirección**: resumen de negocio y cúmulos de capital.

Publicada en https://albertgarridogonzalez.github.io/AquaRadarSeguros/

## Qué es real y qué es de prueba

Reales: los negocios del radar (Google Places y OpenStreetMap), el Catastro, la ortofoto, los titulares de noticias y los edificios y negocios del entorno.
De prueba: las propuestas, las pólizas, las primas, la cartera, las alertas y las cifras del equipo. Las tarifas son orientativas.

No es un producto de Allianz ni usa su logotipo: solo toma su gama de azules para la demostración.

## Cómo está hecha

Web estática sin compilación: `index.html`, `app.css` y los scripts de `js/` (`core`, `datos`, `suscripcion`, `comercial`, `direccion`, `vigia`, `arranque`). El radar usa el servidor de AquaRadar (Firebase Functions). Las decisiones y las propuestas enviadas se guardan en el navegador (`localStorage`, prefijo `ar2.`); «Restablecer la demo», en el selector de perfil, las borra.

Para probarla en local: `python -m http.server 5178` y abrir http://localhost:5178
