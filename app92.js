/* v105 — Cloudflare Turnstile (anti-bot) on email signup / login / password reset.
   - Loads the Turnstile script once and renders one widget into the active auth
     form: the gate screen, the auth modal, or the forgot-password screen.
   - Wraps sbRaw: attaches gotrue_meta_security.captcha_token to
     /auth/v1/signup, /auth/v1/token?grant_type=password and /auth/v1/recover.
   - Resets the widget after every attempt (Turnstile tokens are single-use).
   Public edition only: the Pi edition has no email forms (Pi login runs through
   the pi-login edge function + /auth/v1/verify, which captcha does not cover). */
(function () {
  var SITEKEY = "0x4AAAAAAGZeB-cHMHIsJcJU";
  var wid = null, loading = false, host = null;

  function loadTs(cb) {
    if (window.turnstile) return cb();
    if (loading) {
      var n = 0, t = setInterval(function () {
        if (window.turnstile || ++n > 80) { clearInterval(t); if (window.turnstile) cb(); }
      }, 150);
      return;
    }
    loading = true;
    var s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true; s.defer = true;
    s.onload = function () { cb(); };
    document.head.appendChild(s);
  }

  function resetTs() { try { if (window.turnstile && wid != null) window.turnstile.reset(wid); } catch (e) {} }

  function token() {
    try { if (window.turnstile && wid != null) return window.turnstile.getResponse(wid) || ""; } catch (e) {}
    return "";
  }

  function mount() {
    try {
      var box = null;
      var g = document.getElementById("gate");
      if (g) box = g.querySelector(".gbox");
      if (!box) {
        var sh = document.getElementById("sheet"), md = document.getElementById("modal");
        if (sh && md && !md.classList.contains("hide") && document.getElementById("aMail")) box = sh;
      }
      if (!box) return;
      var h = document.getElementById("ykTs");
      if (!h) {
        h = document.createElement("div");
        h.id = "ykTs";
        h.style.cssText = "margin-top:10px;display:flex;justify-content:center;min-height:65px";
        var btn = box.querySelector("button.primary");
        if (btn) btn.insertAdjacentElement("beforebegin", h); else box.appendChild(h);
      }
      if (host === h) return; // widget already rendered in this host
      host = h; wid = null;
      loadTs(function () {
        try { wid = window.turnstile.render(h, { sitekey: SITEKEY }); } catch (e) { console.warn("turnstile", e); }
      });
    } catch (e) {}
  }

  // Re-mount whenever an auth form is (re)drawn.
  ["gateShow", "gateMode", "gateForgot", "authModal"].forEach(function (name) {
    var orig = window[name];
    if (typeof orig !== "function") return;
    window[name] = function () { var r = orig.apply(this, arguments); setTimeout(mount, 30); return r; };
  });

  // Attach the token to the auth calls Supabase protects with captcha.
  if (typeof window.sbRaw === "function") {
    var _sbRaw = window.sbRaw;
    window.sbRaw = function (path, opts) {
      if (opts && opts.body && typeof path === "string" && (
        path.indexOf("/auth/v1/signup") === 0 ||
        path.indexOf("/auth/v1/recover") === 0 ||
        (path.indexOf("/auth/v1/token") === 0 && path.indexOf("grant_type=password") > -1))) {
        var tk = token();
        if (window.turnstile && wid != null && !tk)
          return Promise.reject({ status: 400, message: "أكمل التحقق (أنا لست روبوت) ثم جرّب" });
        if (tk) opts.body.gotrue_meta_security = { captcha_token: tk };
        return _sbRaw.apply(this, arguments).then(
          function (r) { resetTs(); return r; },
          function (err) { resetTs(); throw err; });
      }
      return _sbRaw.apply(this, arguments);
    };
  }

  // First mount: the gate shows on load when logged out.
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", function () { setTimeout(mount, 60); });
  else setTimeout(mount, 60);
})();
