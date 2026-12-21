/*
 * TaloX · pase de acceso dentro de las pantallas servidas por n8n.
 *
 * n8n entrega sus páginas aisladas (sin cookies ni sesión propia). La pantalla se abre desde el
 * muro con ?tx=<pase> (ver acceso/ir.html) y este script, cargado al principio de la página,
 * agrega ese pase a todo pedido que la pantalla haga a los webhooks de n8n: botones (fetch o
 * XMLHttpRequest), enlaces a otras pantallas, formularios y ventanas nuevas. Así n8n sabe qué
 * consultor actúa en cada paso.
 */
(function () {
  'use strict';
  // Medición de tiempo activo: todas las pantallas de n8n cargan este script, así que de acá se suma uso/tiempo.js.
  try {
    if (!window.TaloXTiempo && !document.querySelector('script[src*="uso/tiempo.js"]')) {
      var propio = document.currentScript && document.currentScript.src;
      var base = propio ? propio.replace(/acceso\/pantalla\.js.*$/, '') : 'https://lsd-xternum.github.io/talox-chat/';
      var t = document.createElement('script');
      t.src = base + 'uso/tiempo.js?v=1';
      t.async = true;
      (document.head || document.documentElement).appendChild(t);
    }
  } catch (e) {}
  // Marca de XTERNUM (franja y logo) en las pantallas de TaloX-Com: acceso/marca.js.
  try {
    if (!document.querySelector('script[src*="acceso/marca.js"]')) {
      var propioM = document.currentScript && document.currentScript.src;
      var baseM = propioM ? propioM.replace(/acceso\/pantalla\.js.*$/, '') : 'https://lsd-xternum.github.io/talox-chat/';
      var m = document.createElement('script');
      m.src = baseM + 'acceso/marca.js?v=1';
      m.async = true;
      (document.head || document.documentElement).appendChild(m);
    }
  } catch (e) {}
  var pase = '';
  try { pase = new URLSearchParams(window.location.search).get('tx') || ''; } catch (e) {}
  // Las pantallas que navegan por código (location) pasan la dirección por acá para no perder el pase.
  window.taloxConPase = function (url) { return url; };
  if (!pase) return;

  var BASES = [
    'https://inteligencia-xternum.app.n8n.cloud/webhook/',
    'https://inteligencia-xternum.app.n8n.cloud/webhook-test/'
  ];

  function conPase(url) {
    try {
      var u = new URL(String(url), window.location.href);
      var esN8n = BASES.some(function (b) { return u.href.indexOf(b) === 0; });
      if (!esN8n || u.searchParams.get('tx')) return url;
      u.searchParams.set('tx', pase);
      return u.toString();
    } catch (e) {
      return url;
    }
  }

  window.taloxConPase = conPase;

  // fetch
  if (window.fetch) {
    var fetchOriginal = window.fetch;
    window.fetch = function (entrada, opciones) {
      try {
        if (typeof entrada === 'string' || entrada instanceof URL) {
          entrada = conPase(entrada);
        } else if (entrada && entrada.url) {
          var nueva = conPase(entrada.url);
          if (nueva !== entrada.url) entrada = new Request(nueva, entrada);
        }
      } catch (e) {}
      return fetchOriginal.call(this, entrada, opciones);
    };
  }

  // XMLHttpRequest
  if (window.XMLHttpRequest) {
    var abrirOriginal = XMLHttpRequest.prototype.open;
    XMLHttpRequest.prototype.open = function (metodo, url) {
      var args = Array.prototype.slice.call(arguments);
      args[1] = conPase(url);
      return abrirOriginal.apply(this, args);
    };
  }

  // Ventanas nuevas
  if (window.open) {
    var ventanaOriginal = window.open;
    window.open = function (url) {
      var args = Array.prototype.slice.call(arguments);
      if (url) args[0] = conPase(url);
      return ventanaOriginal.apply(this, args);
    };
  }

  // Enlaces y formularios hacia otras pantallas de n8n
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (a) { var h = conPase(a.href); if (h !== a.href) a.href = h; }
  }, true);
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (f && f.action) { var act = conPase(f.action); if (act !== f.action) f.action = act; }
  }, true);
})();
