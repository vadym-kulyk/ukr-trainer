/* Ігри до тем: ще сім видів (редактор, битва, лабіринт, слово за шість спроб, детектор брехні, пари, конструктор).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data2.js. Правила ті самі: програти не можна,
   на сервер нічого не надсилаємо, зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const { $, $$, stage, esc, ac, shuffle, calm, later, focus, sfx, count, note, end, state, add } = window.MGArc.kit;
  const say = h => { $(".arc-say").innerHTML = h; };
  const go = (cls, text) => { $(".arc-acts").innerHTML = `<button type="button" class="arc-go ${cls}">${text}</button>`; focus("." + cls); };

  /* ───── Редактор: знайти й виправити помилки в тексті ───── */
  add("edit", {
    n: "Червоний олівець", how: "Торкайтеся слів, у яких є помилка: олівець одразу їх виправить. Правильні слова не чіпайте.",
    art: '<rect width="96" height="60" fill="#a9c3a0"/><rect x="20" y="6" width="46" height="50" fill="#fffdf4"/><path d="M27 17h32M27 25h22M27 33h30M27 41h18" stroke="#6d7a69" stroke-width="3"/><path d="M27 33h13" stroke="#d62f3c" stroke-width="3"/><path d="M50 46 76 14l7 6-26 31-9 3z" fill="#d62f3c"/><path d="m50 46 7 5-9 3z" fill="#f7d9b0"/>',
    css: `.arc.k-edit { --bg0: #a9c3a0; --fg: #17261a; --go: #17261a; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.ed { display: grid; gap: 14px; width: 100%; max-width: 720px; margin: auto; } .ed-sheet { background: #fffdf4; padding: 26px 30px 30px; border-left: 3px solid #e3a5a5; box-shadow: 0 3px 0 #8ba783; } .ed-sheet h2 { font: 800 22px/1.2 var(--f-poster); margin-bottom: 12px; } .ed-sheet p { font-size: 20px; line-height: 2.05; }
.ed-w { min-height: 34px; padding: 0 1px !important; border: 0; background: none; border-radius: 4px; text-align: left; line-height: 1.5; } .ed-w:hover:not(:disabled) { background: #f7e3b5; } .ed-w.done { color: #b01625; font-weight: 800; background: #fde6e2; padding: 0 5px !important; } .ed-w.done s { font-weight: 400; opacity: .7; margin-right: 6px; } .ed-w.fine { background: #dcecd6; }
.ed .arc-say { min-height: 3.2em; } @media (max-width: 640px) { .ed-sheet { padding: 18px 16px 20px; } .ed-sheet p { font-size: 18px; } }`,
    run(g) {
      let k = 0, W, left;
      const show = () => {
        W = []; const [name, text] = g.docs[k]; count(k + 1, g.docs.length);
        const btn = (t, bad) => { W.push({ t, bad }); return `<button type="button" class="ed-w" data-w="${W.length - 1}">${esc(t)}</button>`; };
        const html = text.replace(/\s+([.,!?:;])/g, "$1").split(/(\{[^}]*\}|\[[^\]]*\]|\s+)/).filter(Boolean).map(x => {
          if (/^\s+$/.test(x)) return " ";
          if (x[0] === "{") { const p = x.slice(1, -1).split("|"); return btn(p[0], p); }
          if (x[0] === "[") return btn(x.slice(1, -1));
          const m = x.match(/^([«(—–]*)(.*?)([».,!?:;)…]*)$/); return esc(m[1]) + (m[2] ? btn(m[2]) : "") + esc(m[3]);
        }).join("");
        left = W.filter(x => x.bad).length;
        stage().innerHTML = `<div class="ed"><p class="arc-q">${esc(g.q)}</p><div class="ed-sheet"><h2>${esc(name)}</h2><p>${html}</p></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
        say(`Помилок у тексті: <b>${left}</b>`); $(".arc-acts").innerHTML = '<button type="button" class="arc-alt ed-hint">Показати одну помилку</button>';
      };
      const fix = (i, ok) => {
        const w = W[i], b = $(`[data-w="${i}"]`); left--; w.done = true; note(ok, w.bad[1], w.bad[2]);
        b.innerHTML = `<s>${esc(w.bad[0])}</s>${esc(w.bad[1])}`; b.className = "ed-w done"; b.disabled = true; ok ? sfx.ok() : sfx.pop();
        say(`<b>${esc(w.bad[1])}</b>: ${esc(w.bad[2])}. ${left ? `Ще помилок: <b>${left}</b>` : "Текст чистий!"}`);
        if (!left) go("ed-next", k + 1 < g.docs.length ? "Наступний текст" : "Результат");
      };
      state().act = b => {
        if (b.classList.contains("ed-next")) { k++; return k < g.docs.length ? (show(), focus(".ed-w")) : end(); }
        if (b.classList.contains("ed-hint")) return fix(W.findIndex(x => x.bad && !x.done), false);
        if (!b.classList.contains("ed-w")) return;
        const i = +b.dataset.w, w = W[i]; if (w.bad) return fix(i, true);
        b.disabled = true; b.classList.add("fine"); sfx.no(); note(false, w.t, "тут помилки не було"); say(`«${esc(w.t)}» — тут усе гаразд. Ще помилок: <b>${left}</b>`);
      };
      show();
    }
  });

  /* ───── Битва з босом ───── */
  const eye = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle class="bs-pu" cx="${x}" cy="${y + 1}" r="${r * .45}" fill="#16121f"/>`;
  const BOSS = [
    `<path d="M30 150Q10 118 46 104T104 70Q84 62 84 40 84 10 116 10 152 10 152 42 152 84 116 104T80 132Q120 124 164 150z" fill="#4fae5a"/><path d="M116 62v18m0 0-6 8m6-8 6 8" stroke="#ff5470" stroke-width="4" fill="none"/>${eye(104, 36, 10)}${eye(130, 36, 10)}<path d="M94 22l18 6M140 22l-18 6" stroke="#1d4a26" stroke-width="5"/>`,
    `<path d="M44 150V46l16-26 14 16 26-26 26 26 14-16 16 26v104z" fill="#9aa3b5"/><path d="M44 78h112" stroke="#6b7388" stroke-width="6"/><rect x="60" y="52" width="80" height="34" rx="4" fill="#2b2f3d"/>${eye(82, 69, 10)}${eye(118, 69, 10)}<path d="M76 118h48" stroke="#2b2f3d" stroke-width="8"/><path d="M100 88v18" stroke="#6b7388" stroke-width="8"/>`,
    `<path d="M22 150V24h24v46h30V24h24v126H76V94H46v56z" fill="#a66bff"/><path d="M108 150V24h24v46h22V24h24v126h-24V94h-22v56z" fill="#7a3fe0"/>${eye(50, 48, 11)}${eye(74, 48, 11)}${eye(130, 48, 11)}${eye(156, 48, 11)}<path d="M50 82q12 10 24 0M132 82q12 10 24 0" stroke="#24103f" stroke-width="5" fill="none"/>`,
    `<path d="M34 150Q34 62 100 62T166 150z" fill="#e8622c"/><path d="M52 60 44 14l22 20L82 8l18 24L118 8l16 26 22-20-8 46z" fill="#ffd23f"/><text x="100" y="56" text-anchor="middle" font-size="24" font-weight="900" fill="#7a2d08">9</text>${eye(80, 94, 12)}${eye(120, 94, 12)}<path d="M66 76l22 8M134 76l-22 8" stroke="#6b1f05" stroke-width="6"/><path d="M78 126q22-14 44 0" stroke="#6b1f05" stroke-width="6" fill="none"/>`,
    `<path d="M14 150q4-44 52-50-10-62 40-78 62-16 74 22l-6 22-46 6q-4 18 4 34 28 10 28 44z" fill="#3fa38f"/><path d="M50 98 38 78l24 8-6-24 22 14-2-24 20 12" fill="#ffc145"/>${eye(128, 38, 11)}<path d="M124 64h50" stroke="#fff" stroke-width="7" stroke-dasharray="7 5"/><path d="M116 22l22 4" stroke="#17483f" stroke-width="6"/>`
  ];
  add("boss", {
    n: "Битва з босом", how: "Кожна правильна відповідь — влучання. Якщо помилитеся, бос посміється, а ви спробуєте ще раз.",
    art: '<rect width="96" height="60" fill="#4d1226"/><path d="M24 60Q24 18 48 18t24 42z" fill="#e8622c"/><path d="M30 20 26 4l10 8 12-9 12 9 10-8-4 16z" fill="#ffd23f"/><circle cx="40" cy="34" r="5" fill="#fff"/><circle cx="56" cy="34" r="5" fill="#fff"/><circle cx="41" cy="35" r="2" fill="#111"/><circle cx="55" cy="35" r="2" fill="#111"/><path d="M39 48q9-6 18 0" stroke="#4d1226" stroke-width="3" fill="none"/>',
    css: `.arc.k-boss { --bg0: #4d1226; --go: #ffd23f; --gofg: #33091a; }
.bs { display: grid; gap: 12px; width: 100%; max-width: 640px; margin: auto; } .bs-top { display: grid; gap: 6px; justify-items: center; } .bs-hp { width: 100%; display: flex; gap: 3px; } .bs-hp i { flex: 1; height: 14px; background: #ff4d62; } .bs-hp i.off { background: rgb(255 255 255 / .14); }
.bs-pic { width: 200px; height: 160px; overflow: visible; animation: bsidle 2.6s ease-in-out infinite; } .bs-pic.hit { animation: bshit .4s; } .bs-pic.laugh { animation: bslaugh .45s; } .bs-pic.ko { rotate: 88deg; translate: 0 26px; animation: none; transition: rotate .5s, translate .5s; }
.bs-say { position: relative; background: #fff; color: #2a0915; padding: 9px 16px; border-radius: 12px; font-weight: 700; text-align: center; } .bs-say::after { content: ""; position: absolute; left: 50%; bottom: -9px; border: 9px solid transparent; border-top-color: #fff; border-bottom: 0; }
.bs-qq { text-align: center; font: 800 clamp(23px, 5vw, 32px)/1.2 var(--f-poster); } .bs-o { display: grid; gap: 9px; } .bs-o button { min-height: 54px; padding: 8px 14px; border: 0; border-radius: 10px; background: #fff; color: #2a0915; font-size: 19px; font-weight: 700; } .bs-o button:disabled { background: rgb(255 255 255 / .2); color: #fff; text-decoration: line-through; } .bs-o button.ok:disabled { background: #8fe3a2; color: #0c3317; text-decoration: none; }
@keyframes bsidle { 50% { transform: translateY(-6px); } } @keyframes bshit { 25% { transform: translate(-14px, 4px) rotate(-7deg); filter: brightness(2); } 60% { transform: translate(10px) rotate(5deg); } } @keyframes bslaugh { 25%, 75% { transform: translateY(-10px) scale(1.05); } }`,
    run(g) {
      const L = shuffle(g.items), S = shuffle(g.boss.say), H = g.boss.hit; let k = 0, miss, hurt = 0, jeer = 0;
      stage().innerHTML = `<div class="bs"><div class="bs-top"><b>${esc(g.boss.n)}</b><div class="bs-hp" aria-hidden="true">${L.map(() => "<i></i>").join("")}</div><p class="bs-say" aria-live="polite">${esc("Ви? Проти мене? Кумедно.")}</p><svg class="bs-pic" viewBox="0 0 200 160" aria-hidden="true">${BOSS[g.boss.c]}</svg></div>
        <p class="arc-q">${esc(g.q)}</p><p class="bs-qq"></p><div class="bs-o"></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      const mood = c => { const p = $(".bs-pic"); p.classList.remove("hit", "laugh"); void p.getBoundingClientRect(); p.classList.add(c); };
      const show = () => {
        miss = false; count(k + 1, L.length); $(".bs-qq").textContent = L[k][0];
        $(".bs-o").innerHTML = shuffle(L[k][1].map((t, i) => [t, i])).map(([t, i]) => `<button type="button" data-o="${i}">${esc(t)}</button>`).join(""); say(""); $(".arc-acts").innerHTML = "";
      };
      state().act = b => {
        if (b.classList.contains("bs-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>${esc(g.boss.n)} здається й обіцяє вивчити правила.</p>`); }
        if (!b.dataset.o) return;
        if (b.dataset.o !== "0") { miss = true; b.disabled = true; sfx.no(); mood("laugh"); $(".bs-say").textContent = H[jeer++ % H.length]; say("Повз ціль. Спробуйте інший варіант."); return; }
        $$("[data-o]").forEach(x => { x.disabled = true; }); b.classList.add("ok"); note(!miss, L[k][1][0], L[k][2]); sfx.ok(); mood("hit");
        $$(".bs-hp i")[L.length - 1 - k].classList.add("off"); const last = k + 1 === L.length;
        $(".bs-say").textContent = last ? "Усе, здаюся! Ваш правопис занадто сильний." : S[hurt++ % S.length]; if (last) $(".bs-pic").classList.add("ko");
        say(`<b>${esc(L[k][1][0])}</b>: ${esc(L[k][2])}`); go("bs-next", last ? "Перемога" : "Наступний удар");
      };
      state().key = e => { const b = $$("[data-o]")[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
      show();
    }
  });

  /* ───── Лабіринт: ступати лише на потрібні плитки ───── */
  const C = 4, R = 6;
  function path() {
    for (;;) {
      const P = [[R - 1, Math.floor(Math.random() * C)]], has = (r, c) => P.some(p => p[0] === r && p[1] === c);
      while (P.length < 14) {
        const [r, c] = P[P.length - 1]; if (!r) break;
        const N = [[r - 1, c], [r, c - 1], [r, c + 1]].filter(([y, x]) => x >= 0 && x < C && !has(y, x) && [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([a, b]) => has(y + a, x + b)).length < 2);
        if (!N.length) break; P.push(N[Math.floor(Math.random() * N.length)]);
      }
      if (!P[P.length - 1][0] && P.length >= 9) return P.map(([r, c]) => r * C + c);
    }
  }
  add("maze", {
    n: "Лабіринт", how: "Ступайте на сусідні плитки, доки не дійдете до верхнього краю. Можна торкатися плиток або натискати стрілки.",
    art: '<rect width="96" height="60" fill="#25305e"/>' + [0, 1, 2, 3, 4].map(x => [0, 1, 2].map(y => `<rect x="${7 + x * 17}" y="${6 + y * 17}" width="14" height="14" rx="2" fill="${[2, 5, 6, 7, 10, 13].includes(y * 5 + x) ? "#ffcf5a" : "#4a578f"}"/>`).join("")).join("") + '<circle cx="65" cy="47" r="5" fill="#25305e"/>',
    css: `.arc.k-maze { --bg0: #25305e; --mz: #4a578f; --go: #ffcf5a; --gofg: #1d2140; } .arc.th-ice { --bg0: #0d4766; --mz: #2f7597; --go: #d9f4ff; --gofg: #0d3a54; } .arc.th-lake { --bg0: #57301a; --mz: #8a5530; --go: #ffc06b; --gofg: #3a1d0c; } .arc.th-lab { --bg0: #26313a; --mz: #465866; --go: #9df06a; --gofg: #16240d; } .arc.th-pond { --bg0: #17442c; --mz: #2f7049; --go: #f5b5cf; --gofg: #3a1023; }
.mz { display: grid; gap: 10px; width: 100%; max-width: 620px; margin: auto; } .mz-end { text-align: center; font-weight: 700; padding: 6px; border-bottom: 4px solid var(--go); } .mz-g { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }
.mz-t { position: relative; min-height: 62px; padding: 4px 2px; border: 2px solid transparent; border-radius: 9px; background: var(--mz); font-weight: 700; font-size: 16px !important; line-height: 1.2; overflow-wrap: anywhere; } .mz-t:disabled { opacity: .62; } .mz-t.can { border-color: var(--go); opacity: 1; } .mz-t.y:disabled { background: var(--go); color: var(--gofg); opacity: 1; } .mz-t.n:disabled { background: none; border: 2px dashed rgb(255 255 255 / .45); opacity: .8; }
.mz-t u { text-decoration: none; display: inline-block; width: .62em; border-bottom: 2px solid currentColor; margin: 0 1px; } .mz-h { display: block; font-size: 24px; line-height: 1; font-weight: 400; } .mz-start { min-height: 34px; text-align: center; } .th-pond .mz-t { border-radius: 26px; } .th-ice .mz-t { border-radius: 14px 5px 16px 7px; }
@media (max-width: 640px) { .mz-t { font-size: 13px !important; min-height: 58px; } .mz .arc-say { min-height: 4.4em; } }`,
    run(g) {
      const flat = A => shuffle(A.flatMap(([why, ws, fill]) => ws.split(" ").map(w => ({ w, why, right: w.replace(/(.)_/, (m, a) => a + (fill === "2" ? a : fill || "")) }))));
      const P = path(), Y = flat(g.y), N = flat(g.n), T = Array.from({ length: C * R }, (_, i) => P.includes(i) ? { ...Y.pop(), y: true } : { ...N.pop(), y: false });
      let at = -1, steps = 0;
      stage().innerHTML = `<div class="mz"><p class="arc-q">${esc(g.q)}</p><p class="mz-end">Фініш</p><div class="mz-g">${T.map((t, i) => `<button type="button" class="mz-t" data-m="${i}" data-w="${esc(t.w)}">${esc(t.w).replace("_", "<u>&nbsp;</u>")}</button>`).join("")}</div><p class="mz-start"><span class="mz-h">${g.h}</span></p><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      const near = i => at < 0 ? i >= C * (R - 1) : (Math.abs(i - at) === C || (Math.abs(i - at) === 1 && Math.floor(i / C) === Math.floor(at / C)));
      const paint = () => { $$(".mz-t").forEach((b, i) => { const c = !T[i].seen && near(i); b.classList.toggle("can", c); b.disabled = !c; }); count(at < 0 ? 0 : R - Math.floor(at / C), R); };
      const step = i => {
        const t = T[i], b = $$(".mz-t")[i]; if (!t || t.seen && !t.y || !near(i)) return;
        if (!t.seen) { t.seen = true; steps++; note(t.y, t.right, t.why); b.classList.add(t.y ? "y" : "n"); b.textContent = t.right; }
        if (!t.y) { sfx.no(); say(`Ой, хитається! <b>${esc(t.right)}</b>: ${esc(t.why)}.`); paint(); const c = $$(".mz-t.can")[0]; if (c) c.focus({ preventScroll: true }); return; }
        $(".mz-h").remove(); at = i; b.insertAdjacentHTML("afterbegin", `<span class="mz-h">${g.h}</span>`); sfx.pop(); say(`<b>${esc(t.right)}</b>: ${esc(t.why)}.`); paint();
        if (i < C) { $$(".mz-t").forEach(x => { x.disabled = true; x.classList.remove("can"); }); sfx.ok(); go("mz-next", "Дісталися!"); } else { const c = $$(".mz-t.can")[0]; if (c) c.focus({ preventScroll: true }); }
      };
      state().act = b => { if (b.classList.contains("mz-next")) return end(`<p>Кроків: ${steps}.</p>`); if (b.dataset.m) step(+b.dataset.m); };
      state().key = e => {
        const d = { ArrowUp: -C, ArrowDown: C, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || $(".mz-next")) return; e.preventDefault();
        if (at >= 0) return step(at + d);
        const L = $$(".mz-t").slice(C * (R - 1)), n = Math.max(0, L.indexOf(document.activeElement)); if (e.key === "ArrowUp") step(C * (R - 1) + n); else if (Math.abs(d) === 1) { const o = L.filter(x => !x.disabled); o[(Math.max(0, o.indexOf(document.activeElement)) + d + o.length) % o.length].focus(); }
      };
      say("Починайте з нижнього ряду."); paint(); focus(`[data-m="${C * (R - 1)}"]`);
    }
  });

  /* ───── Слово за шість спроб ───── */
  const KB = ["йцукенгшщзхї", "фівапролджє", "ґячсмитьбю"];
  add("word", {
    n: "Шість спроб", how: "Введіть слово й перевірте. Зелена літера стоїть на своєму місці, жовта є в слові, але деінде, сірої немає.",
    art: '<rect width="96" height="60" fill="#f4c33c"/>' + [["#2f8f5b", 0, 0], ["#fff", 1, 0], ["#e08a1e", 2, 0], ["#fff", 3, 0], ["#2f8f5b", 0, 1], ["#2f8f5b", 1, 1], ["#fff", 2, 1], ["#2f8f5b", 3, 1], ["#2f8f5b", 0, 2], ["#2f8f5b", 1, 2], ["#2f8f5b", 2, 2], ["#2f8f5b", 3, 2]].map(p => `<rect x="${15 + p[1] * 17}" y="${5 + p[2] * 17}" width="15" height="15" rx="2" fill="${p[0]}"/>`).join(""),
    css: `.arc.k-word { --bg0: #f4c33c; --fg: #2a1d02; --go: #2a1d02; --gofg: #fff; --soft: rgb(255 255 255 / .45); }
.wd { display: grid; gap: 10px; width: 100%; max-width: 560px; margin: auto; justify-items: center; } .wd-c { font: 800 clamp(19px, 4vw, 25px)/1.25 var(--f-poster); text-align: center; } .wd-g { display: grid; gap: 5px; } .wd-r { display: flex; gap: 5px; } .wd-r i { width: clamp(38px, 11vw, 50px); aspect-ratio: 1; display: grid; place-items: center; font: 800 24px/1 var(--f-poster); text-transform: uppercase; background: #fff8df; border-radius: 6px; } .wd-r i.f { box-shadow: inset 0 0 0 2px #2a1d02; }
.arc .wd .g { background: #1f7a4a; color: #fff; } .arc .wd .o { background: #b85c00; color: #fff; } .arc .wd .z { background: #6f6547; color: #fff; }
.wd-k { width: 100%; display: grid; gap: 5px; } .wd-k div { display: flex; gap: 4px; justify-content: center; } .wd-k button { flex: 1; max-width: 44px; min-width: 0; min-height: 48px; padding: 0; border: 0; border-radius: 6px; background: #fff8df; font-weight: 800; text-transform: uppercase; } .arc .wd-k .wd-ok { max-width: none; justify-self: center; min-width: 220px; margin-top: 5px; background: var(--go); text-transform: none; } .wd-k .w { max-width: 78px; flex: 1.7; font-size: 14px; text-transform: none; } .wd .arc-say { min-height: 1.6em; }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, row, cur, over, mark;
      const show = () => {
        row = 0; cur = ""; over = false; mark = {}; count(k + 1, L.length); const n = L[k][0].length;
        stage().innerHTML = `<div class="wd"><p class="wd-c">${esc(L[k][1][0].toUpperCase() + L[k][1].slice(1))}</p><div class="wd-g" role="img" aria-label="Слово з ${n} літер, шість спроб">${`<div class="wd-r">${"<i></i>".repeat(n)}</div>`.repeat(6)}</div><p class="arc-say" aria-live="polite"></p><div class="wd-k">${KB.map((r, i) => `<div>${[...r].map(c => `<button type="button" data-l="${c}">${c}</button>`).join("")}${i === 2 ? '<button type="button" class="w" data-l="back" aria-label="Стерти літеру">⌫</button>' : ""}</div>`).join("")}<button type="button" class="arc-go wd-ok" data-l="enter">Перевірити</button></div><div class="arc-acts"></div></div>`;
        say(`Літер: ${n}`);
      };
      const draw = () => { [...$$(".wd-r")[row].children].forEach((e, i) => { e.textContent = cur[i] || ""; e.className = cur[i] ? "f" : ""; }); };
      const done = ok => { over = true; note(ok, L[k][0], L[k][2]); $(".wd-k").hidden = true; ok ? sfx.ok() : sfx.no(); say(`${ok ? ["З першого разу! Це телепатія?", "Блискавично!", "Чудово!", "Добре!", "Встигли!", "Фух, на останній спробі!"][row] : "Слово сховалося добре."} <b>${esc(L[k][0])}</b>: ${esc(L[k][2])}.`); go("wd-next", k + 1 < L.length ? "Наступне слово" : "Результат"); };
      const put = c => {
        if (over) return; const w = L[k][0];
        if (c === "back") { cur = cur.slice(0, -1); return draw(); }
        if (c !== "enter") { if (cur.length < w.length) { cur += c; sfx.pop(); draw(); } return; }
        if (cur.length < w.length) return say(`У слові літер: ${w.length}. Допишіть решту.`);
        const rest = [...w].filter((x, i) => x !== cur[i]), res = [...cur].map((x, i) => x === w[i] ? "g" : "");
        [...cur].forEach((x, i) => { if (!res[i]) { const j = rest.indexOf(x); if (j >= 0) { rest.splice(j, 1); res[i] = "o"; } else res[i] = "z"; } });
        [...$$(".wd-r")[row].children].forEach((e, i) => { e.className = res[i]; }); const rank = { z: 1, o: 2, g: 3 };
        [...cur].forEach((x, i) => { if (rank[res[i]] > (rank[mark[x]] || 0)) { mark[x] = res[i]; const b = $(`[data-l="${x}"]`); if (b) b.className = res[i]; } });
        const what = cur; if (cur === w) return done(true); row++; cur = ""; if (row > 5) return done(false); sfx.no();
        say(`${esc(what)}: на місці ${res.filter(x => x === "g").length}, є деінде ${res.filter(x => x === "o").length}. Спроб лишилося: ${6 - row}`);
      };
      state().act = b => { if (b.classList.contains("wd-next")) { k++; return k < L.length ? show() : end(); } if (b.dataset.l) put(b.dataset.l); };
      state().key = e => {
        if (over || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.key.toLowerCase();
        if (e.key === "Enter") { if (document.activeElement && document.activeElement.dataset.a) return; e.preventDefault(); put("enter"); } else if (e.key === "Backspace") { e.preventDefault(); put("back"); } else if (c.length === 1 && KB.join("").includes(c)) { e.preventDefault(); put(c); }
      };
      show();
    }
  });

  /* ───── Детектор брехні ───── */
  add("lie", {
    n: "Детектор брехні", how: "Прочитайте твердження й вирішіть: правда чи брехня. Можна натискати стрілки вліво та вправо.",
    art: '<rect width="96" height="60" fill="#0d2a25"/><path d="M0 34h24l5-8 6 18 7-36 8 44 6-26 5 8h35" fill="none" stroke="#7dffb0" stroke-width="3"/><circle cx="82" cy="12" r="5" fill="#ff5a5a"/>',
    css: `.arc.k-lie { --bg0: #0d2a25; --go: #7dffb0; --gofg: #06231a; }
.li { display: grid; gap: 14px; width: 100%; max-width: 640px; margin: auto; } .li-scr { height: 96px; border-radius: 10px; background: #041511; overflow: hidden; box-shadow: inset 0 0 0 2px #1f5a4b; } .li-scr svg { width: 200%; height: 100%; animation: limove 5s linear infinite; } .li-scr path { fill: none; stroke: #7dffb0; stroke-width: 3; vector-effect: non-scaling-stroke; } .li-scr.f path { stroke: #ff6b6b; } .li-scr.f svg { animation-duration: 1.2s; }
.li-t { background: #f3fff8; color: #0b2a20; border-radius: 12px; padding: 20px 22px; display: grid; gap: 6px; min-height: 130px; align-content: center; } .li-t b { font: 800 clamp(21px, 4.4vw, 28px)/1.3 var(--f-poster); } .li-b { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .li-b button { min-height: 60px; border: 0; border-radius: 10px; font-weight: 800; font-size: 20px; } .li-b [data-v="1"] { background: #7dffb0; color: #06231a; } .li-b [data-v="0"] { background: #ff8a7a; color: #350a04; }
@keyframes limove { to { transform: translateX(-50%); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, open;
      const wave = f => { let d = "M0 48"; for (let x = 0; x < 800; x += 20) d += `L${x + 10} ${48 + (f ? [-38, 30, -20, 40][x / 20 % 4] : [0, 0, -14, 10][x / 20 % 4])}L${x + 20} 48`; return `<svg viewBox="0 0 800 96" preserveAspectRatio="none"><path d="${d}"/></svg>`; };
      const show = () => {
        open = true; count(k + 1, L.length);
        stage().innerHTML = `<div class="li"><div class="li-scr" aria-hidden="true">${wave(0)}</div><div class="li-t"><span>${esc(g.who)} каже:</span><b>${esc(L[k][0])}</b></div><div class="li-b"><button type="button" data-v="1">Правда</button><button type="button" data-v="0">Брехня</button></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      };
      const pick = v => {
        if (!open) return; open = false; const x = L[k], ok = v === x[1]; note(ok, x[0], (x[1] ? "Правда: " : "Брехня: ") + x[2]); ok ? sfx.ok() : sfx.no();
        if (!x[1]) { $(".li-scr").classList.add("f"); $(".li-scr").innerHTML = wave(1); }
        $(".li-b").hidden = true; say(`<b>${ok ? "Так" : "Ні"}, це ${x[1] ? "правда" : "брехня"}.</b> ${esc(x[2][0].toUpperCase() + x[2].slice(1))}.`); go("li-next", k + 1 < L.length ? "Наступне твердження" : "Вердикт");
      };
      state().act = b => { if (b.classList.contains("li-next")) { k++; return k < L.length ? (show(), focus("[data-v]")) : end(); } if (b.dataset.v) pick(+b.dataset.v); };
      state().key = e => { const v = { ArrowLeft: 1, ArrowRight: 0 }[e.key]; if (v !== undefined && open) { e.preventDefault(); pick(v); } };
      show();
    }
  });

  /* ───── Пари на час ───── */
  add("pairs", {
    n: "Пари на час", how: "Торкніться слова ліворуч, а тоді його пари праворуч. Час лише для рекорду: він не завершить гру.",
    art: '<rect width="96" height="60" fill="#79c4d6"/>' + [[8, "#173a5e"], [25, "#d64545"], [42, "#e9a21f"]].map((p, i) => `<rect x="8" y="${p[0]}" width="26" height="11" rx="3" fill="${p[1]}"/><rect x="62" y="${[25, 8, 42][i]}" width="26" height="11" rx="3" fill="${p[1]}"/><path d="M34 ${p[0] + 5.5}L62 ${[25, 8, 42][i] + 5.5}" stroke="${p[1]}" stroke-width="3"/>`).join(""),
    css: `.arc.k-pairs { --bg0: #79c4d6; --fg: #0c2a3a; --go: #0c2a3a; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.pr { display: grid; gap: 14px; width: 100%; max-width: 700px; margin: auto; } .pr-t { justify-self: center; font: 800 30px/1 var(--f-poster); font-variant-numeric: tabular-nums; } .pr-g { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 26px; } .pr-c { display: grid; gap: 8px; align-content: start; } .pr-c button { min-height: 56px; padding: 6px 10px; border: 3px solid transparent; border-radius: 10px; background: #fff; font-weight: 700; line-height: 1.2; overflow-wrap: anywhere; } .pr-c button.sel { border-color: #0c2a3a; } .pr-c button.bad { animation: prbad .35s; }
.pr-c .p0:disabled { background: #173a5e; color: #fff; } .pr-c .p1:disabled { background: #a32a2a; color: #fff; } .pr-c .p2:disabled { background: #ffd166; } .pr-c .p3:disabled { background: #1c6b46; color: #fff; } .pr-c .p4:disabled { background: #5d3a94; color: #fff; } .pr-c .x:disabled { background: none; border: 2px dashed; text-decoration: line-through; }
@keyframes prbad { 25%, 75% { transform: translateX(-7px); } 50% { transform: translateX(7px); } } @media (max-width: 640px) { .pr-g { gap: 8px 12px; } .pr-c button { font-size: 15px; padding: 5px; } }`,
    run(g) {
      let k = 0, sel, left, bad, busy = 0, t0 = Date.now(), gone = 0;
      const clock = () => { const s = gone + (left ? Math.floor((Date.now() - t0) / 1000) : 0), e = $(".pr-t"); if (e) e.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); return s; };
      const show = () => {
        const S = g.sets[k]; sel = null; left = S.p.length; bad = new Set(); t0 = Date.now(); count(k + 1, g.sets.length);
        const A = shuffle(S.p.map((p, i) => i)), B = shuffle([...S.p.map((p, i) => i), ...S.x.map((x, i) => -1 - i)]);
        stage().innerHTML = `<div class="pr"><p class="arc-q">${esc(g.q)}</p><p class="pr-t" aria-hidden="true"></p><div class="pr-g"><div class="pr-c">${A.map(i => `<button type="button" data-a1="${i}" aria-pressed="false">${esc(S.p[i][0])}</button>`).join("")}</div><div class="pr-c">${B.map(i => `<button type="button" data-b1="${i}">${esc(i < 0 ? S.x[-1 - i] : S.p[i][1])}</button>`).join("")}</div></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
        clock();
      };
      const iv = setInterval(clock, 500); state().off.push(() => clearInterval(iv));
      state().act = b => {
        const S = g.sets[k];
        if (b.classList.contains("pr-next")) { k++; return k < g.sets.length ? (show(), focus("[data-a1]")) : end(`<p>Час: ${Math.floor(gone / 60)}:${String(gone % 60).padStart(2, "0")}</p>`); }
        if (b.dataset.a1) { sel = +b.dataset.a1; $$("[data-a1]").forEach(x => { x.classList.toggle("sel", x === b); x.setAttribute("aria-pressed", x === b); }); return sfx.pop(); }
        if (!b.dataset.b1) return; if (sel === null) return say("Спершу виберіть слово ліворуч.");
        const j = +b.dataset.b1, p = S.p[sel];
        if (j !== sel) { bad.add(sel); sfx.no(); b.classList.remove("bad"); void b.offsetWidth; b.classList.add("bad"); if (j < 0) { b.disabled = true; b.classList.add("x"); } return say(j < 0 ? `«${esc(b.textContent)}» — запис із помилкою. Шукайте інший.` : `«${esc(p[0])}» має іншу пару.`); }
        const a = $(`[data-a1="${sel}"]`); [a, b].forEach(x => { x.disabled = true; x.className = "p" + sel; }); note(!bad.has(sel), p[0] + " — " + p[1], p[2]); sfx.ok(); say(`<b>${esc(p[1])}</b>: ${esc(p[2])}`); sel = null; 
        if (left === 1) gone = clock(); left--; if (!left) { $$("[data-b1]").forEach(x => { x.disabled = true; if (+x.dataset.b1 < 0) x.classList.add("x"); }); go("pr-next", k + 1 < g.sets.length ? "Наступний набір" : "Результат"); }
      };
      show();
    }
  });

  /* ───── Конструктор: скласти з деталей ───── */
  add("build", {
    n: "Конструктор", how: "Торкайтеся деталей у потрібному порядку. Зайві лишіть у коробці, а помилкову деталь можна зняти дотиком.",
    art: '<rect width="96" height="60" fill="#2f5aa8"/><path d="M0 15h96M0 30h96M0 45h96M16 0v60M32 0v60M48 0v60M64 0v60M80 0v60" stroke="#4a74bf"/><path d="M12 20h22v6a4 4 0 1 1 0 8v6H12z" fill="#ffb84d"/><path d="M38 20h20v6a4 4 0 1 1 0 8v6H38v-6a4 4 0 0 0 0-8z" fill="#fff"/><path d="M66 24h20v20H66v-6a4 4 0 0 0 0-8z" fill="#ff7f6b" transform="rotate(9 76 34)"/>',
    css: `.arc.k-build { --bg0: #2f5aa8; --go: #ffb84d; --gofg: #2a1a02; background-image: linear-gradient(rgb(255 255 255 / .09) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255 / .09) 1px, transparent 1px); background-size: 28px 28px; }
.bl { display: grid; gap: 20px; width: 100%; max-width: 680px; margin: auto; } .bl-c { text-align: center; font: 800 clamp(22px, 5vw, 32px)/1.25 var(--f-poster); } .bl-s, .bl-p { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; } .bl-s { min-height: 72px; } .bl-s > * { min-width: 64px; min-height: 66px; padding: 8px 12px; border-radius: 8px; font-size: 23px !important; font-weight: 800 !important; } .bl-s i { border: 2px dashed rgb(255 255 255 / .7); } .bl-s button { border: 0; background: var(--go); color: var(--gofg); } .bl-s.ok { gap: 0; } .bl-s.ok button { border-radius: 0; min-width: 0; padding: 8px 2px; } .bl-s.ok.sp button { padding: 8px 6px; } .bl-s.ok button:first-child { border-radius: 8px 0 0 8px; padding-left: 14px; } .bl-s.ok button:last-child { border-radius: 0 8px 8px 0; padding-right: 14px; }
.bl-p { padding: 16px; border-radius: 12px; background: rgb(10 28 66 / .45); min-height: 92px; } .bl-p button { min-width: 60px; min-height: 58px; padding: 6px 14px; border: 0; border-radius: 8px; background: #fff; color: #14284f; font-size: 21px; font-weight: 800; } .bl-p button:disabled { opacity: .18; }`,
    run(g) {
      const L = shuffle(g.items), j = g.j || ""; let k = 0, P, S, miss, over;
      const draw = () => { const n = L[k][1].length; $(".bl-s").innerHTML = Array.from({ length: n }, (_, i) => S[i] === undefined ? "<i></i>" : `<button type="button" data-s="${i}"${over ? " disabled" : ` aria-label="Зняти деталь ${esc(P[S[i]])}"`}>${esc(P[S[i]])}</button>`).join(""); $$("[data-p]").forEach((b, i) => { b.disabled = over || S.includes(i); }); };
      const show = () => {
        miss = over = false; S = []; P = shuffle([...L[k][1], ...L[k][2]]); count(k + 1, L.length);
        stage().innerHTML = `<div class="bl"><p class="arc-q">${esc(g.q)}</p><p class="bl-c">${esc(L[k][0][0].toUpperCase() + L[k][0].slice(1))}</p><div class="bl-s${j ? " sp" : ""}"></div><div class="bl-p">${P.map((t, i) => `<button type="button" data-p="${i}">${esc(t)}</button>`).join("")}</div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`; draw();
      };
      state().act = b => {
        if (b.classList.contains("bl-next")) { k++; return k < L.length ? (show(), focus("[data-p]")) : end(); }
        if (b.dataset.s) { S.splice(+b.dataset.s, 1); sfx.pop(); return draw(); }
        if (!b.dataset.p) return; S.push(+b.dataset.p); const W = L[k][1];
        if (S.length < W.length) { sfx.pop(); draw(); return focus("[data-p]:not(:disabled)"); }
        if (S.every((p, i) => P[p] === W[i])) { over = true; draw(); $(".bl-s").classList.add("ok"); note(!miss, W.join(j), L[k][3]); sfx.ok(); say(`<b>${esc(W.join(j))}</b>: ${esc(L[k][3])}`); return go("bl-next", k + 1 < L.length ? "Наступне" : "Результат"); }
        miss = true; sfx.no(); let n = 0; while (P[S[n]] === W[n]) n++; const was = S.map(p => P[p]).join(j); S = S.slice(0, n); draw(); say(`«${esc(was)}» — не тримається. ${n ? "Правильний початок лишився на місці." : "Почніть з іншої деталі."}`); focus("[data-p]:not(:disabled)");
      };
      show();
    }
  });
})();
