"use strict";
// Con hash de perfil se entra directo; sin él, la portada para elegir perfil.
if (!location.hash || location.hash === "#") history.replaceState(null, "", "#/");
navegar();
