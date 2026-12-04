(function CRONO() {
  setInterval(function () {
    var l = document.querySelectorAll('.tmr');
    for (var k = 0; k < l.length; k++) {
      var s = Math.floor((Date.now() - Number(l[k].getAttribute('data-t0'))) / 1000);
      l[k].textContent = ' · ' + Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2);
    }
  }, 1000);
})();
window.__ENC_OK__ = (window.__ENC_OK__ || 0) + 1;
