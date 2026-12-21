/*
 * TaloX · marca de XTERNUM en las pantallas de TaloX-Com (encuadre, equipo, trabajo, contrato).
 *
 * Esas pantallas tienen su propia cabecera (.cab). Este script, que carga acceso/pantalla.js,
 * les pone la misma marca que las pantallas de decisión (HITL): franja con los verdes de XTERNUM
 * y logo a la derecha de la cabecera (arriba en el celular). No toca textos, secciones ni botones.
 * Las pantallas que ya tienen logo (puertas del motor, revisión de plantillas) quedan igual.
 */
(function () {
  'use strict';
  var propio = document.currentScript && document.currentScript.src;
  var base = propio ? propio.replace(/acceso\/marca\.js.*$/, '') : 'https://lsd-xternum.github.io/talox-chat/';
  var CSS = '.franja{background:linear-gradient(90deg,#B2D235,#8BC53F,#62BA46,#00A551)!important}' +
    '.cab.tx-marca{display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap}' +
    '.cab.tx-marca .tx-textos{flex:1;min-width:240px}' +
    '.cab.tx-marca .logo{width:150px;height:auto;flex:none}' +
    '@media (max-width:768px){.cab.tx-marca .logo{order:-1;width:110px}}';

  function marcar() {
    if (document.querySelector('img.logo, svg.logo')) return true;
    var cab = document.querySelector('.tarjeta .cab, .cab');
    if (!cab) return false;
    if (!document.getElementById('tx-marca-css')) {
      var st = document.createElement('style');
      st.id = 'tx-marca-css';
      st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
    }
    var textos = document.createElement('div');
    textos.className = 'tx-textos';
    while (cab.firstChild) textos.appendChild(cab.firstChild);
    cab.appendChild(textos);
    var img = document.createElement('img');
    img.className = 'logo';
    img.alt = 'XTERNUM';
    img.src = base + 'revisor/logo.svg?v=8';
    cab.appendChild(img);
    cab.classList.add('tx-marca');
    return true;
  }

  function empezar() {
    marcar();
    // Pantallas que arman o rehacen la cabecera por código (equipo, contrato): volver a ponerla cuando cambie.
    var pendiente = false;
    new MutationObserver(function () {
      if (pendiente) return;
      pendiente = true;
      setTimeout(function () { pendiente = false; marcar(); }, 0);
    }).observe(document.documentElement, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar);
  else empezar();
})();
