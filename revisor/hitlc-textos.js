// Textos de la pantalla de encuadre de propuesta (flujo TaloX-Com 01). La genera n8n con varios nodos que arman el HTML por etapas;
// en vez de tocar cada uno, aquí se unifica lo que ve el consultor con el glosario de textos.js: trato de tú (no voseo) y sin jerga.
// Cada regla cambia una palabra o frase; lo que no figura aquí no se toca. Se reaplica cuando la pantalla se redibuja.
(function () {
  var REGLAS = [
    // frases completas primero
    [/Ajustala si querés y guardá el encuadre/g, 'Ajústala si quieres y guarda el encuadre'],
    [/Podés escribir el alcance vos/g, 'Puedes escribir el alcance tú'],
    [/Podés escribirlo vos o probar de nuevo/g, 'Puedes escribirlo tú o probar de nuevo'],
    [/Estimalas vos y/g, 'Estímalas tú y'],
    [/completalas vos/g, 'complétalas tú'],
    [/las ajustás vos/g, 'las ajustas tú'],
    [/si cambiás/g, 'si cambias'],
    [/no tiene leads abiertos en el espejo/g, 'no tiene leads abiertos en la base de leads'],
    // palabras sueltas
    [/\bPodés\b/g, 'Puedes'], [/\bpodés\b/g, 'puedes'],
    [/\bElegí\b/g, 'Elige'], [/\bEscribí\b/g, 'Escribe'], [/\bMarcá\b/g, 'Marca'],
    [/\bCompletá\b/g, 'Completa'], [/\bAjustá\b/g, 'Ajusta'], [/\bArmá\b/g, 'Arma'],
    [/\bAcotá\b/g, 'Acota'], [/\bProbá\b/g, 'Prueba'], [/\bseguí\b/g, 'sigue'],
    [/\bvalidá\b/g, 'valida'], [/\bguardá\b/g, 'guarda'], [/\bquerés\b/g, 'quieres'],
    [/\bajustás\b/g, 'ajustas'], [/\bcambiás\b/g, 'cambias'],
    // vocabulario del glosario
    [/\bAcá\b/g, 'Aquí'], [/\bacá\b/g, 'aquí']
  ];
  function t(s) { for (var i = 0; i < REGLAS.length; i++) s = s.replace(REGLAS[i][0], REGLAS[i][1]); return s; }
  window.TaloXTextosHitlC = { texto: t };
  var ocupado = false;
  function aplicar() {
    if (ocupado) return; ocupado = true;
    try {
      var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null), n, lista = [];
      while ((n = w.nextNode())) if (n.parentNode && !/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) lista.push(n);
      lista.forEach(function (x) { var v = t(x.nodeValue); if (v !== x.nodeValue) x.nodeValue = v; });
      document.querySelectorAll('[placeholder]').forEach(function (e) { var p = e.getAttribute('placeholder'), v = t(p); if (v !== p) e.setAttribute('placeholder', v); });
    } finally { ocupado = false; }
  }
  // confirm/alert nativos de esta pantalla: mismo trato de tú
  ['alert', 'confirm', 'prompt'].forEach(function (k) {
    var o = window[k]; if (typeof o !== 'function') return;
    window[k] = function (m, d) { return o.call(window, t(String(m == null ? '' : m)), d); };
  });
  aplicar();
  try { new MutationObserver(aplicar).observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) {}
})();
