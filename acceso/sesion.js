/*
 * TaloX · sesión en las pantallas servidas por n8n.
 *
 * Las pantallas de decisión viven en el dominio de n8n, que no comparte la sesión del muro.
 * Este script inicia la misma sesión de Google de TaloX en ese dominio y la deja en la cookie
 * "talox_sesion", que el navegador manda sola al abrir una pantalla y al apretar sus botones.
 * n8n la verifica con la función talox-autorizar de Supabase.
 *
 * Dos usos:
 *   - Puerta de acceso: n8n responde una página mínima con
 *       <script>window.TALOX_ACCESO = { modo: 'entrar', motivo: '...' }</script>
 *       <script src="https://lsd-xternum.github.io/talox-chat/acceso/sesion.js"></script>
 *     Si ya hay sesión, renueva la cookie y recarga. Si no, ofrece entrar con Google.
 *   - Renovación: incluido en cualquier pantalla, mantiene la cookie al día mientras está abierta.
 */
(function () {
  'use strict';

  var SB_URL = 'https://afukapkxnllsqbrmjbig.supabase.co';
  // Clave pública (anónima): identifica el proyecto, no da acceso a datos.
  var SB_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmdWthcGt4bmxsc3Ficm1qYmlnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTI3MTgxMzgsImV4cCI6MjEwODI5NDEzOH0.mZFeA5KmWxcB-Y6jpV_w49l51vvvOLLrJLH_ynS7trY';
  var COOKIE = 'talox_sesion';
  var cfg = window.TALOX_ACCESO || { modo: 'renovar' };
  var esPuerta = cfg.modo === 'entrar';

  function guardarCookie(sesion) {
    if (!sesion || !sesion.access_token) return;
    var ahora = Math.floor(Date.now() / 1000);
    var vence = sesion.expires_at || (ahora + 3600);
    var maxAge = Math.max(60, vence - ahora);
    document.cookie = COOKIE + '=' + encodeURIComponent(sesion.access_token) +
      '; Path=/; Max-Age=' + maxAge + '; Secure; SameSite=Lax';
  }

  function borrarCookie() {
    document.cookie = COOKIE + '=; Path=/; Max-Age=0; Secure; SameSite=Lax';
  }

  function cargarSupabase(listo) {
    if (window.supabase && window.supabase.createClient) return listo();
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.3/dist/umd/supabase.min.js';
    s.onload = listo;
    s.onerror = function () { if (esPuerta) pintar('error', 'No se pudo cargar el inicio de sesión. Revisá tu conexión y recargá la página.'); };
    document.head.appendChild(s);
  }

  // ---------- Puerta de acceso ----------
  function estilos() {
    if (document.getElementById('talox-acceso-css')) return;
    var css = document.createElement('style');
    css.id = 'talox-acceso-css';
    css.textContent = [
      'html{height:100%}body{margin:0;min-height:100%;display:flex;align-items:center;justify-content:center;background:#f3f4f6;font:15px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c2230}',
      '.ta-card{background:#fff;border:1px solid #d9dce3;border-radius:14px;padding:28px 30px;max-width:420px;margin:16px;box-shadow:0 1px 2px rgba(0,0,0,.04)}',
      '.ta-card h1{font-size:20px;margin:0 0 8px}',
      '.ta-card p{margin:0 0 18px;color:#4a5263}',
      '.ta-btn{display:inline-block;background:#1c2230;color:#fff;border:0;border-radius:8px;padding:11px 18px;font:inherit;font-weight:600;cursor:pointer}',
      '.ta-btn:focus-visible{outline:3px solid #c27a12;outline-offset:2px}',
      '.ta-sec{background:transparent;color:#1c2230;border:1px solid #d9dce3;margin-left:8px}'
    ].join('');
    document.head.appendChild(css);
  }

  function pintar(tipo, texto, botones) {
    estilos();
    var titulo = tipo === 'entrar' ? 'Entrá a TaloX' : (tipo === 'sin_acceso' ? 'Esta cuenta no tiene acceso' : 'No pudimos validar tu sesión');
    document.body.innerHTML = '<div class="ta-card" role="main"><h1>' + titulo + '</h1><p>' + texto + '</p><div id="ta-botones"></div></div>';
    var cont = document.getElementById('ta-botones');
    (botones || []).forEach(function (b, i) {
      var el = document.createElement('button');
      el.type = 'button';
      el.className = 'ta-btn' + (i > 0 ? ' ta-sec' : '');
      el.textContent = b.texto;
      el.addEventListener('click', b.accion);
      cont.appendChild(el);
    });
  }

  // Recargas seguidas de la puerta: si se repiten en menos de un minuto, algo falla y se muestra un aviso.
  var recargando = false;
  function intentos(sumar) {
    var d = { n: 0, t: 0 };
    try { d = JSON.parse(sessionStorage.getItem('talox_acceso_intentos') || '{"n":0,"t":0}'); } catch (e) {}
    if (Date.now() - (d.t || 0) > 60000) d = { n: 0, t: 0 };
    if (sumar) {
      d = { n: (d.n || 0) + 1, t: Date.now() };
      try { sessionStorage.setItem('talox_acceso_intentos', JSON.stringify(d)); } catch (e) {}
    }
    return d.n || 0;
  }

  function recargar(url) {
    if (recargando) return;
    recargando = true;
    intentos(true);
    window.location.replace(url || window.location.href.split('#')[0]);
  }

  function puerta(cliente) {
    var entrar = function () {
      try { sessionStorage.removeItem('talox_acceso_intentos'); } catch (e) {}
      cliente.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + window.location.pathname + window.location.search } });
    };
    var salir = function () {
      borrarCookie();
      cliente.auth.signOut().then(function () { pintar('entrar', 'Iniciá sesión con tu cuenta de Google de <b>XTERNUM</b> para continuar.', [{ texto: 'Entrar con Google', accion: entrar }]); });
    };

    if (cfg.motivo === 'sin_acceso') {
      pintar('sin_acceso', 'Entraste con una cuenta que no es de <b>XTERNUM</b>. Salí y volvé a entrar con tu cuenta de <b>XTERNUM</b>.', [{ texto: 'Cambiar de cuenta', accion: salir }]);
      return;
    }

    cliente.auth.getSession().then(function (r) {
      var sesion = r && r.data && r.data.session;
      if (sesion) {
        if (intentos(false) >= 2) {
          pintar('error', 'Tu sesión no se pudo validar. Probá salir y volver a entrar.', [
            { texto: 'Reintentar', accion: function () { try { sessionStorage.removeItem('talox_acceso_intentos'); } catch (e) {} window.location.reload(); } },
            { texto: 'Salir', accion: salir }
          ]);
          return;
        }
        guardarCookie(sesion);
        recargar();
        return;
      }
      pintar('entrar', 'Iniciá sesión con tu cuenta de Google de <b>XTERNUM</b> para continuar.', [{ texto: 'Entrar con Google', accion: entrar }]);
    });
  }

  // ---------- Arranque ----------
  // Si la dirección llegó con '##access_token' (un '#' de más), se corrige para que la sesión se lea.
  if (window.location.hash.indexOf('##') === 0) {
    try { history.replaceState(null, '', window.location.href.replace('##', '#')); } catch (e) {}
  }

  cargarSupabase(function () {
    var cliente = window.supabase.createClient(SB_URL, SB_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    cliente.auth.onAuthStateChange(function (evento, sesion) {
      if (sesion) guardarCookie(sesion);
      if (evento === 'SIGNED_IN' && esPuerta && cfg.motivo !== 'sin_acceso') {
        // Quitar los datos de inicio de sesión de la dirección antes de recargar.
        recargar(window.location.href.split('#')[0]);
      }
      if (evento === 'SIGNED_OUT') borrarCookie();
    });

    if (esPuerta) {
      puerta(cliente);
    } else {
      try { sessionStorage.removeItem('talox_acceso_intentos'); } catch (e) {}
      cliente.auth.getSession().then(function (r) { guardarCookie(r && r.data && r.data.session); });
      // Mientras la pantalla está abierta, la sesión se renueva sola: se refleja en la cookie.
      setInterval(function () {
        cliente.auth.getSession().then(function (r) { guardarCookie(r && r.data && r.data.session); });
      }, 5 * 60 * 1000);
    }
  });
})();
