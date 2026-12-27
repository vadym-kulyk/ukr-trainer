/* Кабінет учителя на сервері: класи з кодами, пароль, видалення кабінету, схвалення вчителів. */
(function () {
  "use strict";
  window.MGAdminClasses = function (h) {
    const { esc, toast, api, refreshQuiet } = h;
    const ERR = { exists: "Такий клас уже є.", bad_name: "Впишіть назву, наприклад 7-А.", not_empty: "У класі є учні. Спершу переведіть або видаліть їх.", not_found: "Не знайдено. Оновіть сторінку." };
    const say = (r, good) => toast(r && r.ok ? good : !r ? "Немає зв’язку з сервером" : ERR[r.error] || "Не вдалося. Спробуйте ще раз.");
    const list = () => (h.D() && h.D().classes) || [], me = () => (h.D() && h.D().teacher) || {};
    let teachers = null;
    const text = c => `Клас ${c.name}. Відкрийте ${location.origin}${location.pathname.replace(/[^/]*$/, "")}, натисніть «Створити профіль» і введіть код класу: ${c.code}`;
    const cardHtml = () => `<div class="card" id="cl-card"><h3>Коди класів</h3><p class="hint">Дайте код учням: за ним вони створюють профіль і входять. Коли всі зареєструються, закрийте реєстрацію, щоб до класу не додався ніхто сторонній. Вхід після цього працює далі.</p>
      ${list().map(c => `<div class="cl-row"><b class="cl-n">${esc(c.name)}</b><code class="cl-code" title="Код класу">${esc(c.code)}</code><span class="hint">учнів: ${c.n} · реєстрація ${c.open ? "відкрита" : "закрита"}</span><span class="spacer"></span>
        <button class="btn sm" data-cl="copy|${c.id}">Скопіювати запрошення</button><button class="btn sm" data-cl="open|${c.id}">${c.open ? "Закрити реєстрацію" : "Відкрити реєстрацію"}</button>
        <details class="cl-more"><summary>Ще</summary><div class="row"><button class="btn sm" data-cl="name|${c.id}">Перейменувати</button><button class="btn sm" data-cl="code|${c.id}">Новий код</button>${c.n ? "" : `<button class="btn sm danger" data-cl="del|${c.id}">Видалити</button>`}</div></details></div>`).join("") || '<p class="empty">Класів ще немає. Додайте перший.</p>'}
      <form class="row" id="cl-add"><input class="input" id="cl-name" maxlength="12" placeholder="напр. 7-А" aria-label="Назва нового класу"><button class="btn primary" type="submit">Додати клас</button></form></div>`;
    const moveHtml = s => list().length < 2 ? "" : `<label class="row small"><span class="muted">Перевести до класу:</span><select class="input" data-clmove="${esc(s.key)}">${list().map(c => `<option value="${c.id}" ${c.name === s.cls ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>`;
    const accountHtml = () => `<div class="card"><h3>Акаунт учителя</h3><p class="hint">${esc(me().email)}</p>
      <form class="row" id="cl-pw"><input class="input" id="cl-p1" type="password" minlength="10" autocomplete="new-password" placeholder="Новий пароль, від 10 знаків" aria-label="Новий пароль"><button class="btn" type="submit">Змінити пароль</button></form>
      <div class="row"><button class="btn" data-act="logout">Вийти з панелі</button>${me().owner ? "" : '<button class="btn danger" data-cl="bye|0">Видалити кабінет</button>'}</div></div>
      ${me().owner ? `<div class="card" id="cl-teach"><h3>Учителі</h3>${teachers ? teachers.map(t => `<div class="cl-row"><b class="cl-n">${esc(t.name || t.email)}</b><span class="hint">${esc(t.email)} · учнів: ${t.students}${t.owner ? " · власник" : t.approved ? "" : " · чекає схвалення"}</span><span class="spacer"></span>${t.owner ? "" : `<button class="btn sm ${t.approved ? "" : "primary"}" data-cl="appr|${esc(t.id)}">${t.approved ? "Призупинити доступ" : "Схвалити"}</button>`}</div>`).join("")
        : '<div><button class="btn" data-cl="teach|0">Показати вчителів</button></div>'}<p class="hint">Учитель з’являється тут після першого входу. Доки ви його не схвалите, він не може створювати класи.</p></div>` : ""}`;
    async function loadTeachers() { const r = await api({ action: "owner_teachers" }); if (r && r.ok) teachers = r.teachers; else say(r); h.rerender(); }
    document.addEventListener("submit", async e => {
      if (e.target.id === "cl-add") {
        e.preventDefault(); const name = document.getElementById("cl-name").value.trim(); if (!name) return toast(ERR.bad_name);
        const r = await api({ action: "class_add", name }); say(r, "Клас додано"); if (r && r.ok) refreshQuiet();
      }
      if (e.target.id === "cl-pw") {
        e.preventDefault(); const p = document.getElementById("cl-p1").value; if (p.length < 10) return toast("Пароль має бути від 10 знаків");
        const r = await window.MGAuth.setPassword(p);
        toast(r.ok ? "Пароль змінено" : r.error === "same_password" ? "Це ваш нинішній пароль" : r.error === "weak_password" ? "Пароль занадто простий" : r.error === "net" ? "Немає зв’язку з сервером" : "Не вдалося. Вийдіть, увійдіть знову й повторіть"); if (r.ok) document.getElementById("cl-p1").value = "";
      }
    });
    document.addEventListener("change", async e => {
      const k = e.target.dataset && e.target.dataset.clmove; if (!k) return;
      const c = list().find(x => String(x.id) === e.target.value); if (!c) return;
      if (!confirm("Перевести учня до класу " + c.name + "? Далі він входитиме за кодом цього класу.")) return h.rerender();
      const r = await api({ action: "student_move", key: k, id: c.id }); say(r && r.error === "exists" ? { ok: true } : r, r && r.error === "exists" ? "У цьому класі вже є учень із таким ім’ям" : "Учня переведено"); refreshQuiet();
    });
    document.addEventListener("click", async e => {
      const b = e.target.closest && e.target.closest("[data-cl]"); if (!b) return;
      const [a, id] = b.dataset.cl.split("|"), c = list().find(x => String(x.id) === id);
      if (a === "copy" && c) { try { await navigator.clipboard.writeText(text(c)); toast("Запрошення скопійовано"); } catch (x) { prompt("Скопіюйте запрошення:", text(c)); } return; }
      if (a === "teach") return loadTeachers();
      if (a === "appr") { const t = (teachers || []).find(x => x.id === id); if (!t || (t.approved && !confirm("Призупинити доступ для " + t.email + "? Дані його класів збережуться."))) return; say(await api({ action: "owner_approve", id, on: !t.approved }), "Збережено"); return loadTeachers(); }
      if (a === "bye") {
        const w = prompt("Буде назавжди видалено ваш кабінет: усі класи, учні, їхні результати й роботи. Скасувати це неможливо.\nЩоб підтвердити, впишіть слово ВИДАЛИТИ:"); if (w === null) return;
        const r = await api({ action: "teacher_delete", confirm: w.trim().toUpperCase() }); if (r && r.ok) h.logout("Кабінет видалено."); else toast(r && r.error === "confirm" ? "Слово не збігається, нічого не видалено" : "Не вдалося"); return;
      }
      if (!c) return;
      let r = null, good = "Збережено";
      if (a === "open") r = await api({ action: "class_set", id: c.id, open: !c.open });
      if (a === "name") { const n = prompt("Нова назва класу:", c.name); if (!n || n.trim() === c.name) return; r = await api({ action: "class_set", id: c.id, name: n }); }
      if (a === "code") { if (!confirm("Створити новий код для класу " + c.name + "? Старий код перестане діяти і для реєстрації, і для входу. Хто вже ввійшов, працюватиме далі.")) return; r = await api({ action: "class_set", id: c.id, newCode: true }); good = "Новий код створено"; }
      if (a === "del") { if (!confirm("Видалити порожній клас " + c.name + "?")) return; r = await api({ action: "class_delete", id: c.id }); good = "Клас видалено"; }
      say(r, good); refreshQuiet();
    });
    return { cardHtml, moveHtml, accountHtml };
  };
})();
