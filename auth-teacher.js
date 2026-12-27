/* Вхід учителя на сервері Supabase (config.js → server: "supabase"). Пароль іде лише до Supabase Auth,
   сайт зберігає тимчасовий токен. Без цього режиму window.MGAuth = null і працює старий вхід через таблицю. */
(function () {
  "use strict";
  const C = window.MG_CONFIG || {}, API = (C.resultsUrl || "").trim(), LS = "mg-admin-session-v1";
  window.MG_SB = C.server === "supabase";
  if (!window.MG_SB) { window.MGAuth = null; return; }
  const BASE = new URL(API).origin + "/auth/v1/";
  const read = () => { try { return JSON.parse(localStorage.getItem(LS) || "null"); } catch (e) { return null; } };
  const write = s => { try { localStorage.setItem(LS, JSON.stringify(s)); } catch (e) {} };
  let pub = "";
  async function key() { // публічний ключ проєкту дає сама функція
    if (!pub) { const d = await (await fetch(API, { credentials: "omit" })).json(); pub = d.key || ""; }
    return pub;
  }
  async function call(path, body, jwt, method) {
    const k = await key(), h = { "Content-Type": "application/json", apikey: k };
    if (jwt) h.Authorization = "Bearer " + jwt;
    const r = await fetch(BASE + path, { method: method || "POST", credentials: "omit", headers: h, body: body ? JSON.stringify(body) : undefined });
    let d = null; try { d = await r.json(); } catch (e) {}
    return { ok: r.ok, status: r.status, d: d || {} };
  }
  const pack = d => ({ atoken: d.access_token, rt: d.refresh_token, exp: Date.now() + (Number(d.expires_in) || 3600) * 1000, aexp: Date.now() + 30 * 86400000 });
  async function signIn(email, password) {
    let r; try { r = await call("token?grant_type=password", { email: String(email).trim(), password }); } catch (e) { return { error: "net" }; }
    if (!r.ok || !r.d.access_token) return { error: r.status === 429 ? "locked" : r.status >= 500 ? "net" : r.d.error_code === "email_not_confirmed" ? "unconfirmed" : "bad" };
    const s = pack(r.d); write(s); return { session: s };
  }
  /* Чинний токен; оновлюємо за хвилину до кінця. Дві вкладки не оновлюють його водночас. "" — треба увійти знову, null — немає зв’язку. */
  async function token() {
    let s = read(); if (!s || !s.rt) return "";
    if (s.exp - Date.now() > 60000) return s.atoken;
    const run = async () => {
      s = read(); if (!s || !s.rt) return "";
      if (s.exp - Date.now() > 60000) return s.atoken;
      let r; try { r = await call("token?grant_type=refresh_token", { refresh_token: s.rt }); } catch (e) { return null; }
      if (r.ok && r.d.access_token) { if (!read()) return ""; const n = pack(r.d); write(n); return n.atoken; }
      return r.status === 429 || r.status >= 500 ? null : "";
    };
    return navigator.locks ? navigator.locks.request("mg-auth", run) : run();
  }
  async function setPassword(password) {
    const t = await token(); if (!t) return { error: "net" };
    let r; try { r = await call("user", { password }, t, "PUT"); } catch (e) { return { error: "net" }; }
    return r.ok ? { ok: true } : { error: r.d.error_code || "bad" };
  }
  async function signOut() { const s = read(); if (s && s.atoken) { try { await call("logout?scope=local", null, s.atoken); } catch (e) {} } }
  window.MGAuth = { signIn, token, setPassword, signOut };
})();
