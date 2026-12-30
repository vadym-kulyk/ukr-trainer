/* Ігри до тем: четверта сімка видів (сапер, вежа, доміно, модератор, бінго, емодзі-код, рентген).
   Вікно гри, зірки й картки — в arcade.js, зміст — в arcade-data4.js. Правила ті самі: програти не можна,
   на сервер нічого не надсилаємо, зірки рахуємо за відповідями з першої спроби. */
(function () {
  "use strict";
  const { $, $$, stage, esc, shuffle, calm, later, focus, sfx, count, note, end, state, add } = window.MGArc.kit;
  const say = h => { $(".arc-say").innerHTML = h; };
  const go = (cls, text) => { $(".arc-acts").innerHTML = `<button type="button" class="arc-go ${cls}">${text}</button>`; focus("." + cls); };
  const digits = sel => e => { const b = $$(sel)[+e.key - 1]; if (b && !b.disabled) { e.preventDefault(); state().act(b); } };
  const jolt = (e, c) => { e.classList.remove(c); void e.getBoundingClientRect(); e.classList.add(c); };
  const mark = s => esc(s).replace(/\{([^}]*)\}/g, "<u>$1</u>");
  const bare = s => s.replace(/[{}]/g, "");

  /* ───── Сапер ───── */
  add("mine", {
    n: "Сапер", how: "Відкривайте лише плитки, які відповідають завданню. Решта — хлопавки з конфеті: наступите, і бабахне.",
    art: '<rect width="96" height="60" fill="#3f5a2a"/>' + [0, 1, 2, 3].map(x => [0, 1].map(y => `<rect x="${8 + x * 21}" y="${7 + y * 24}" width="18" height="21" rx="2" fill="${(x + y) % 3 ? "#b9d08b" : "#f4f7e6"}"/>`).join("")).join("") + '<circle cx="59" cy="42" r="7" fill="#23301a"/><path d="M59 35q2-6 7-5" stroke="#23301a" stroke-width="2.500" fill="none"/><circle cx="67" cy="29" r="3" fill="#ff8a3d"/>',
    css: `.arc.k-mine { --bg0: #3f5a2a; --go: #ff9a4d; --gofg: #2a1503; }
.msw { display: grid; gap: 14px; width: 100%; max-width: 760px; margin: auto; } .mi-t { background: #23301a; color: #fff; padding: 12px 16px; text-align: center; font: 800 clamp(18px, 4.4vw, 24px)/1.25 var(--f-poster); } .mi-g { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 7px; }
.mi-c { min-height: 88px; padding: 7px 6px; border: 0; border-radius: 4px; border-bottom: 7px solid #7f9856; background: #b9d08b; color: #1c2812 !important; font-weight: 700 !important; font-size: 17px !important; line-height: 1.22 !important; overflow-wrap: break-word; hyphens: manual; } .mi-c u { text-decoration-thickness: 2px; text-underline-offset: 3px; } .mi-c:hover:not(:disabled) { background: #cbe09f; }
.mi-c.ok { background: #f8fbec; border-bottom-color: #f8fbec; } .mi-c.no { position: relative; background: #ff9a4d; border-bottom-color: #c75f16; } .mi-c.no::after { content: ""; position: absolute; inset: -14px; pointer-events: none; background: radial-gradient(circle, #ffe14d 0 5px, transparent 6px) 0 0/34px 34px, radial-gradient(circle, #ff5c8a 0 4px, transparent 5px) 15px 12px/38px 38px, radial-gradient(circle, #54d0ff 0 4px, transparent 5px) 7px 22px/42px 42px; opacity: 0; animation: mibang .7s ease-out; } .mi-c.rest { opacity: .5; }
@keyframes mibang { from { opacity: 1; transform: scale(.4); } to { opacity: 0; transform: scale(1.5); } } @media (max-width: 640px) { .mi-g { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; } .mi-c { font-size: 15px !important; min-height: 82px; padding: 5px 4px; } }`,
    run(g) {
      let k = 0, T, left, boom;
      const left2 = () => `Лишилося відкрити: <b>${left}</b>`;
      const show = () => {
        T = shuffle(g.rounds[k][1]); left = T.filter(x => x[1]).length; boom = 0; count(k + 1, g.rounds.length);
        stage().innerHTML = `<div class="msw"><p class="mi-t">${esc(g.rounds[k][0])}</p><div class="mi-g">${T.map((x, i) => `<button type="button" class="mi-c" data-o="${i}">${mark(x[0])}</button>`).join("")}</div><p class="arc-say" aria-live="polite">${left2()}</p><div class="arc-acts"></div></div>`;
      };
      state().act = b => {
        if (b.classList.contains("mi-next")) { k++; return k < g.rounds.length ? (show(), focus(".mi-c")) : end("<p>Поле розміновано. Конфеті підмете вітер.</p>"); }
        if (!b.dataset.o) return; const [t, good, why] = T[+b.dataset.o]; b.disabled = true; note(!!good, bare(t), why);
        if (!good) { boom++; b.classList.add("no"); sfx.no(); say(`Бабах! <b>${esc(bare(t))}</b>: ${esc(why)}. ${left2()}`); return; }
        b.classList.add("ok"); left--; sfx.pop();
        if (left) { say(`<b>${esc(bare(t))}</b>: ${esc(why)}. ${left2()}`); return; }
        $$(".mi-c:not(:disabled)").forEach(x => { x.disabled = true; x.classList.add("rest"); }); sfx.ok();
        say(boom ? `Поле чисте. Хлопавок спрацювало: ${boom}.` : "Поле чисте, і жодного вибуху!"); go("mi-next", k + 1 < g.rounds.length ? "Наступне поле" : "Результат");
      };
      show(); focus(".mi-c");
    }
  });

  /* ───── Вежа ───── */
  const FL = ["#ff8f6b", "#ffd166", "#8ad6c4", "#a9b8ff", "#f7a8c9", "#c7e58a"];
  add("tower", {
    n: "Вежа", how: "Правильна відповідь ставить поверх рівно. Після помилки поверх теж стане, але криво.",
    art: '<rect width="96" height="60" fill="#9fd4f2"/><path d="M0 52h96v8H0z" fill="#4c7a52"/><rect x="34" y="38" width="30" height="14" fill="#ff8f6b"/><rect x="36" y="24" width="30" height="14" fill="#ffd166" transform="rotate(-4 51 31)"/><rect x="33" y="10" width="30" height="14" fill="#8ad6c4"/><path d="M39 42h5v6h-5zm14 0h5v6h-5zM41 28h5v6h-5zm14 0h5v6h-5zM38 14h5v6h-5zm14 0h5v6h-5z" fill="#1d3a4d"/><path d="M82 52V4M90 6H46" stroke="#1d3a4d" stroke-width="3"/>',
    css: `.arc.k-tower { --bg0: #9fd4f2; --fg: #12293a; --go: #12293a; --gofg: #fff; --soft: rgb(255 255 255 / .5); }
.tw { display: grid; grid-template-columns: 210px minmax(0, 1fr); gap: 28px; align-items: center; width: 100%; max-width: 860px; margin: auto; } .tw-v { position: relative; height: 430px; overflow: hidden; border-bottom: 14px solid #4c7a52; } .tw-s { position: absolute; left: 0; right: 0; bottom: 0; transition: transform .5s; }
.tw-f { position: relative; width: 138px; height: 46px; margin: 0 auto; background: linear-gradient(#12293a, #12293a) 22px 13px/18px 21px no-repeat, linear-gradient(#12293a, #12293a) 60px 13px/18px 21px no-repeat, linear-gradient(#12293a, #12293a) 98px 13px/18px 21px no-repeat, var(--c); animation: twin .5s cubic-bezier(.5, 0, .7, 1); } .tw-f.bad { transform: translateX(var(--x)) rotate(var(--r)); }
.tw-b { display: grid; gap: 12px; } .tw-c { background: #fff; padding: 18px 16px; text-align: center; font: 800 clamp(20px, 4.6vw, 27px)/1.3 var(--f-poster); } .tw-c u { text-decoration-thickness: 3px; text-underline-offset: 5px; } .tw-o { display: grid; gap: 8px; } .tw-o button { min-height: 52px; padding: 8px 14px; border: 0; border-radius: 4px; background: #12293a; color: #fff; font-weight: 700; font-size: 18px; } .tw-o button.ok:disabled { background: #c9f0c4; color: #12381a; } .tw-o button.no:disabled { background: #ffd4c9; color: #6b1d0c; text-decoration: line-through; } .tw-o button:disabled { background: rgb(18 41 58 / .35); }
@keyframes twin { from { translate: 0 -380px; } } @media (max-width: 640px) { .tw { grid-template-columns: minmax(0, 1fr); gap: 12px; } .tw-v { height: 148px; } .tw-o button { min-height: 48px; font-size: 16px !important; } .tw-c { padding: 13px 10px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, busy, bad = 0;
      stage().innerHTML = `<div class="tw"><div class="tw-v" aria-hidden="true"><div class="tw-s"></div></div><div class="tw-b"><p class="arc-q">${esc(g.q)}</p><p class="tw-c"></p><div class="tw-o"></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div></div>`;
      const floor = ok => {
        const s = $(".tw-s"), h = $(".tw-v").clientHeight, n = k + 1;
        s.insertAdjacentHTML("afterbegin", `<div class="tw-f${ok ? "" : " bad"}" style="--c:${FL[k % 6]};--x:${k % 2 ? 13 : -13}px;--r:${k % 2 ? 4 : -4}deg"></div>`); s.style.transform = `translateY(${Math.max(0, n * 46 - h + 12)}px)`;
      };
      const show = () => {
        busy = false; count(k + 1, L.length); const [t, o] = L[k]; $(".tw-c").innerHTML = mark(t); say(""); $(".arc-acts").innerHTML = "";
        $(".tw-o").innerHTML = (g.bins ? g.bins.map((x, i) => [x, i === o]) : shuffle(o.map((x, i) => [x, !i]))).map(([x, r]) => `<button type="button" data-o="${r ? 1 : 0}">${esc(x)}</button>`).join("");
      };
      state().act = b => {
        if (b.classList.contains("tw-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end(`<p>Поверхів: ${L.length}, з них кривих: ${bad}. ${bad ? "Туристам якраз таке подобається." : "Архітектор плаче від щастя."}</p>`); }
        if (!b.dataset.o || busy) return; busy = true; const ok = b.dataset.o === "1", r = $('[data-o="1"]'), [t, o, why] = L[k];
        if (!ok) { bad++; b.classList.add("no"); } r.classList.add("ok"); $$("[data-o]").forEach(x => { x.disabled = true; });
        const a = g.bins ? g.bins[o] : o[0]; note(ok, t.includes("_") ? t.replace("_", a) : `${bare(t)} — ${a}`, why); floor(ok); sfx[ok ? "ok" : "no"]();
        say(`${ok ? "Рівно!" : `Правильно: <b>${esc(a)}</b>.`} ${esc(why[0].toUpperCase() + why.slice(1))}.`); go("tw-next", k + 1 < L.length ? "Наступний поверх" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Доміно ───── */
  add("domino", {
    n: "Доміно", how: "Дивіться на вільний край ланцюжка й приставте кісточку, верхня половина якої до нього пасує.",
    art: '<rect width="96" height="60" fill="#7a1f3d"/><g fill="#fff6e8"><rect x="6" y="20" width="38" height="20" rx="3"/><rect x="50" y="20" width="38" height="20" rx="3" transform="rotate(9 69 30)"/></g><path d="M25 22v16" stroke="#7a1f3d" stroke-width="2"/><g fill="#7a1f3d"><circle cx="15" cy="30" r="3"/><circle cx="31" cy="26" r="2.500"/><circle cx="38" cy="34" r="2.500"/><circle cx="60" cy="25" r="2.500"/><circle cx="58" cy="32" r="2.500"/><circle cx="78" cy="32" r="3"/></g>',
    css: `.arc.k-domino { --bg0: #7a1f3d; --go: #ffd9a0; --gofg: #35091a; }
.dm { display: grid; gap: 14px; width: 100%; max-width: 760px; margin: auto; } .dm-l { display: flex; align-items: center; gap: 5px; overflow: hidden; justify-content: flex-end; height: 40px; direction: ltr; } .dm-l i { flex: none; width: 58px; height: 30px; border-radius: 5px; background: linear-gradient(90deg, transparent 49%, #7a1f3d 49% 51%, transparent 51%), radial-gradient(circle at 25% 50%, #7a1f3d 0 4px, transparent 5px), radial-gradient(circle at 68% 34%, #7a1f3d 0 3px, transparent 4px), radial-gradient(circle at 82% 66%, #7a1f3d 0 3px, transparent 4px), #fff6e8; }
.dm-e { justify-self: center; min-width: 230px; max-width: 100%; padding: 18px 22px; border-radius: 10px; background: #fff6e8; color: #35091a; text-align: center; font: 800 clamp(21px, 5vw, 30px)/1.2 var(--f-poster); } .dm-e.in { animation: dmin .3s; } .dm-o { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 9px; }
.dm-o button { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: 1fr 1fr; padding: 0; min-height: 168px; border: 0; border-radius: 10px; background: #fff6e8; color: #35091a; font-size: 17px; line-height: 1.2; overflow: hidden; } .dm-o span { display: grid; place-items: center; padding: 8px 6px; font-weight: 800; min-width: 0; overflow-wrap: anywhere; } .dm-o span + span { border-top: 2px solid #7a1f3d; font-weight: 500; background: #f3dfc8; } .dm-o button:disabled { opacity: .4; } .dm-o button.ok:disabled { opacity: 1; background: #c5efc6; }
@keyframes dmin { from { transform: translateY(-16px); opacity: 0; } } @media (max-width: 640px) { .dm-o { grid-template-columns: 1fr 1fr; } .dm-o button { min-height: 120px; font-size: 15px !important; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, miss, open;
      stage().innerHTML = `<div class="dm"><div class="dm-l" aria-hidden="true"></div><p class="arc-q">${esc(g.q)}</p><p class="dm-e"></p><div class="dm-o"></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      const tail = i => i + 1 < L.length ? L[i + 1][0] : "кінець";
      const show = () => {
        miss = false; open = true; count(k + 1, L.length); $(".dm-e").textContent = L[k][0]; jolt($(".dm-e"), "in"); say(""); $(".arc-acts").innerHTML = "";
        const O = shuffle([k, ...shuffle(L.map((_, i) => i).filter(i => i !== k)).slice(0, 3)]);
        $(".dm-o").innerHTML = O.map(i => `<button type="button" data-o="${i}"><span>${esc(L[i][1])}</span><span>${esc(tail(i))}</span></button>`).join("");
      };
      state().act = b => {
        if (b.classList.contains("dm-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Ланцюжок зійшовся від краю до краю.</p>"); }
        if (!b.dataset.o || !open) return;
        if (+b.dataset.o !== k) { miss = true; b.disabled = true; sfx.no(); say("Не пасує. Дивіться на верхню половину кісточки."); return; }
        open = false; $$("[data-o]").forEach(x => { x.disabled = true; }); b.classList.add("ok"); sfx.ok(); $(".dm-l").insertAdjacentHTML("beforeend", "<i></i>");
        const [x, y, why] = L[k]; note(!miss, `${x} — ${y}`, why); say(`<b>${esc(x)} — ${esc(y)}</b>: ${esc(why)}`); go("dm-next", k + 1 < L.length ? "Далі" : "Результат");
      };
      state().key = digits("[data-o]"); show(); focus("[data-o]");
    }
  });

  /* ───── Модератор ───── */
  add("mod", {
    n: "Модератор", how: "Торкніться невдалого слова в дописі й виберіть заміну. Якщо помилок немає, одразу публікуйте.",
    art: '<rect width="96" height="60" fill="#5b3fd6"/><rect x="14" y="7" width="52" height="46" rx="5" fill="#fff"/><circle cx="24" cy="17" r="5" fill="#ff8fb3"/><path d="M33 17h24M20 29h38M20 36h22" stroke="#c9c3ea" stroke-width="4"/><path d="M46 36h14" stroke="#ff5470" stroke-width="4"/><path d="M75 42s-9-6-9-12a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 6-9 12-9 12z" fill="#ff5470"/>',
    css: `.arc.k-mod { --bg0: #5b3fd6; --go: #ffe45c; --gofg: #1d1250; }
.md { display: grid; gap: 14px; width: 100%; max-width: 560px; margin: auto; } .md-p { background: #fff; color: #1a1440; border-radius: 14px; padding: 16px 16px 12px; } .md-h { display: flex; gap: 11px; align-items: center; margin-bottom: 10px; } .md-a { width: 42px; height: 42px; border-radius: 50%; display: grid; place-items: center; font-weight: 800; background: var(--c); } .md-h small { display: block; font-size: 14px; color: #635c8c; } .md-t { font-size: 20px; line-height: 1.75 !important; }
.md-w { padding: 1px 2px; border: 0; border-radius: 4px; background: none; text-align: left; } .md-w:hover:not(:disabled) { background: #ece8ff; } .md-w.hit { background: #ffd7de; box-shadow: inset 0 -3px #ff5470; } .md-w.fix { background: #cdf3cf; font-weight: 700 !important; } .md-f { display: flex; gap: 8px; align-items: center; margin-top: 10px; padding-top: 10px; border-top: 1px solid #e4e0f5; font-weight: 700; color: #635c8c; } .md-f svg { width: 24px; fill: #c9c3ea; } .md-p.pub .md-f svg { fill: #ff3d5e; animation: mdl .4s; }
.md-o { display: grid; gap: 8px; } .md-o button { min-height: 50px; padding: 8px 14px; border: 0; border-radius: 25px; background: #fff; color: #1a1440; font-weight: 700; } .md-o button:disabled { background: rgb(255 255 255 / .22); color: #fff; text-decoration: line-through; }
@keyframes mdl { 50% { transform: scale(1.5); } } @media (max-width: 640px) { .md-t { font-size: 18px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, miss, step, E, likes = 0;
      const pub = () => { $(".arc-acts").innerHTML = '<button type="button" class="arc-alt md-ok">Помилок немає, публікувати</button>'; };
      const show = () => {
        miss = false; step = 0; E = null; count(k + 1, L.length); const [who, text] = L[k];
        const html = text.split(/(\{[^}]*\})/).map(x => {
          if (x[0] === "{") { E = x.slice(1, -1).split("|"); return `<button type="button" class="md-w" data-e="1">${esc(E[0])}</button>`; }
          return x.replace(/[^\s—]+/g, w => { const [, a, m, z] = w.match(/^([«(]*)(.*?)([.,!?:»)…]*)$/); return esc(a) + (m ? `<button type="button" class="md-w" data-e="0">${esc(m)}</button>` : "") + esc(z); });
        }).join("");
        stage().innerHTML = `<div class="md"><p class="arc-q">${esc(g.q)}</p><div class="md-p"><div class="md-h"><span class="md-a" style="--c:hsl(${k * 67 % 360} 80% 82%)" aria-hidden="true">${esc(who.replace("«", "")[0])}</span><span><b>${esc(who)}</b><small>чекає на перевірку</small></span></div><p class="md-t">${html}</p><p class="md-f"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S2 14.500 2 8a5.500 5.500 0 0 1 10-3 5.500 5.500 0 0 1 10 3c0 6.500-10 13-10 13z"/></svg><span class="md-n">0</span></p></div><div class="md-o"></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`; pub();
      };
      const done = () => {
        const [who, text, why] = L[k], n = miss ? 12 + k * 7 : 340 + k * 113; likes += n; step = 2; sfx.ok(); $(".md-p").classList.add("pub"); $(".md-n").textContent = n; $(".md-h small").textContent = "опубліковано"; $(".md-o").innerHTML = "";
        $$(".md-w").forEach(x => { x.disabled = true; }); note(!miss, E ? E[1] : text, E ? `не «${E[0]}»: ${E[3]}` : why); say(E ? `<b>${esc(E[1])}</b>: ${esc(E[3])}` : `Чистий допис. ${esc(why[0].toUpperCase() + why.slice(1))}.`); go("md-next", k + 1 < L.length ? "Наступний допис" : "Результат");
      };
      state().act = b => {
        if (b.classList.contains("md-next")) { k++; return k < L.length ? (show(), focus(".md-w")) : end(`<p>Ваша стрічка зібрала вподобань: ${likes}.</p>`); }
        if (b.classList.contains("md-ok")) { if (!E) return done(); miss = true; sfx.no(); say("Стійте! У дописі є помилка. Перечитайте ще раз."); return; }
        if (b.dataset.o) { if (b.dataset.o === "1") { const w = $(".md-w.hit"); w.textContent = E[1]; w.className = "md-w fix"; return done(); } miss = true; b.disabled = true; sfx.no(); say("Ця заміна не рятує допис."); return; }
        if (!b.dataset.e || step) return;
        if (b.dataset.e === "0") { miss = true; b.disabled = true; sfx.no(); say(`Слово «${esc(b.textContent)}» тут доречне.`); return; }
        step = 1; b.classList.add("hit"); sfx.pop(); say("Є! На що замінити?"); $(".arc-acts").innerHTML = "";
        $(".md-o").innerHTML = shuffle([[E[1], 1], [E[2], 0]]).map(([t, r]) => `<button type="button" data-o="${r}">${esc(t)}</button>`).join(""); focus("[data-o]");
      };
      show(); focus(".md-w");
    }
  });

  /* ───── Бінго ───── */
  add("bingo", {
    n: "Бінго", how: "Ведучий зачитує підказку, ви закриваєте клітинку на картці. Зберіть якнайбільше повних рядів і стовпців.",
    art: '<rect width="96" height="60" fill="#0b6e8f"/><rect x="8" y="6" width="50" height="48" rx="4" fill="#fff"/>' + [0, 1, 2].map(x => [0, 1, 2].map(y => `<rect x="${12 + x * 15}" y="${10 + y * 14}" width="12" height="11" fill="${x === y ? "#ffc93c" : "#cfe7ef"}"/>`).join("")).join("") + '<circle cx="76" cy="20" r="11" fill="#ff6b57"/><circle cx="80" cy="42" r="9" fill="#ffc93c"/><circle cx="76" cy="20" r="5" fill="#fff"/>',
    css: `.arc.k-bingo { --bg0: #0b6e8f; --go: #ffc93c; --gofg: #2b1e00; }
.bi { display: grid; gap: 14px; width: 100%; max-width: 760px; margin: auto; } .bi-h { display: flex; gap: 14px; align-items: center; background: #06485e; border-radius: 48px; padding: 9px 26px 9px 9px; min-height: 88px; } .bi-b { flex: none; width: 70px; height: 70px; border-radius: 50%; display: grid; place-items: center; background: radial-gradient(circle, #fff 0 23px, #ff6b57 24px); color: #06303e; font: 800 24px/1 var(--f-poster); } .bi-b.in { animation: biin .5s; } .bi-q { font: 800 clamp(18px, 4.4vw, 24px)/1.25 var(--f-poster); }
.bi-g { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; padding: 9px; background: #fff; border-radius: 8px; } .bi-c { min-height: 68px; padding: 6px 4px; border: 0; border-radius: 4px; background: #cfe7ef; color: #06303e !important; font-weight: 700 !important; font-size: 18px !important; line-height: 1.2 !important; overflow-wrap: break-word; } .bi-c:hover:not(:disabled) { background: #b5dbe7; } .bi-c.ok { background: #ffc93c; } .bi-c.line { background: #ff8a5c; animation: biin .4s; } .bi-c.no { background: #f5b5ad; } .bi-l { text-align: center; font-weight: 700; }
@keyframes biin { 0% { transform: rotate(-200deg) scale(.6); } } .bi-c.line { animation-name: bilin; } @keyframes bilin { 50% { transform: scale(1.08); } } @media (max-width: 640px) { .bi-c { font-size: 14px !important; min-height: 64px; } .bi-g { gap: 5px; padding: 6px; } .bi-h { padding-right: 18px; border-radius: 40px; } .bi-b { width: 58px; height: 58px; } }`,
    run(g) {
      const C = shuffle(g.items).slice(0, 12), Q = shuffle(C.map((_, i) => i)).slice(0, 10), LN = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [9, 10, 11], [0, 3, 6, 9], [1, 4, 7, 10], [2, 5, 8, 11]], won = new Set(), hit = new Set(); let k = 0, miss, open;
      stage().innerHTML = `<div class="bi"><p class="arc-q">${esc(g.q)}</p><div class="bi-h"><span class="bi-b" aria-hidden="true"></span><p class="bi-q" aria-live="polite"></p></div><div class="bi-g">${C.map((x, i) => `<button type="button" class="bi-c" data-o="${i}">${esc(x[1])}</button>`).join("")}</div><p class="bi-l">Ліній: 0</p><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`;
      const show = () => { miss = false; open = true; count(k + 1, Q.length); $(".bi-b").textContent = 11 + (Q[k] * 29 + k * 7) % 79; jolt($(".bi-b"), "in"); $(".bi-q").textContent = C[Q[k]][0]; say(""); $(".arc-acts").innerHTML = ""; $$(".bi-c").forEach((b, i) => { b.classList.remove("no"); b.disabled = hit.has(i); }); };
      state().act = b => {
        if (b.classList.contains("bi-next")) { k++; return k < Q.length ? (show(), focus(".bi-c:not(:disabled)")) : end(`<p>Зібрано ліній: ${won.size}.</p>`); }
        if (!b.dataset.o || !open) return; const i = +b.dataset.o;
        if (i !== Q[k]) { miss = true; b.disabled = true; b.classList.add("no"); sfx.no(); say("Ведучий хитає головою. Пошукайте іншу клітинку."); return; }
        open = false; hit.add(i); b.classList.add("ok"); note(!miss, `${C[i][0]} — ${C[i][1]}`, C[i][2]); const fresh = LN.filter((l, n) => !won.has(n) && l.every(x => hit.has(x)) && won.add(n)); fresh.flat().forEach(x => $(`.bi-c[data-o="${x}"]`).classList.add("line"));
        $(".bi-l").textContent = "Ліній: " + won.size; $$(".bi-c").forEach(x => { x.disabled = true; }); sfx[fresh.length ? "win" : "ok"](); say(`${fresh.length ? "<b>Бінго!</b> " : ""}<b>${esc(C[i][1])}</b>: ${esc(C[i][2])}`); go("bi-next", k + 1 < Q.length ? "Наступна куля" : "Результат");
      };
      show(); focus(".bi-c");
    }
  });

  /* ───── Емодзі-код ───── */
  add("emoji", {
    n: "Емодзі-код", how: "Розшифруйте вислів і складіть його зі слів. Зайві слова не чіпайте. Поставлене слово можна зняти дотиком.",
    art: '<rect width="96" height="60" fill="#ffe08a"/><g font-size="25" text-anchor="middle"><text x="20" y="38">🐈</text><text x="48" y="38">😭</text><text x="76" y="38">🤏</text></g>',
    css: `.arc.k-emoji { --bg0: #ffe08a; --fg: #2d2100; --go: #2d2100; --gofg: #fff; --soft: rgb(255 255 255 / .6); }
.em { display: grid; gap: 16px; width: 100%; max-width: 640px; margin: auto; } .em-p { text-align: center; font-size: clamp(50px, 14vw, 84px); line-height: 1.1; } .em-p.win { animation: emw .5s; } .em-h { text-align: center; font-size: 18px; } .em-s, .em-t { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; } .em-s { min-height: 58px; padding: 10px; border-radius: 12px; background: #fff; } .em-s button, .em-s i { min-width: 74px; min-height: 48px; padding: 6px 12px; border-radius: 8px; } .em-s i { border-bottom: 3px solid #b79b45; border-radius: 0; }
.em-s button { border: 0; background: #2d2100; color: #fff; font-weight: 700; } .em-s button.no { background: #b23a1e; } .em-s button.ok:disabled { background: #26713a; } .em-t button { min-height: 50px; padding: 8px 16px; border: 2px solid #2d2100; border-radius: 25px; background: #fff7dd; font-weight: 700; } .em-t button:disabled { opacity: .25; }
@keyframes emw { 40% { transform: scale(1.18) rotate(-3deg); } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, W, P, T, miss, open;
      const paint = () => {
        $(".em-s").innerHTML = W.map((_, i) => P[i] === undefined ? "<i></i>" : `<button type="button" data-s="${i}">${esc(T[P[i]])}</button>`).join("");
        $$(".em-t button").forEach((b, i) => { b.disabled = !open || P.includes(i); });
      };
      const show = () => {
        miss = false; open = true; count(k + 1, L.length); const [e, h, w, x] = L[k]; W = w.split(" "); P = []; do T = shuffle([...W, ...x]); while (T.slice(0, W.length).join(" ") === w);
        stage().innerHTML = `<div class="em"><p class="em-p" aria-hidden="true">${e}</p><p class="em-h">Підказка: ${esc(h)}</p><div class="em-s"></div><div class="em-t">${T.map((t, i) => `<button type="button" data-o="${i}">${esc(t)}</button>`).join("")}</div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`; paint();
      };
      state().act = b => {
        if (b.classList.contains("em-next")) { k++; return k < L.length ? (show(), focus("[data-o]")) : end("<p>Код зламано. Єгиптологи просять автограф.</p>"); }
        if (!open) return;
        if (b.dataset.s) { delete P[+b.dataset.s]; paint(); focus("[data-o]:not(:disabled)"); return; }
        if (!b.dataset.o) return; let at = 0; while (P[at] !== undefined) at++; if (at >= W.length) return; P[at] = +b.dataset.o; sfx.pop(); paint();
        if (W.some((_, i) => P[i] === undefined)) { focus("[data-o]:not(:disabled)"); return; }
        const bad = W.map((w, i) => i).filter(i => T[P[i]] !== W[i]);
        if (bad.length) { miss = true; sfx.no(); bad.forEach(i => $(`[data-s="${i}"]`).classList.add("no")); say("Червоні слова не на місці. Торкніться їх, щоб зняти."); focus(".em-s .no"); return; }
        open = false; $$(".em button").forEach(x => { x.disabled = true; }); $$(".em-s button").forEach(x => x.classList.add("ok")); jolt($(".em-p"), "win"); sfx.ok(); note(!miss, L[k][2], L[k][1]); say(`<b>${esc(L[k][2])}</b>: ${esc(L[k][4])}`); go("em-next", k + 1 < L.length ? "Наступний код" : "Результат");
      };
      show(); focus("[data-o]");
    }
  });

  /* ───── Рентген ───── */
  add("xray", {
    n: "Рентген речення", how: "Позначте всі слова потрібного члена речення й увімкніть рентген. Він покаже, чи ви влучили.",
    art: '<rect width="96" height="60" fill="#071a2b"/><rect x="10" y="8" width="76" height="44" rx="4" fill="#0f3a5c"/><g stroke="#bfeaff" stroke-width="4" stroke-linecap="round" fill="none"><path d="M20 22h20M50 22h26"/><path d="M20 31h20" stroke-width="2.500"/><path d="M50 30h26M50 35h26" stroke-width="2.500"/><path d="M20 44q4-5 8 0t8 0 8 0 8 0" stroke-width="2.500"/></g>',
    css: `.arc.k-xray { --bg0: #071a2b; --go: #8fe3ff; --gofg: #04202f; }
.xr { display: grid; gap: 16px; width: 100%; max-width: 760px; margin: auto; } .xr-p { position: relative; overflow: hidden; background: #0f3a5c; border: 6px solid #1c5480; border-radius: 10px; padding: 34px 20px; min-height: 180px; display: grid; align-content: center; } .xr-p p { text-align: center; font: 700 clamp(21px, 5.2vw, 31px)/2.1 var(--f-display); } .xr-p.scan::after { content: ""; position: absolute; left: 0; right: 0; top: 0; height: 60px; background: linear-gradient(transparent, rgb(143 227 255 / .75)); animation: xrs .7s linear forwards; }
.xr-w { padding: 0 5px 5px !important; margin: 0 -3px; min-height: 44px; line-height: 1.25 !important; border: 0; border-radius: 5px; background: none; } .xr-w:hover:not(:disabled) { background: rgb(143 227 255 / .15); } .xr-w[aria-pressed="true"] { background: #8fe3ff; color: #04202f; } .xr-w.d { background: none; color: #d9f5ff; } .xr-w.s { text-decoration: underline 3px; text-underline-offset: 7px; } .xr-w.p { text-decoration: underline double 3px; text-underline-offset: 6px; } .xr-w.a { text-decoration: underline wavy 2px; text-underline-offset: 6px; }
.xr .arc-q { font-size: 20px; font-weight: 800; } @keyframes xrs { from { transform: translateY(-60px); } to { transform: translateY(420px); } } @media (max-width: 640px) { .xr-p { padding: 20px 8px; } }`,
    run(g) {
      const L = shuffle(g.items); let k = 0, st, tries, R, keys;
      const ask = () => { const A = g.ask[keys[st]]; $(".arc-q").textContent = A; tries = 0; $(".arc-acts").innerHTML = '<button type="button" class="arc-go xr-on">Увімкнути рентген</button>'; };
      const show = () => {
        st = 0; count(k + 1, L.length); R = []; keys = [];
        const html = L[k][0].split(/(\[[^\]]*\][a-z])/).map(x => {
          const t = x[0] === "[" ? x.slice(-1) : "", s = t ? x.slice(1, -2) : x; if (t && !keys.includes(t)) keys.push(t);
          return s.replace(/[^\s—]+/g, w => { const [, a, m, z] = w.match(/^([«(]*)(.*?)([.,!?:»)…]*)$/); if (!m) return esc(w); R.push(t); return esc(a) + `<button type="button" class="xr-w" aria-pressed="false" data-w="${R.length - 1}">${esc(m)}</button>` + esc(z); });
        }).join("");
        keys = Object.keys(g.ask).filter(x => keys.includes(x));
        stage().innerHTML = `<div class="xr"><p class="arc-q" aria-live="polite"></p><div class="xr-p"><p>${html}</p></div><p class="arc-say" aria-live="polite"></p><div class="arc-acts"></div></div>`; ask();
      };
      state().act = b => {
        if (b.classList.contains("xr-next")) { k++; return k < L.length ? (show(), focus(".xr-w")) : end("<p>Знімки готові. Речення здорове, кістки цілі.</p>"); }
        if (b.dataset.w) { if (b.classList.contains("d")) return; b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); sfx.pop(); return; }
        if (!b.classList.contains("xr-on")) return;
        const on = $$('.xr-w[aria-pressed="true"]').map(x => +x.dataset.w), key = keys[st], need = R.map((_, i) => i).filter(i => R[i] === key), good = need.filter(i => on.includes(i)).length;
        if (!on.length) { say("Спершу торкніться потрібних слів у реченні."); return; }
        if (!calm()) jolt($(".xr-p"), "scan"); const ok = good === need.length && on.length === need.length;
        if (!ok) {
          tries++; sfx.no();
          if (tries < 2) { say(`Поки ні. Влучили: ${good}, зайвих: ${on.length - good}, бракує: ${need.length - good}.`); return; }
        } else sfx.ok();
        const words = need.map(i => $(`[data-w="${i}"]`).textContent).join(" "); note(!tries, words, L[k][1][key]);
        $$(".xr-w").forEach((x, i) => { x.setAttribute("aria-pressed", "false"); if (R[i] === key) { x.classList.add("d", g.line[key]); x.disabled = true; } });
        say(`${ok ? "Так!" : "Ось він на знімку:"} <b>${esc(words)}</b> — ${esc(L[k][1][key])}${/\?$/.test(L[k][1][key]) ? "" : "."}`); st++;
        if (st < keys.length) { ask(); focus(".xr-w:not(:disabled)"); } else { $$(".xr-w").forEach(x => { x.disabled = true; }); go("xr-next", k + 1 < L.length ? "Наступний знімок" : "Результат"); }
      };
      show(); focus(".xr-w");
    }
  });
})();
