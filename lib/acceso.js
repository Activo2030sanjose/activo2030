// Acceso interno: solo con sesión activa del portal de socios, colaboradores o administración.
(function () {
  var SES = 'sesion-portal', ORI = 'portal-origen', INACT = 5 * 60000, g = null, ori = null;
  try { g = JSON.parse(sessionStorage.getItem(SES) || 'null'); } catch (e) {}
  var m = /\/(socios|colaboradores|administracion)\//.exec(document.referrer || '');
  try { if (m) sessionStorage.setItem(ORI, m[1]); ori = sessionStorage.getItem(ORI); } catch (e) {}
  if (!ori && g && g.S) ori = (g.S.socioId || ['tesorero', 'asociado', 'superadmin'].indexOf(g.S.rol) >= 0) ? 'socios' : 'colaboradores';
  var inicio = '../' + (ori || 'socios') + '/';
  window.PORTAL_INICIO = inicio;
  window.PORTAL_S = g && g.S || null;
  if (!g || !g.S || Date.now() - g.t > INACT) {
    document.documentElement.style.display = 'none';
    location.replace(inicio);
    return;
  }
  function toca() { g.t = Date.now(); try { sessionStorage.setItem(SES, JSON.stringify(g)); } catch (e) {} }
  ['click', 'keydown', 'touchstart', 'scroll'].forEach(function (ev) { addEventListener(ev, toca, { passive: true }); });
  setInterval(function () {
    if (Date.now() - g.t > INACT) { try { sessionStorage.removeItem(SES); } catch (e) {} location.replace(inicio); }
  }, 30000);
})();
