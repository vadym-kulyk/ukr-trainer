/* Ігри до тем: восьма сімка видів (колесо, філворд, детектив, хрестики-нулики, змійка, пенальті, перехрестя).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data8.js. Правила ті самі: програти не можна,
   на сервер нічого не надсилаємо, зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const { $, $$, stage, esc, shuffle, focus, sfx, count, note, end, state, add } = window.MGArc.kit;
  const say = h => { $(".arc-say").innerHTML = h; };
  const btn = (cls, text) => `<button type="button" class="arc-go ${cls}">${text}</button>`;
  const act = h => { $(".arc-acts").innerHTML = h; };
  const go = (cls, text) => { act(btn(cls, text)); focus("." + cls); };
  const digits = sel => e => { const b = $$(sel)[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
  const jolt = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
  const cap = s => esc(s[0].toUpperCase() + s.slice(1)) + (/[.?!]$/.test(s) ? "" : ".");
  const up = s => s[0].toUpperCase() + s.slice(1);
  const fill = (s, x) => s.includes("_") ? up(s.replace("_", x)) : `${s} — ${x}`;
  const gap = s => esc(s.replace(/_\.$/, "…").replace("_", "…"));
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const tailp = '<p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div>';

  /* ───── Колесо фортуни ───── */
  add("wheel", {
    n: "Колесо фортуни", how: "Крутіть колесо. Який сектор випаде, такий приклад і шукайте серед чотирьох карток.",
    art: '<rect width="96" height="60" fill="#3d1766"/><circle cx="48" cy="32" r="25" fill="#fff"/><path d="M48 32V9a23 23 0 0 1 20 11.500z" fill="#ffc93c"/><path d="M48 32l20-11.500a23 23 0 0 1 0 23z" fill="#ff6b8b"/><path d="M48 32l20 11.500A23 23 0 0 1 48 55z" fill="#4cc9b0"/><path d="M48 32v23a23 23 0 0 1-20-11.500z" fill="#ffc93c"/><path d="M48 32L28 43.500a23 23 0 0 1 0-23z" fill="#ff6b8b"/><path d="M48 32L28 20.500A23 23 0 0 1 48 9z" fill="#4cc9b0"/><circle cx="48" cy="32" r="5" fill="#3d1766"/><path d="M42 1h12l-6 11z" fill="#fff"/>',
    css: `.arc.k-wheel { --bg0: #3d1766; --go: #ffc93c; --gofg: #241000; }
.kf { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; justify-items: center; width: 100%; max-width: 720px; margin: auto; } .kf-w { position: relative; width: min(52vw, 210px); aspect-ratio: 1; } .kf-d { width: 100%; height: 100%; border: 7px solid #fff; border-radius: 50%; transform: rotate(var(--a, 0deg)); transition: transform var(--t, 1.2s) cubic-bezier(.15, .7, .2, 1); } .kf-w::before { content: ""; position: absolute; z-index: 1; top: -9px; left: calc(50% - 13px); border: 13px solid transparent; border-top: 25px solid #fff; border-bottom: 0; filter: drop-shadow(0 2px 0 #3d1766); } .kf-w::after { content: ""; position: absolute; inset: 42%; border-radius: 50%; background: #fff; }
.kf-l { display: flex; flex-wrap: wrap; justify-content: center; gap: 7px; } .kf-l span { display: flex; align-items: center; gap: 7px; padding: 5px 12px; border-radius: 16px; background: rgb(255 255 255 / .13); font-weight: 700; font-size: 15px; } .kf-l i { width: 14px; height: 14px; border-radius: 50%; background: var(--c); } .kf-l .on { background: #fff; color: #241000; }
.kf-o { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; width: 100%; } .kf-o:empty { display: none; } .kf-o button { min-height: 62px; padding: 8px; border: 0; border-radius: 12px; background: #fff; color: #241000; font-weight: 800; font-size: clamp(16px, 4.400vw, 21px) !important; overflow-wrap: anywhere; } .kf-o button:hover:not(:disabled) { background: #ffeeb8; } .kf-o .no { background: #a994bd; text-decoration: line-through; } .kf-o .ok { background: #ffc93c; }`,
    run(g) {
      const C = ["#ffc93c", "#ff6b8b", "#4cc9b0", "#7ab8ff", "#ff9f5a"], S = g.sec, n = S.length, W = 360 / (n * 2), P = S.map((_, i) => shuffle(g.items.filter(x => x[1] === i)));
      const per = n === 3 ? 3 : 2, L = shuffle(S.flatMap((_, i) => P[i].slice(0, per))); let k = 0, turn = 0, miss, open = false, spin = false, t = 0;
      state().off.push(() => clearTimeout(t));
      const ring = Array.from({ length: n * 2 }, (_, i) => `${C[i % n]} ${i * W}deg ${(i + 1) * W}deg`).join(",");
      stage().innerHTML = `<div class="kf"><p class="arc-q">${esc(g.q)}</p><div class="kf-w" aria-hidden="true"><div class="kf-d" style="background:conic-gradient(${ring})"></div></div><div class="kf-l">${S.map((s, i) => `<span style="--c:${C[i]}"><i></i>${esc(s)}</span>`).join("")}</div><div class="kf-o"></div>${tailp}</div>`;
      const ready = () => { $(".kf-o").innerHTML = ""; $$(".kf-l span").forEach(x => x.classList.remove("on")); say(""); count(k + 1, L.length); go("kf-spin", k ? "Крутити ще" : "Крутити колесо"); };
      const land = () => {
        spin = false; open = true; miss = false; const s = L[k][1]; $$(".kf-l span")[s].classList.add("on"); say(`Випало: <b>${esc(S[s])}</b>. Знайдіть такий приклад.`);
        $(".kf-o").innerHTML = shuffle([L[k], ...shuffle(g.items.filter(x => x[1] !== s)).slice(0, 3)]).map(x => `<button type="button" data-o="${x[1] === s ? 1 : 0}" data-h="${x[1]}">${gap(x[0])}</button>`).join(""); focus(".kf-o button");
      };
      state().act = b => {
        if (b.classList.contains("kf-next")) { k++; return k < L.length ? ready() : end("<p>Колесо втомилося. Ви — ні.</p>"); }
        if (b.classList.contains("kf-spin")) {
          if (spin || open) return; spin = true; act(""); sfx.pop(); const s = L[k][1] + (Math.random() < .5 ? n : 0), stop = 360 - (s + .25 + Math.random() * .5) * W, calm = still();
          turn = Math.ceil(turn / 360) * 360 + (calm ? 0 : 1080) + stop; const d = $(".kf-d"); d.style.setProperty("--t", calm ? "0s" : "1.200s"); d.style.setProperty("--a", turn + "deg"); t = setTimeout(land, calm ? 0 : 1250); return;
        }
        if (!b.dataset.o || !open) return; b.disabled = true;
        if (b.dataset.o === "0") { miss = true; b.classList.add("no"); sfx.no(); say(`Ні, тут інший сектор: ${esc(S[+b.dataset.h])}. А випало: <b>${esc(S[L[k][1]])}</b>.`); return focus(".kf-o button:not(:disabled)"); }
        open = false; b.classList.add("ok"); $$(".kf-o button").forEach(x => { x.disabled = true; }); sfx.ok(); const [w, s, why, full] = L[k]; note(!miss, `${full || w} — ${S[s]}`, why); say(`${full ? `<b>${esc(full)}</b>. ` : ""}${cap(why)}`); go("kf-next", k + 1 < L.length ? "Далі" : "Результат");
      };
      state().key = digits(".kf-o button"); ready();
    }
  });

  /* ───── Філворд ───── */
  add("seek", {
    n: "Філворд", how: "Слова сховалися в сітці зліва направо або згори вниз. Торкніться першої літери слова, а потім останньої.",
    art: '<rect width="96" height="60" fill="#cdeee2"/><g fill="#fff"><path d="M20 4h12v12H20zM34 4h12v12H34zM48 4h12v12H48zM62 4h12v12H62zM20 18h12v12H20zM34 18h12v12H34zM48 18h12v12H48zM62 18h12v12H62zM20 32h12v12H20zM34 32h12v12H34zM48 32h12v12H48zM62 32h12v12H62zM20 46h12v12H20zM34 46h12v12H34zM48 46h12v12H48zM62 46h12v12H62z"/></g><rect x="18" y="17" width="58" height="14" rx="7" fill="none" stroke="#e4572e" stroke-width="4"/><rect x="47" y="2" width="14" height="57" rx="7" fill="none" stroke="#0b5345" stroke-width="4"/>',
    css: `.arc.k-seek { --bg0: #cdeee2; --fg: #0b3b31; --go: #0b5345; --gofg: #fff; --soft: rgb(255 255 255 / .6); }
.fw { display: grid; grid-template-columns: minmax(0, 1fr); gap: 13px; width: 100%; max-width: 800px; margin: auto; } .fw > .arc-q { grid-column: 1 / -1; } .fw-g { display: grid; grid-template-columns: repeat(9, 1fr); gap: 3px; width: 100%; max-width: 440px; margin: 0 auto; } .fw-g button { aspect-ratio: 1; min-width: 0; padding: 0; border: 0; border-radius: 6px; background: #fff; font-weight: 800; font-size: clamp(17px, 5vw, 23px) !important; line-height: 1; } .fw-g button:hover { background: #fff3c4; } .fw-g .on { background: #ffc93c; } .fw-g .ok { background: #0b5345; color: #fff; } .fw-g .tip { outline: 3px solid #e4572e; outline-offset: -3px; }
.fw-s { display: grid; grid-template-columns: 1fr 1fr; gap: 7px; } .fw-c { padding: 8px 10px; font-size: 16px; line-height: 1.3; overflow-wrap: anywhere; border-left: 5px solid #e4572e; background: #fff; font-weight: 600; } .fw-c b { display: block; } .fw-c.ok { border-color: #0b5345; background: #e8f8f1; } @media (min-width: 760px) { .fw { grid-template-columns: 440px minmax(0, 1fr); } .fw-s { grid-template-columns: 1fr; } .fw-c { padding: 10px 14px; font-size: 18px; } }`,
    run(g) {
      const N = 9, ABC = "АБВГДЕЖЗИКЛМНОПРСТУХЦЧШЮЯІ", L = shuffle(g.items), all = L.reduce((s, r) => s + r.length, 0); let k = 0, seen = 0, B, A, first, D, miss, tip;
      const lay = words => {
        for (let z = 0; z < 300; z++) {
          const m = Array(N * N).fill(""), pos = []; let good = true;
          for (const w of [...words].sort((a, b) => b.length - a.length)) {
            let put = null;
            for (let q = 0; q < 60 && !put; q++) { const v = Math.random() < .4, a = Math.floor(Math.random() * N), b = Math.floor(Math.random() * (N - w.length + 1)), c = [...w].map((_, i) => v ? (b + i) * N + a : a * N + b + i); if (c.every((x, i) => !m[x] || m[x] === w[i]) && c.some(x => !m[x])) put = c; }
            if (!put) { good = false; break; } put.forEach((x, i) => { m[x] = w[i]; }); pos.push([w, put]);
          }
          if (good) return [m, pos];
        }
        const m = Array(N * N).fill(""), pos = words.map((w, r) => { const s = Math.floor(Math.random() * (N - w.length + 1)), c = [...w].map((_, i) => r * N + s + i); c.forEach((x, i) => { m[x] = w[i]; }); return [w, c]; }); return [m, pos];
      };
      const clues = () => { $(".fw-s").innerHTML = L[k].map(([c, w], i) => `<div class="fw-c${D[i] ? " ok" : ""}">${esc(c)}${D[i] ? `<b>${esc(w.toLowerCase())}</b>` : ""}</div>`).join(""); };
      const show = () => {
        D = L[k].map(() => 0); miss = L[k].map(() => 0); first = -1; tip = -1; count(seen + 1, all); [B, A] = lay([...L[k].map(x => x[1]), ...L[k].map(x => x[3]).filter(Boolean)]); B = B.map(x => x || ABC[Math.floor(Math.random() * ABC.length)]);
        stage().innerHTML = `<div class="fw"><p class="arc-q">${esc(g.q)}</p><div class="fw-g">${B.map((c, i) => `<button type="button" data-o="${i}" aria-label="${c}, рядок ${Math.floor(i / N) + 1}, стовпець ${i % N + 1}">${c}</button>`).join("")}</div><div><div class="fw-s"></div>${tailp}</div></div>`; clues(); act('<button type="button" class="arc-alt fw-tip">Підказка</button>');
      };
      state().act = b => {
        if (b.classList.contains("fw-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Сітка розгадана. Літери розходяться по домівках.</p>"); }
        const cells = $$("[data-o]");
        if (b.classList.contains("fw-tip")) { const i = D.indexOf(0); if (i < 0) return; miss[i] = 1; cells.forEach(x => x.classList.remove("tip")); cells[A.find(x => x[0] === L[k][i][1])[1][0]].classList.add("tip"); return say(`Обведено першу літеру: «${esc(L[k][i][0])}».`); }
        if (!b.dataset.o || !D.includes(0)) return; const i = +b.dataset.o;
        if (first < 0) { first = i; b.classList.add("on"); sfx.pop(); return say("Тепер торкніться останньої літери."); }
        const lo = Math.min(first, i), hi = Math.max(first, i), same = lo === hi; cells[first].classList.remove("on"); first = -1; if (same) return say("");
        const hit = A.find(([, c]) => c[0] === lo && c[c.length - 1] === hi); if (!hit) { sfx.no(); return say("Тут потрібного слова немає. Помилкою це не вважаємо."); }
        const j = L[k].findIndex(x => x[1] === hit[0]);
        if (j < 0) { const q = L[k].findIndex(x => x[3] === hit[0]); miss[q] = 1; sfx.no(); return say(`Пастка! «${esc(hit[0].toLowerCase())}» — неправильно. Шукайте ще.`); }
        if (D[j]) return; D[j] = 1; seen++; hit[1].forEach(x => { cells[x].classList.add("ok"); cells[x].classList.remove("tip"); }); sfx.ok(); const [c, w, why] = L[k][j]; note(!miss[j], `${c} — ${w.toLowerCase()}`, why); clues(); say(cap(why)); count(Math.min(seen + 1, all), all);
        if (!D.includes(0)) go("fw-next", k + 1 < L.length ? "Наступна сітка" : "Результат");
      };
      state().key = e => { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -N, ArrowDown: N }[e.key], a = document.activeElement; if (!d || !a || !a.dataset.o) return; const b = $$("[data-o]")[+a.dataset.o + d]; if (b) { e.preventDefault(); b.focus(); } };
      show(); focus("[data-o]");
    }
  });

  /* ───── Детектив ───── */
  add("sus", {
    n: "Детектив", how: "Свідок дає прикмети. Після кожної позначте всіх, хто під неї не підходить, і відпустіть їх. Винним буде останній.",
    art: '<rect width="96" height="60" fill="#c99e67"/><path d="M8 8h22v28H8zM37 5h22v28H37zM66 9h22v28H66z" fill="#fff"/><g fill="#4a2c17"><circle cx="19" cy="18" r="5"/><path d="M11 33q8-13 16 0zM40 30q8-13 16 0zM69 34q8-13 16 0z"/><circle cx="48" cy="15" r="5"/><circle cx="77" cy="19" r="5"/></g><path d="M19 8l29-3 29 4" fill="none" stroke="#c1121f" stroke-width="2"/><circle cx="50" cy="36" r="14" fill="none" stroke="#14213d" stroke-width="5"/><path d="M60 46l10 11" stroke="#14213d" stroke-width="6"/>',
    css: `.arc.k-sus { --bg0: #c99e67; --fg: #2b1708; --go: #2b1708; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.dv { display: grid; grid-template-columns: minmax(0, 1fr); gap: 15px; width: 100%; max-width: 720px; margin: auto; } .dv-c { display: grid; gap: 6px; margin: 0; padding: 16px 18px 16px 40px; background: #fff9db; font-weight: 600; font-size: 18px; } .dv-c li:last-child { font-weight: 800; }
.dv-g { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 10px; } .dv-g button { position: relative; min-height: 88px; padding: 24px 6px 10px; border: 0; background: #fff; font-weight: 800; font-size: clamp(14px, 4vw, 21px) !important; overflow-wrap: anywhere; box-shadow: 0 3px 0 #8d6a3f; } .dv-g button::before { content: ""; position: absolute; top: 7px; left: calc(50% - 6px); width: 12px; height: 12px; border-radius: 50%; background: #c1121f; } .dv-g button:nth-child(odd) { transform: rotate(-1.200deg); } .dv-g button:nth-child(even) { transform: rotate(1deg); } .dv-g button:hover:not(:disabled) { background: #fff3cf; } .dv-g [aria-pressed="true"] { background: #2b1708; color: #fff; } .dv-g [aria-pressed="true"]:hover:not(:disabled) { background: #4a2c17; } .dv-g .out { opacity: .45; text-decoration: line-through; box-shadow: none; } .dv-g .got { background: #ffd23f; outline: 4px solid #c1121f; } @media (min-width: 641px) { .dv-g { grid-template-columns: repeat(3, 1fr); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, c, W, miss, open;
      const out = i => { let s = 1; return i === 0 ? 99 : L[k][1].findIndex(x => i < (s += x[1])); };
      const clues = () => { $(".dv-c").innerHTML = L[k][1].slice(0, c + 1).map(x => `<li>${esc(x[0])}</li>`).join(""); };
      const show = () => { c = 0; miss = false; open = true; W = shuffle(L[k][0].map((w, i) => [w, out(i)])); count(k + 1, L.length); stage().innerHTML = `<div class="dv"><p class="arc-q">${esc(g.q)}</p><ol class="dv-c" aria-live="polite"></ol><div class="dv-g">${W.map(([w], i) => `<button type="button" data-o="${i}" aria-pressed="false">${esc(w)}</button>`).join("")}</div>${tailp}</div>`; clues(); act(btn("dv-ok", "Відпустити позначених")); };
      state().act = b => {
        if (b.classList.contains("dv-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Усі справи розкрито. Лупу можна сховати в шухляду.</p>"); }
        if (!open) return;
        if (b.dataset.o) { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); sfx.pop(); return say(""); }
        if (!b.classList.contains("dv-ok")) return; const B = $$("[data-o]"), on = B.filter(x => x.getAttribute("aria-pressed") === "true"); if (!on.length) return say("Позначте тих, хто не підходить під останню прикмету.");
        const wrong = on.filter(x => W[+x.dataset.o][1] !== c), left = B.filter((x, i) => W[i][1] === c && x.getAttribute("aria-pressed") !== "true").length;
        if (wrong.length) { miss = true; sfx.no(); wrong.forEach(x => x.setAttribute("aria-pressed", "false")); return say(`Зачекайте! Під прикмету підходить: ${wrong.map(x => esc(W[+x.dataset.o][0])).join(", ")}. Таких не відпускаємо.`); }
        if (left) { miss = true; sfx.no(); return say(`Не поспішайте: відпустити треба ще ${left}.`); }
        on.forEach(x => { x.setAttribute("aria-pressed", "false"); x.disabled = true; x.classList.add("out"); }); c++; sfx.ok();
        if (c < L[k][1].length) { clues(); say("Алібі підтверджено. Свідок пригадує ще дещо."); return focus("[data-o]:not(:disabled)"); }
        open = false; const f = B.find(x => !x.disabled); f.disabled = true; f.classList.add("got"); note(!miss, `${L[k][0][0]}: ${L[k][1].map(x => x[0].replace(/\.$/, "").toLowerCase()).join("; ")}`, L[k][2]); say(`Упіймано: <b>${esc(L[k][0][0])}</b>. ${cap(L[k][2])}`); go("dv-next", k + 1 < L.length ? "Наступна справа" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Хрестики-нулики ───── */
  add("xo", {
    n: "Хрестики-нулики", how: "Виберіть клітинку й дайте відповідь. Правильна ставить ваш хрестик, хибна дарує клітинку ботові.",
    art: '<rect width="96" height="60" fill="#16235a"/><path d="M38 4v52M58 4v52M22 21h52M22 39h52" stroke="#fff" stroke-width="3"/><g stroke="#ffd447" stroke-width="4" stroke-linecap="round"><path d="M26 7l8 9M34 7l-8 9M44 26l8 8M52 26l-8 8M62 44l8 9M70 44l-8 9"/></g><g fill="none" stroke="#7fe0ff" stroke-width="4"><circle cx="66" cy="12" r="5"/><circle cx="30" cy="48" r="5"/></g>',
    css: `.arc.k-xo { --bg0: #16235a; --go: #ffd447; --gofg: #1d1500; }
.xo { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; justify-items: center; width: 100%; max-width: 720px; margin: auto; } .xo-t { font-weight: 800; font-size: 19px; } .xo-g { display: grid; grid-template-columns: repeat(3, 1fr); gap: 5px; width: 235px; background: #fff; } .xo-g button { aspect-ratio: 1; padding: 0; border: 0; background: #16235a; color: #fff; font: 800 44px/1 var(--f-poster) !important; } .xo-g button:hover:not(:disabled) { background: #2b3d8a; } .xo-g .on { background: #4257b5; } .xo-g .x { color: #ffd447; } .xo-g .o { color: #7fe0ff; } .xo-g .win { background: #ffd447; color: #16235a; } .xo-g .win.o { background: #7fe0ff; }
.xo-q { display: grid; gap: 12px; width: 100%; } .xo-q p { padding: 18px 14px; background: #fff; color: #14193a; text-align: center; font: 800 clamp(19px, 5vw, 25px)/1.4 var(--f-poster); } .xo-q div { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .xo-q div button { min-height: 60px; padding: 6px 8px; border: 0; border-radius: 10px; background: #dfe6ff; color: #14193a; font-weight: 800; font-size: clamp(16px, 4.400vw, 21px) !important; overflow-wrap: anywhere; } .xo-q div button:hover { background: #fff; }`,
    run(g) {
      const Q = shuffle(g.items), M = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]; let r = 0, me = 0, bot = 0, F, cur = -1, over;
      const line = s => M.find(m => m.every(i => F[i] === s)), free = () => F.map((x, i) => x ? -1 : i).filter(i => i >= 0);
      const paint = () => { const w = line("x") || line("o"); $$(".xo-g button").forEach((b, i) => { const s = F[i]; b.textContent = s === "x" ? "×" : s === "o" ? "○" : ""; b.className = [s, w && w.includes(i) ? "win" : "", i === cur ? "on" : ""].join(" ").trim(); b.disabled = !!s || over || cur >= 0; b.setAttribute("aria-label", `Клітинка ${i + 1}: ${s === "x" ? "ваш хрестик" : s === "o" ? "нулик бота" : "вільна"}`); }); $(".xo-t").textContent = `Ви ${me} : ${bot} бот`; };
      const show = () => { F = Array(9).fill(""); cur = -1; over = false; count(r + 1, 3); stage().innerHTML = `<div class="xo"><p class="arc-q">${esc(g.q)}</p><p class="xo-t"></p><div class="xo-g">${Array.from({ length: 9 }, (_, i) => `<button type="button" data-s="${i}"></button>`).join("")}</div><div class="xo-q"></div>${tailp}</div>`; paint(); say("Ваш хід: виберіть клітинку."); };
      const move = () => { const f = free(); if (!f.length) return; const near = s => f.find(i => M.some(m => m.includes(i) && m.filter(j => F[j] === s).length === 2)), w = near("o"), d = near("x"); F[w !== undefined ? w : d !== undefined && Math.random() < .5 ? d : shuffle(f)[0]] = "o"; };
      const done = () => { const x = line("x"), o = line("o"); if (!x && !o && free().length) return ""; over = true; if (x) me++; else if (o) bot++; return x ? "Лінія! Партія ваша." : o ? "Бот склав лінію. Реванш?" : "Нічия, поле скінчилося."; };
      state().act = b => {
        if (b.classList.contains("xo-next")) { r++; return r < 3 ? (show(), focus("[data-s]")) : end(`<p>Рахунок матчу: ${me} : ${bot}. ${me > bot ? "Бот просить не розголошувати." : me === bot ? "Бойова нічия!" : "Боту просто пощастило."}</p>`); }
        if (b.dataset.s && cur < 0 && !over) { cur = +b.dataset.s; if (F[cur]) { cur = -1; return; } sfx.pop(); paint(); say(""); $(".xo-q").innerHTML = `<p>${gap(Q[0][0])}</p><div>${shuffle([[Q[0][1], 1], [Q[0][2], 0]]).map(([t, x]) => `<button type="button" data-o="${x}">${esc(t)}</button>`).join("")}</div>`; return focus("[data-o]"); }
        if (!b.dataset.o || cur < 0) return; const ok = b.dataset.o === "1", q = Q.shift(); Q.splice(ok ? Q.length : Math.min(5, Q.length), 0, q); F[cur] = ok ? "x" : "o"; cur = -1; sfx[ok ? "ok" : "no"](); note(ok, fill(q[0], q[1]), q[3]);
        let fin = done(); if (!fin && ok) { move(); fin = done(); } $(".xo-q").innerHTML = ""; paint(); say(`${ok ? "Хрестик ваш." : `Правильно: <b>${esc(q[1])}</b>.`} ${cap(q[3])}${fin ? ` <b>${fin}</b>` : ""}`);
        if (fin) go("xo-next", r < 2 ? "Нова партія" : "Результат"); else focus("[data-s]:not(:disabled)");
      };
      state().key = e => digits(cur >= 0 ? "[data-o]" : "[data-s]")(e); show(); focus("[data-s]");
    }
  });

  /* ───── Змійка ───── */
  add("snake", {
    n: "Змійка", how: "Ведіть змійку до яблука з правильною відповіддю: стрілками або дотиком до самої відповіді. Стіни й хвіст безпечні.",
    art: '<rect width="96" height="60" fill="#a9c23f"/><path d="M12 14h40v16H24v16h34" fill="none" stroke="#1f3010" stroke-width="9"/><path d="M58 41h9v10h-9z" fill="#1f3010"/><circle cx="64" cy="44" r="1.500" fill="#a9c23f"/><circle cx="82" cy="46" r="7" fill="#c1121f"/><path d="M82 39q1-6 6-6" fill="none" stroke="#1f3010" stroke-width="3"/><circle cx="76" cy="16" r="7" fill="#c1121f"/>',
    css: `.arc.k-snake { --bg0: #a9c23f; --fg: #18260a; --go: #18260a; --gofg: #fff; --soft: rgb(255 255 255 / .45); }
.zk { display: grid; grid-template-columns: minmax(0, 1fr); gap: 12px; width: 100%; max-width: 780px; margin: auto; } .zk-q { text-align: center; font: 800 clamp(19px, 5vw, 26px)/1.35 var(--f-poster); } .zk-m { display: grid; gap: 12px; justify-items: center; } .zk-b { position: relative; width: min(66vw, 300px); aspect-ratio: 1; border: 5px solid #18260a; background: #c5d96a; overflow: hidden; } .zk-b i { position: absolute; width: 11.111%; height: 11.111%; left: calc(var(--x) * 11.111%); top: calc(var(--y) * 11.111%); background: #18260a; border: 1px solid #c5d96a; } .zk-b i.h { background: #43610f; border-radius: 30%; } .zk-b b { position: absolute; z-index: 1; display: grid; place-items: center; width: 11.111%; height: 11.111%; left: calc(var(--x) * 11.111%); top: calc(var(--y) * 11.111%); border-radius: 50%; background: #b00f1b; color: #fff; font-size: 17px; line-height: 1; }
.zk-r { display: grid; grid-template-columns: minmax(0, 1fr); gap: 9px; align-content: center; width: 100%; } .zk-o { display: grid; gap: 8px; } .zk-o button { display: flex; align-items: center; gap: 12px; min-height: 50px; padding: 5px 14px 5px 8px; border: 0; border-radius: 26px; background: #fff; font-weight: 800; font-size: clamp(16px, 4.500vw, 20px) !important; text-align: left; } .zk-o span { flex: none; display: grid; place-items: center; width: 36px; height: 36px; border-radius: 50%; background: #b00f1b; color: #fff; } .zk-o button:hover:not(:disabled) { background: #f3f8d8; } .zk-o .no { opacity: .55; text-decoration: line-through; } .zk-o .ok { background: #18260a; color: #fff; }
.zk-k { display: grid; grid-template-columns: repeat(4, 1fr); gap: 7px; } .zk-k button { min-height: 48px; border: 0; border-radius: 10px; background: #18260a; } .zk-k svg { width: 22px; height: 22px; vertical-align: middle; } @media (min-width: 700px) { .zk-m { grid-template-columns: 300px minmax(0, 1fr); gap: 22px; } }`,
    run(g) {
      const N = 9, L = shuffle(g.items), V = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] }, calm = still(), T = "АБВ"; let k = 0, S = [[4, 4], [3, 4], [2, 4]], dir = null, aim = null, A, miss, open, t = 0;
      state().off.push(() => clearTimeout(t));
      const at = (a, b) => a[0] === b[0] && a[1] === b[1], step = (p, d) => [(p[0] + d[0] + N) % N, (p[1] + d[1] + N) % N];
      const paint = () => { $(".zk-b").innerHTML = S.map((p, i) => `<i${i ? "" : ' class="h"'} style="--x:${p[0]};--y:${p[1]}"></i>`).join("") + A.map((a, i) => a.gone ? "" : `<b style="--x:${a.p[0]};--y:${a.p[1]}">${T[i]}</b>`).join(""); };
      const path = to => { const Q = [[S[0], null]], seen = new Set([S[0].join()]); while (Q.length) { const [p, f] = Q.shift(); for (const d of Object.values(V)) { const n = step(p, d), w = f || d; if (at(n, to)) return w; if (seen.has(n.join()) || A.some(a => !a.gone && at(a.p, n))) continue; seen.add(n.join()); Q.push([n, w]); } } return null; };
      const show = () => {
        miss = false; open = true; dir = aim = null; count(k + 1, L.length); const spots = []; while (spots.length < 3) { const p = [Math.floor(Math.random() * N), Math.floor(Math.random() * N)]; if (!S.some(s => at(s, p)) && !spots.some(s => Math.abs(s[0] - p[0]) + Math.abs(s[1] - p[1]) < 3) && Math.abs(S[0][0] - p[0]) + Math.abs(S[0][1] - p[1]) > 1) spots.push(p); }
        A = shuffle(L[k][1].map((w, i) => ({ w, r: !i }))).map((a, i) => ({ ...a, p: spots[i] })); const ic = { up: "M5 15l7-7 7 7", left: "M15 5l-7 7 7 7", down: "M5 9l7 7 7-7", right: "M9 5l7 7-7 7" }, nm = { up: "Вгору", left: "Ліворуч", down: "Вниз", right: "Праворуч" };
        stage().innerHTML = `<div class="zk"><p class="zk-q" aria-live="polite">${gap(L[k][0])}</p><div class="zk-m"><div class="zk-b" aria-hidden="true"></div><div class="zk-r"><div class="zk-o">${A.map((a, i) => `<button type="button" data-o="${a.r ? 1 : 0}" data-h="${i}"><span>${T[i]}</span>${esc(a.w)}</button>`).join("")}</div><div class="zk-k">${["left", "up", "down", "right"].map(d => `<button type="button" data-s="${d}" aria-label="${nm[d]}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ic[d]}" fill="none" stroke="#fff" stroke-width="4"/></svg></button>`).join("")}</div></div></div>${tailp}</div>`; paint();
      };
      const eat = i => {
        const a = A[i], b = $$(".zk-o button")[i]; clearTimeout(t); dir = aim = null; b.disabled = true; a.gone = true;
        if (!a.r) { miss = true; b.classList.add("no"); sfx.no(); say("Кисле! Це яблуко з помилкою."); return paint(); }
        open = false; b.classList.add("ok"); $$(".zk-o button, .zk-k button").forEach(x => { x.disabled = true; }); S.push(S[S.length - 1]); sfx.ok(); paint(); note(!miss, fill(L[k][0], a.w), L[k][2]); say(`Смачно! ${cap(L[k][2])}`); go("zk-next", k + 1 < L.length ? "Повзти далі" : "Результат");
      };
      const tick = () => {
        clearTimeout(t); if (!open) return; if (aim !== null) dir = path(A[aim].p) || dir; if (!dir) return; S.unshift(step(S[0], dir)); S.pop();
        const i = A.findIndex(a => !a.gone && at(a.p, S[0])); if (i >= 0) return eat(i); paint(); if (aim !== null || !calm) t = setTimeout(tick, aim !== null ? 110 : 330);
      };
      const turn = d => { if (!open) return; const v = V[d], run = dir && aim === null && !calm; if (dir && !calm && at([dir[0] + v[0], dir[1] + v[1]], [0, 0])) return; aim = null; dir = v; if (!run) tick(); };
      state().act = b => {
        if (b.classList.contains("zk-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Змійка наїлася й виросла до ${S.length} клітинок.</p>`); }
        if (b.dataset.s) return turn(b.dataset.s); if (!b.dataset.h || !open || aim !== null) return; aim = +b.dataset.h; tick();
      };
      state().key = e => { const d = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[e.key]; if (d) { e.preventDefault(); return turn(d); } digits(".zk-o button")(e); };
      show(); focus("[data-o]");
    }
  });

  /* ───── Пенальті ───── */
  add("goal", {
    n: "Пенальті", how: "У кожному куті воріт — відповідь. Бийте в правильний, бо решту кутів воротар уже вивчив.",
    art: '<rect width="96" height="60" fill="#2c8a3f"/><path d="M14 44V8h68v36" fill="none" stroke="#fff" stroke-width="5"/><path d="M25 10v32M37 10v32M59 10v32M71 10v32M16 20h64M16 32h64" stroke="#fff" stroke-width="1" opacity=".6"/><g fill="#ff8c1a"><circle cx="48" cy="19" r="5"/><path d="M42 25h12v12H42zM42 26L30 17l2-4 13 9zM54 26l12-9-2-4-13 9zM42 37h5v9h-5zM49 37h5v9h-5z"/></g><circle cx="48" cy="53" r="6" fill="#fff"/><path d="M48 50l3 2-1 4h-4l-1-4z" fill="#111"/>',
    css: `.arc.k-goal { --bg0: #1f6e30; --go: #fff; --gofg: #0c3517; }
.pn { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 680px; margin: auto; } .pn-q { text-align: center; font: 800 clamp(19px, 4.900vw, 26px)/1.35 var(--f-poster); } .pn-f { position: relative; padding-bottom: 62px; } .pn-g { position: relative; display: grid; grid-template-columns: 1fr 1fr; gap: 54px 12px; padding: 12px; border: 8px solid #fff; border-bottom: 0; background: repeating-linear-gradient(0deg, rgb(255 255 255 / .16) 0 2px, transparent 2px 20px), repeating-linear-gradient(90deg, rgb(255 255 255 / .16) 0 2px, transparent 2px 20px), #14522a; }
.pn-g button { min-height: 84px; padding: 6px 8px; border: 0; border-radius: 10px; background: #fff; color: #0c3517; font-weight: 800; font-size: clamp(15px, 4.200vw, 20px) !important; overflow-wrap: anywhere; } .pn-g button:hover:not(:disabled) { background: #e2ffd9; } .pn-g .no { background: #9db8a3; text-decoration: line-through; } .pn-g .ok { background: #ffd447; }
.pn-k, .pn-b { position: absolute; pointer-events: none; transition: left .3s, top .3s; } .pn-k { width: 62px; height: 62px; left: calc(var(--x, 50%) - 31px); top: calc(var(--y, 50%) - 31px); } .pn-b { width: 38px; height: 38px; left: calc(var(--x, 50%) - 19px); top: calc(var(--y, 100% - 28px) - 19px); }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, G = 0, miss, open;
      const spot = b => { const f = $(".pn-f").getBoundingClientRect(), r = b.getBoundingClientRect(), low = r.top - f.top > r.height; return [`${(r.left + r.width / 2 - f.left).toFixed()}px`, `${(low ? r.top - f.top - 20 : r.bottom - f.top + 20).toFixed()}px`]; };
      const put = (e, b) => { const [x, y] = b ? spot(b) : ["", ""]; e.style.setProperty("--x", x); e.style.setProperty("--y", y); };
      const show = () => {
        miss = false; open = true; count(k + 1, L.length);
        stage().innerHTML = `<div class="pn"><p class="pn-q" aria-live="polite">${gap(L[k][0])}</p><div class="pn-f"><div class="pn-g">${shuffle(L[k][1].map((w, i) => [w, i ? 0 : 1])).map(([w, r]) => `<button type="button" data-o="${r}">${esc(w)}</button>`).join("")}</div><svg class="pn-k" viewBox="0 0 62 62" aria-hidden="true"><g fill="#ff8c1a"><path d="M23 22h16v18H23zM23 24L5 12l3-6 19 13zM39 24l18-12-3-6-19 13zM23 40h7v18h-7zM32 40h7v18h-7z"/></g><circle cx="31" cy="13" r="8" fill="#ffd9b8"/></svg><svg class="pn-b" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="17" fill="#fff" stroke="#111" stroke-width="2"/><path d="M19 11l8 6-3 9H14l-3-9z" fill="#111"/></svg></div>${tailp}</div>`;
      };
      state().act = b => {
        if (b.classList.contains("pn-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Забито з першого удару: ${G} з ${L.length}. ${G === L.length ? "Воротар подає у відставку." : "Трибуни співають."}</p>`); }
        if (!b.dataset.o || !open) return; b.disabled = true; put($(".pn-b"), b);
        if (b.dataset.o === "0") { miss = true; b.classList.add("no"); put($(".pn-k"), b); sfx.no(); say("Відбито! Воротар чекав саме тут. Бийте ще раз."); return focus("[data-o]:not(:disabled)"); }
        open = false; put($(".pn-k"), shuffle($$('[data-o="0"]'))[0]); b.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; }); if (!miss) G++; sfx.ok(); note(!miss, fill(L[k][0], L[k][1][0]), L[k][2]); say(`Гооол! ${cap(L[k][2])}`); go("pn-next", k + 1 < L.length ? "Наступний удар" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Перехрестя ───── */
  add("cross", {
    n: "Перехрестя", how: "Кожне слово живе на перетині рядка й стовпця. Торкніться клітинки, яка пасує і туди, і туди.",
    art: '<rect width="96" height="60" fill="#ffc2b0"/><path d="M0 14h96v14H0zM0 38h96v14H0zM22 0h16v60H22zM60 0h16v60H60z" fill="#5a3a52"/><path d="M0 21h96M0 45h96M30 0v60M68 0v60" stroke="#fff" stroke-width="2" stroke-dasharray="5 4"/><circle cx="68" cy="21" r="9" fill="#ffd447"/><path d="M63 21l4 4 7-8" fill="none" stroke="#3a1d33" stroke-width="3"/>',
    css: `.arc.k-cross { --bg0: #ffc2b0; --fg: #3a1d33; --go: #3a1d33; --gofg: #fff; --soft: rgb(255 255 255 / .55); }
.cr { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; width: 100%; max-width: 720px; margin: auto; } .cr-w { padding: 16px 12px; background: #fff; text-align: center; font: 800 clamp(24px, 7vw, 36px)/1.2 var(--f-poster); overflow-wrap: anywhere; } .cr-t { display: grid; grid-template-columns: repeat(var(--c), minmax(0, 1fr)); gap: 7px; } .cr-t b { display: grid; place-items: center; min-height: 40px; padding: 3px; text-align: center; font-size: 15px; line-height: 1.2; } .cr-t em { grid-column: 1 / -1; margin-top: 3px; font-style: normal; font-weight: 800; }
.cr-t button { min-height: 66px; padding: 4px; border: 3px solid #3a1d33; border-radius: 10px; background: #fff3ee; color: #3a1d33; font-weight: 800; font-size: 24px !important; } .cr-t button:hover:not(:disabled) { background: #fff; } .cr-t button:disabled { opacity: 1; } .cr-t .no { background: #d9a596; } .cr-t .ok { background: #ffd447; }`,
    run(g) {
      const L = shuffle(g.items), n = {}; let k = 0, miss, open;
      stage().innerHTML = `<div class="cr"><p class="arc-q">${esc(g.q)}</p><p class="cr-w" aria-live="polite"></p><div class="cr-t" style="--c:${g.cols.length}">${g.cols.map(c => `<b>${esc(c)}</b>`).join("")}${g.rows.map((r, i) => `<em>${esc(r)}</em>${g.cols.map((c, j) => `<button type="button" data-o="${i}-${j}" aria-label="${esc(r)}, ${esc(c)}"></button>`).join("")}`).join("")}</div>${tailp}</div>`;
      const show = () => { miss = false; open = true; count(k + 1, L.length); $(".cr-w").textContent = L[k][0]; say(""); act(""); $$("[data-o]").forEach(b => { b.disabled = false; b.classList.remove("no", "ok"); }); };
      state().act = b => {
        if (b.classList.contains("cr-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Жодної аварії. Світлофор тут більше не потрібен.</p>"); }
        if (!b.dataset.o || !open) return; const [w, r, c, why] = L[k], [x, y] = b.dataset.o.split("-").map(Number); b.disabled = true;
        if (x !== r || y !== c) { miss = true; b.classList.add("no"); sfx.no(); say(x === r ? "Рядок правильний, а стовпець ні." : y === c ? "Стовпець правильний, а рядок ні." : "Не те перехрестя: ні рядок, ні стовпець."); return focus("[data-o]:not(:disabled)"); }
        open = false; n[b.dataset.o] = (n[b.dataset.o] || 0) + 1; b.textContent = n[b.dataset.o]; b.classList.add("ok"); $$("[data-o]").forEach(e => { e.disabled = true; }); sfx.ok(); note(!miss, `${w} — ${g.rows[r]}, ${g.cols[c]}`, why); say(cap(why)); go("cr-next", k + 1 < L.length ? "Наступне слово" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });
})();
