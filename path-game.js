/* Гра «Стежка до вежі» у теорії теми «Вставні слова» (theory/sx_ins.html: <div class="moto-card" data-path></div>).
   Герой ходить мапою від точки до точки; на кожній — три завдання, пов’язані із сюжетом, і коліщатко для годинника на вежі.
   Помилка забирає зірку точки (найменше лишається одна), але завдання можна виправити: програти не можна.
   Види завдань: g — розставити коми (ans — готове речення), o — вибрати, s — розподілити на дві групи, r — порядок.
   Гра не входить в оцінювання: нічого не надсилаємо на сервер, прогрес лише на цьому пристрої (localStorage). */
(function () {
  "use strict";
  const KEY = "mg-path-v1";
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const g = (say, ans, ins, why) => ({ t: "g", say, ans, ins, why });
  const o = (say, q, opts, why) => ({ t: "o", say, q, opts, why }); // правильний варіант — перший
  const s = (say, q, cats, items, why) => ({ t: "s", say, q, cats, items, why });

  /* xy — місце на мапі; з перших трьох завдань щоразу беремо два, останнє є завжди. */
  const PT = [
    { n: "Майстерня", who: "Записка годинникаря", a: "📜", xy: [215, 455],
      hi: "На столі лежить записка від годинникаря Остапа. Дощ змив із неї всі коми. Відновіть їх, щоб зрозуміти, що сталося.",
      bye: "Під запискою блищить перше коліщатко. Стежка веде до мосту.",
      tasks: [
        g("Перший рядок записки.", "На превеликий жаль, годинник на вежі зупинився опівночі.", "На превеликий жаль", "«На превеликий жаль» передає почуття. Вислів стоїть на початку речення, тому кома одна — після нього."),
        g("Другий рядок записки.", "Механізм, безумовно, можна полагодити.", "безумовно", "«Безумовно» передає впевненість. Слово стоїть у середині речення, тому виділяємо його з обох боків."),
        g("Третій рядок записки.", "Коліщата, певна річ, порозносила сорока.", "певна річ", "«Певна річ» передає впевненість. Вислів можна вилучити: Коліщата порозносила сорока."),
        g("Останній рядок записки.", "Отже, вирушай стежкою до старого мосту.", "Отже", "«Отже» завжди вставне. На початку речення після нього ставимо кому.")
      ] },
    { n: "Міст", who: "Сторож мосту", a: "💂", xy: [425, 505],
      hi: "Сторож нікого не пускає без ввічливого слова. Кажуть, його коліщатко причеплене до ключів.",
      bye: "Сторож усміхається, знімає з ключів друге коліщатко й відчиняє міст.",
      tasks: [
        o("Сторож мовчки дивиться на вас. З чого почати розмову?", "Оберіть репліку, у якій вставне слово передає ввічливість.", ["Перепрошую, чи можна перейти міст?", "Певно, міст уже відчинено?", "По-перше, відчиніть міст.", "Кажуть, цей міст дуже старий."], "«Перепрошую» передає ввічливість. «Певно» — припущення, «по-перше» — порядок думок, «кажуть» — джерело інформації."),
        g("— Стій! — каже сторож. Поставте коми в його проханні.", "Покажіть, будь ласка, перепустку.", "будь ласка", "«Будь ласка» — вставний вислів ввічливості, його виділяємо з обох боків."),
        o("Сторож киває на настил: «Чуєш, одна дошка тут хитка».", "Що передає вставне слово «чуєш»?", ["привертає увагу співрозмовника", "указує на джерело інформації", "указує на порядок думок", "передає сумнів"], "Сторож привертає вашу увагу, як у висловах «знаєш», «бачиш», «уявіть собі»."),
        g("Сторож гукає навздогін. Поставте кому.", "Прошу тебе, тримайся за поруччя.", "Прошу тебе", "«Прошу тебе» тут вставне: передає ввічливість. Без нього зміст зберігається: Тримайся за поруччя.")
      ] },
    { n: "Роздоріжжя", who: "Мандрівники", a: "🧭", xy: [590, 385],
      hi: "Дорога розходиться, а мандрівники радять різне. Прислухайтеся до вставних слів: вони покажуть, кому можна вірити.",
      bye: "Дорога через гай справді найкоротша. А третє коліщатко висіло на дороговказі!",
      tasks: [
        o("Четверо показують чотири дороги.", "Хто з мандрівників упевнений у своїх словах?", ["Безсумнівно, млин за тим пагорбом.", "Імовірно, млин стоїть за гаєм.", "Може, млин біля ставу.", "Здається, млин десь унизу."], "«Безсумнівно» передає впевненість. «Імовірно», «може», «здається» — невпевненість."),
        o("Дехто сам дороги не бачив, лише чув про неї.", "Хто переказує чужі слова?", ["За словами пастухів, стежка веде до яру.", "На щастя, стежка вже суха.", "Безперечно, стежка безпечна.", "До речі, стежка дуже вузька."], "«За словами пастухів» указує на джерело інформації."),
        s("Розкладіть почуте, щоб не заплутатися.", "Що передає вставний вислів?", ["упевненість чи сумнів", "джерело інформації"], [["певно", 0], ["кажуть", 1], ["можливо", 0], ["за словами вартового", 1], ["без сумніву", 0], ["на думку лісника", 1]], "Упевненість чи сумнів — це ставлення мовця, а джерело показує, хто це сказав."),
        g("Відповідь написано на дороговказі, але без ком.", "Дорога через гай, на думку лісника, найкоротша.", "на думку лісника", "«На думку лісника» вказує на джерело інформації. Вислів виділяємо з обох боків.")
      ] },
    { n: "Млин", who: "Мельник", a: "🧑‍🌾", xy: [800, 475],
      hi: "Мельник любить загадки: однакові слова в нього то вставні, то звичайні члени речення. Перевіряйте: до члена речення можна поставити питання.",
      bye: "Мельник обтрушує борошно з четвертого коліщатка й показує на ліс.",
      tasks: [
        s("Мельник говорить, а ви слухаєте. Розділові знаки пропущено.", "Чим є виділене слово?", ["вставне слово", "член речення"], [["Млин <b>здається</b> порожнім.", 1], ["Млин <b>здається</b> давно не працює.", 0], ["Мій онук <b>може</b> підняти цей лантух.", 1], ["Мій онук <b>може</b> вже спить.", 0], ["Під жорном <b>кажуть</b> живе домовик.", 0], ["Гості <b>кажуть</b> дивні речі.", 1]], "Вставне слово можна вилучити: Млин давно не працює. Член речення вилучити не можна, бо він є частиною думки: здається порожнім, може підняти."),
        o("Мельник показує на вікно. Розділові знаки пропущено.", "У якому реченні слово «видно» вставне?", ["Видно коліщатко закотилося під жорно.", "З горища видно всю долину.", "Крізь вікно видно вогник.", "Звідси добре видно річку."], "Видно, коліщатко закотилося під жорно: «видно» означає «мабуть». В інших реченнях це присудок."),
        g("— Хтось тут господарював, — бурчить мельник.", "Борошно, на мій погляд, розсипали навмисно.", "на мій погляд", "«На мій погляд» указує на джерело думки. Вислів виділяємо з обох боків."),
        g("Ось воно! Чи потрібні тут коми?", "Коліщатко здавалося зовсім маленьким.", "", "Ком не треба: «здавалося маленьким» — присудок, його не можна вилучити.")
      ] },
    { n: "Темний ліс", who: "Сова", a: "🦉", xy: [975, 335],
      hi: "Сова сидить на гілці й пильнує п’яте коліщатко. Вона віддасть його тому, хто не ставить зайвих ком.",
      bye: "Сова кидає вам коліщатко: «Сорока живе на старому дубі. Іди тихо!»",
      tasks: [
        s("— Перевірю твою пам’ять, — каже сова.", "Чи бувають ці слова вставними?", ["завжди вставне", "ніколи не вставне"], [["щоправда", 0], ["навіть", 1], ["мабуть", 0], ["принаймні", 1], ["по-друге", 0], ["майже", 1]], "Завжди вставні: мабуть, отже, по-перше, по-друге, щоправда, а втім. Ніколи не вставні: адже, навіть, нібито, неначебто, принаймні, усе-таки, майже, якраз."),
        g("Навколо дуже тихо. Чи потрібні тут коми?", "У хащі навіть птахи замовкли.", "", "Ком не треба: «навіть» ніколи не буває вставним."),
        g("Стежка губиться в темряві. Поставте коми.", "Стежка, щоправда, заросла папороттю.", "щоправда", "«Щоправда» завжди вставне, у середині речення виділяємо його з обох боків."),
        o("Сова розгортає чотири листочки.", "На якому листочку речення записано правильно?", ["До галявини лишилося принаймні сто кроків.", "До галявини лишилося, майже, сто кроків.", "Сова, усе-таки, вирішила допомогти.", "Адже, темрява їй не страшна."], "«Принаймні», «майже», «усе-таки», «адже» не бувають вставними, тому коми біля них зайві.")
      ] },
    { n: "Гніздо сороки", who: "Сорока", a: "🐦", xy: [790, 195],
      hi: "Сорока сидить на купі блискучих речей. Вона хитра й сипле словами «однак» і «а може», щоб ви помилилися.",
      bye: "Сорока ображено відвертається, а шосте коліщатко вже у вас.",
      tasks: [
        g("Прохання не допомогли. Поставте коми.", "Сорока, однак, не віддавала здобичі.", "однак", "«Однак» у середині простого речення — вставне слово."),
        g("Ви зазираєте в гніздо. Чи потрібні тут коми?", "Однак гніздо виявилося порожнім.", "", "Коми не треба: «однак» на початку речення — сполучник, як «але»."),
        o("Сорока крутить хвостом: де ж вона сховала коліщатко?", "Де коми стоять правильно?", ["А може, воно лежить у дуплі?", "А, може, воно лежить у дуплі?", "А може воно лежить у дуплі?", "А, може воно лежить у дуплі?"], "Сполучник «а» належить до вставного слова, тому після нього коми немає: а може, а втім, а по-друге."),
        o("Чути тихе хропіння. Розділові знаки пропущено.", "У якому реченні «на щастя» — вставний вислів?", ["Сорока на щастя задрімала.", "Сорока зберігала ґудзик на щастя.", "Лісник повісив дзвіночок на щастя.", "Мандрівники кинули в річку монетку на щастя."], "Сорока, на щастя, задрімала: вислів передає радість, його можна вилучити. В інших реченнях є питання: навіщо? на що?")
      ] },
    { n: "Печера", who: "Кажан", a: "🦇", xy: [585, 150],
      hi: "Останнє коліщатко закотилося в печеру. Кажан допоможе, якщо говорити з ним послідовно: він цінує зв’язок думок.",
      bye: "Сьоме коліщатко у вас! З печери вже видно вежу.",
      tasks: [
        { t: "r", say: "Кажан розповідає, як спускатися, але луна переплутала його слова.", q: "Торкайтеся речень у правильному порядку.", list: ["По-перше, засвіти ліхтар.", "По-друге, прив’яжи мотузку.", "По-третє, перевір вузол.", "Отже, тепер можна спускатися."], why: "«По-перше», «по-друге», «по-третє» вказують на порядок думок, а «отже» вводить висновок." },
        o("У печері темно. … , там холодно й вогко.", "Який вставний вислів додає нову думку до попередньої?", ["Крім того", "На диво", "Наприклад", "За словами кажана"], "«Крім того» пов’язує думки: додає ще одну. «На диво» — почуття, «наприклад» — приклад, «за словами кажана» — джерело."),
        g("— Не світи на мене, — просить кажан.", "Кажани, наприклад, не люблять яскравого світла.", "наприклад", "«Наприклад» пов’язує думки. Слово можна вилучити, тому виділяємо його комами."),
        g("Ліхтар вихоплює з темряви блискучий зубчик!", "Одним словом, пошуки закінчено.", "Одним словом", "«Одним словом» підсумовує сказане. Вислів стоїть на початку речення, тому кома одна.")
      ] },
    { n: "Вежа", who: "Годинникар Остап", a: "👴", xy: [290, 150], last: true,
      hi: "Остап уже чекає біля годинника. Лишилося скласти механізм, поки не зійшло сонце.",
      bye: "",
      tasks: [
        g("Остап оглядає циферблат.", "Стрілки, мабуть, трохи заіржавіли.", "мабуть", "«Мабуть» завжди вставне, передає припущення."),
        g("Остап дає вам маслянку й ключ.", "По-перше, змасти вісь, а по-друге, заведи пружину.", ["По-перше", "по-друге"], "Після «по-перше» — кома. Перед «а» кома розділяє дві частини, а після «а» її немає, бо сполучник належить до вставного слова «а по-друге»."),
        o("Остап прислухається: «На превелике диво, дзвін озвався сам».", "Що передає вставний вислів?", ["почуття мовця", "джерело інформації", "порядок думок", "ввічливість"], "Остап здивований: «на превелике диво» передає почуття."),
        g("Остап усміхається. Поставте останні коми!", "Усі коліщата, як бачиш, на своїх місцях.", "як бачиш", "«Як бачиш» привертає увагу співрозмовника. Вислів виділяємо з обох боків.")
      ] }
  ];
  const START = [80, 520], W = 1100, H = 620;
  const COATS = [["#e4572e", "червона куртка"], ["#2f9e8f", "бірюзова куртка"], ["#e0a526", "жовта куртка"]];

  /* ───── Збереження ───── */
  const fresh = () => ({ n: 0, at: -1, stars: [], coat: 0 });
  function load() { try { const x = JSON.parse(localStorage.getItem(KEY) || "null"); if (x && x.stars) return Object.assign(fresh(), x); } catch (e) { /* приватний режим */ } return fresh(); }
  let SV = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(SV)); } catch (e) { /* приватний режим */ } };
  const total = () => SV.stars.reduce((a, b) => a + (b || 0), 0);

  /* ───── Мапа ───── */
  const P = [START].concat(PT.map(p => p.xy));
  /* Плавна стежка через усі точки: окрема крива на кожному відтинку. */
  const SEG = P.slice(1).map((b, i) => {
    const a = P[i], a0 = P[i - 1] || a, b1 = P[i + 2] || b, k = 0.17;
    return `M${a[0]} ${a[1]} C${a[0] + (b[0] - a0[0]) * k} ${a[1] + (b[1] - a0[1]) * k} ${b[0] - (b1[0] - a[0]) * k} ${b[1] - (b1[1] - a[1]) * k} ${b[0]} ${b[1]}`;
  });
  const tree = (x, y, z = 1) => `<g transform="translate(${x} ${y}) scale(${z})"><rect x="-3" y="-8" width="6" height="12" fill="#4a3426"/><path d="M0 -58 L18 -26 H9 L22 -6 H-22 L-9 -26 H-18 Z" fill="#1f5a4a"/><path d="M0 -58 L18 -26 H9 L22 -6 H0 Z" fill="#17473b"/></g>`;
  const house = (x, y, c) => `<g transform="translate(${x} ${y})"><rect x="-20" y="-24" width="40" height="26" fill="#d9c7a3"/><path d="M-26 -22 L0 -44 L26 -22 Z" fill="${c}"/><rect x="-5" y="-12" width="10" height="14" fill="#5a3d2b"/><rect x="8" y="-17" width="8" height="8" fill="#ffd27a"/></g>`;
  const LAND = `
    <rect width="${W}" height="${H}" fill="#3d7a5a"/>
    <path d="M0 330 Q200 270 420 330 T820 300 T1100 350 V620 H0 Z" fill="#4a8a62"/>
    <path d="M0 540 Q260 470 520 560 T1100 520 V620 H0 Z" fill="#5b9a66"/>
    <path d="M440 -10 C410 90 500 210 455 330 S400 480 430 630" fill="none" stroke="#2f6f9c" stroke-width="46"/>
    <path d="M440 -10 C410 90 500 210 455 330 S400 480 430 630" fill="none" stroke="#4d97c4" stroke-width="30"/>
    <path d="M500 105 L560 20 L600 62 L650 -4 L735 105 Z" fill="#6d6f86"/><path d="M650 -4 L735 105 H640 Z" fill="#55576d"/><path d="M633 20 L650 -4 L668 20 L650 30 Z" fill="#eef1ff"/>
    <path d="M556 124 Q585 66 614 124 Z" fill="#1b1a2b"/>
    <path d="M200 128 Q290 50 385 128 Z" fill="#4a8a62"/>
    ${house(60, 470, "#b2452f")}${house(125, 432, "#356a9c")}${house(140, 575, "#b2452f")}${house(238, 410, "#7a4b8f")}
    ${[[330, 420], [350, 590], [285, 560], [530, 470], [690, 560], [640, 590], [700, 330], [40, 300], [90, 250], [150, 290], [60, 170], [120, 120]].map(t => tree(...t, .8)).join("")}
    ${[[900, 270], [940, 255], [1010, 260], [1050, 300], [1070, 360], [1030, 400], [920, 400], [890, 340], [1060, 450], [1000, 445], [1080, 240], [860, 295]].map(t => tree(...t, 1.15)).join("")}
    <g transform="translate(800 425)"><path d="M-22 0 L-15 -62 H15 L22 0 Z" fill="#e8dcc0"/><path d="M-19 -60 L0 -82 L19 -60 Z" fill="#8a3b2a"/><rect x="-6" y="-18" width="12" height="18" fill="#5a3d2b"/><g transform="translate(0 -62)"><g class="pg-sails"><path d="M-3 0 H3 L6 -52 H-6 Z M-3 0 H3 L6 52 H-6 Z M0 -3 V3 L52 6 V-6 Z M0 -3 V3 L-52 6 V-6 Z" fill="#fff6dd" stroke="#8a7a5a"/></g></g></g>
    <g transform="translate(790 150)"><rect x="-8" y="-6" width="16" height="36" fill="#4a3426"/><circle cy="-34" r="34" fill="#2c6b46"/><circle cx="-24" cy="-18" r="20" fill="#2c6b46"/><circle cx="25" cy="-16" r="21" fill="#245a3b"/><ellipse cy="-20" rx="17" ry="7" fill="#7a5a35"/></g>
    <g transform="translate(610 345)"><rect x="-3" y="-38" width="6" height="44" fill="#6b4a2e"/><path d="M-28 -36 H18 L28 -29 L18 -22 H-28 Z" fill="#c69a5c"/><path d="M26 -18 H-14 L-24 -12 L-14 -6 H26 Z" fill="#b0854b"/></g>
    <g transform="translate(290 118)"><rect x="-19" y="-88" width="38" height="92" fill="#cdb78d"/><rect x="0" y="-88" width="19" height="92" fill="#b8a077"/><path d="M-25 -86 L0 -118 L25 -86 Z" fill="#7a3040"/><circle cy="-64" r="13" fill="#fff8e6" stroke="#5a3d2b" stroke-width="2"/><g class="pg-hands" stroke="#3a2a1e" stroke-width="2.4" stroke-linecap="round"><line y1="-64" y2="-73"/><line y1="-64" y2="-57" class="pg-min" x2="0"/></g><rect x="-6" y="-16" width="12" height="20" fill="#5a3d2b"/></g>`;
  const bridge = (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-34" y="-12" width="68" height="24" rx="3" fill="#9a6b3f"/><path d="M-26 -12 V12 M-13 -12 V12 M0 -12 V12 M13 -12 V12 M26 -12 V12" stroke="#6f4a2a" stroke-width="2"/></g>`;
  const heroSvg = c => `<g class="pg-body"><g class="pg-leg a"><rect x="-6" y="-16" width="5" height="17" rx="2" fill="#2b2f55"/></g><g class="pg-leg b"><rect x="1" y="-16" width="5" height="17" rx="2" fill="#383d6e"/></g><rect x="-13" y="-36" width="8" height="17" rx="3" fill="#6b4a2e"/><rect x="-8" y="-38" width="16" height="24" rx="6" fill="${c}"/><circle cy="-46" r="9" fill="#f3c9a0"/><path d="M-10 -47 Q-9 -59 1 -58 Q11 -57 9 -47 Q2 -52 -10 -47 Z" fill="#4a2c1c"/><path d="M6 -30 L16 -26" stroke="${c}" stroke-width="5" stroke-linecap="round"/><rect x="13" y="-27" width="8" height="11" rx="2" fill="#ffdf80" stroke="#6b4a2e"/></g>`;
  const gear = `<path d="M-2 -9h4l1 3 3-1 2 3-2 2 3 1v3l-3 1 2 3-3 2-3-1-1 3h-3l-1-3-3 1-2-3 2-3-3-1v-3l3-1-2-2 2-3 3 1z" fill="#e8b93c" stroke="#7a5a10"/><circle r="3" fill="#7a5a10"/>`;

  /* ───── Стан ───── */
  let G = { view: "map" }, walk = null, pos = null, cam = null;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const box = () => document.getElementById("pgame");

  function newTask() {
    const t = G.list[G.k];
    G.done = false; G.msg = null; G.miss = false; G.rub = false;
    if (t.t === "g") { const w = t.ans.split(" "); G.words = w.map(x => x.replace(/,$/, "")); G.need = w.map(x => /,$/.test(x)); G.put = w.map(() => false); G.bad = new Set(); }
    if (t.t === "o") { G.order = shuffle(t.opts.map((_, i) => i)); G.off = new Set(); }
    if (t.t === "s") { G.items = shuffle(t.items); G.si = 0; G.got = [[], []]; }
    if (t.t === "r") { do { G.order = shuffle(t.list.map((_, i) => i)); } while (G.order.every((x, i) => x === i)); G.seq = []; }
  }
  function arrive(i) {
    const p = PT[i], drop = Math.floor(Math.random() * 3);
    G = { view: "hello", i, list: p.tasks.filter((_, k) => k !== drop), k: 0, lost: 0, rubs: 1 };
    render(); focusMain();
  }
  function miss(txt) {
    if (!G.miss) { G.miss = true; G.lost++; }
    G.msg = { ok: false, t: txt };
  }
  function win() { G.done = true; G.msg = { ok: true, t: G.list[G.k].why }; }
  function finish() {
    const st = Math.max(1, 3 - G.lost), i = G.i;
    G.first = SV.n <= i; G.st = st;
    SV.stars[i] = Math.max(SV.stars[i] || 0, st); SV.n = Math.max(SV.n, i + 1); save();
    G.view = PT[i].last ? "end" : "won";
  }

  /* ───── Хода ───── */
  const segEl = i => box().querySelector(`[data-seg="${i}"]`);
  function place(x, y, dir) {
    pos = [x, y]; const el = box(); if (!el) return;
    const h = el.querySelector(".pg-hero"); if (h) h.setAttribute("transform", `translate(${x} ${y}) scale(${dir || 1} 1)`);
    el.querySelectorAll(".pg-lamp").forEach(c => { c.setAttribute("cx", x); c.setAttribute("cy", y - 20); });
    look();
  }
  /* Камера йде за героєм: на телефоні показуємо частину мапи, на широкому екрані — всю. */
  function look() {
    const svg = box() && box().querySelector(".pg-map"); if (!svg) return;
    const r = svg.getBoundingClientRect(), ratio = r.width / Math.max(1, r.height);
    let h = Math.min(H, r.width < 700 ? 340 : r.height < 330 ? 360 : H), w = h * ratio;
    if (w > W) { w = W; h = Math.min(H, w / ratio); }
    const c = pos || START, x = Math.max(0, Math.min(W - w, c[0] - w / 2)), y = Math.max(0, Math.min(H - h, c[1] - 30 - h / 2));
    svg.setAttribute("viewBox", `${x} ${y} ${w} ${h}`);
  }
  function go(to) {
    if (walk || to > SV.n || to >= PT.length) return;
    const from = SV.at, end = () => { walk = null; SV.at = to; save(); arrive(to); };
    if (from === to || calm()) { const q = P[to + 1]; place(q[0], q[1]); return end(); }
    const step = to > from ? 1 : -1, legs = [];
    for (let i = from; i !== to; i += step) legs.push(step > 0 ? i + 1 : i);
    G = { view: "map", going: true }; render();
    const speed = 170 * Math.max(1, legs.length / 2); // далекий шлях проходимо швидше
    let k = 0, d = 0, t0 = performance.now();
    const tick = t => {
      if (!box()) { walk = null; return; }
      const el = segEl(legs[k]), len = el.getTotalLength(); d += speed * Math.min(.25, (t - t0) / 1000); t0 = t;
      const done = d >= len, q = el.getPointAtLength(step > 0 ? Math.min(d, len) : Math.max(0, len - d));
      place(q.x, q.y, pos && q.x < pos[0] - .05 ? -1 : pos && q.x > pos[0] + .05 ? 1 : undefined);
      if (done) { d = 0; k++; if (k >= legs.length) return end(); }
      walk = requestAnimationFrame(tick);
    };
    box().querySelector(".pg-hero").classList.add("walk");
    walk = requestAnimationFrame(tick);
  }

  /* ───── Екрани ───── */
  const starsHtml = n => `<span class="pg-st" aria-label="Зірок: ${n} з 3">${[0, 1, 2].map(i => `<i class="${i < n ? "on" : ""}">★</i>`).join("")}</span>`;
  function mapHtml() {
    const next = SV.n < PT.length ? SV.n : -1, dawn = SV.n >= PT.length;
    const pts = PT.map((p, i) => {
      const st = i < SV.n ? "ok" : i === next ? "next" : "lock", act = i <= SV.n;
      return `<g class="pg-pt ${st}" transform="translate(${p.xy[0]} ${p.xy[1]})" ${act ? `data-p="walk" data-i="${i}" role="button" tabindex="0"` : ""} aria-label="${i + 1}. ${p.n}${st === "ok" ? ", пройдено, зірок: " + (SV.stars[i] || 0) : st === "next" ? ", наступна точка" : ", ще закрито"}">
        <circle r="26" fill="transparent"/>${st === "next" ? '<circle r="18" class="pg-ping"/>' : ""}<circle r="14" class="pg-dot"/>${st === "ok" ? gear : `<text y="5" text-anchor="middle">${i + 1}</text>`}
        <g class="pg-name" transform="translate(0 32)"><rect x="${-p.n.length * 4.6 - 8}" y="-11" width="${p.n.length * 9.2 + 16}" height="20" rx="5"/><text y="4" text-anchor="middle">${p.n}</text></g></g>`;
    }).join("");
    const lit = PT.slice(0, SV.n).map(p => `<circle cx="${p.xy[0]}" cy="${p.xy[1] - 20}" r="135" fill="url(#pgL)"/>`).join("");
    return `<svg class="pg-map ${dawn ? "dawn" : ""}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="group" aria-label="Мапа: пройдено точок ${SV.n} з ${PT.length}">
      <defs><radialGradient id="pgL"><stop offset="0" stop-color="#000"/><stop offset=".55" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <mask id="pgM"><rect width="${W}" height="${H}" fill="#fff"/>${lit}${next >= 0 ? `<circle cx="${PT[next].xy[0]}" cy="${PT[next].xy[1] - 10}" r="80" fill="url(#pgL)"/>` : ""}<circle class="pg-lamp" r="150" fill="url(#pgL)"/></mask></defs>
      ${LAND}
      ${SEG.map((d, i) => `<path d="${d}" class="pg-road ${i <= SV.n ? "" : "far"}"/>`).join("")}
      ${bridge(426, 505, -4)}${bridge(452, 146, -2)}
      ${SEG.map((d, i) => `<path d="${d}" data-seg="${i}" fill="none"/>`).join("")}
      ${dawn ? "" : `<rect width="${W}" height="${H}" fill="#0b1236" opacity=".72" mask="url(#pgM)" pointer-events="none"/>`}
      ${pts}
      <g class="pg-hero" pointer-events="none">${heroSvg(COATS[SV.coat][0])}</g></svg>`;
  }
  function topHtml() {
    return `<div class="pg-top"><button type="button" class="pg-x" data-p="close" aria-label="Закрити гру">✕</button><b class="pg-logo">Стежка до вежі</b><span class="pg-cnt" title="Знайдені коліщата"><svg viewBox="-12 -12 24 24" aria-hidden="true">${gear}</svg>${Math.min(7, SV.n)} з 7</span><span class="pg-cnt">★ ${total()} з ${PT.length * 3}</span></div>`;
  }
  const say = (a, who, txt) => `<div class="pg-say"><span class="pg-ava" aria-hidden="true">${a}</span><div><b>${esc(who)}</b><p>${esc(txt)}</p></div></div>`;
  function taskHtml() {
    const p = PT[G.i], t = G.list[G.k]; let h = "";
    if (t.t === "g") {
      const last = G.words.length - 1;
      h = `<p class="pg-q">Торкніться місця між словами, де потрібна кома. Якщо ком не треба, відразу натисніть «Перевірити».</p><div class="pg-sent">${G.words.map((w, i) => {
        const cls = G.rub && t.ins && inside(t, i) ? " rub" : "";
        return `<span class="pg-w${cls}">${esc(w)}</span>${i < last ? `<button type="button" class="pg-gap${G.put[i] ? " on" : ""}${G.bad.has(i) ? " bad" : ""}" data-p="gap" data-i="${i}" ${G.done ? "disabled" : ""} aria-pressed="${G.put[i]}" aria-label="Кома після «${esc(w)}»">${G.put[i] ? "," : ""}</button>` : ""}`;
      }).join("")}</div>`;
      if (!G.done) h += `<div class="pg-acts"><button type="button" class="pg-go" data-p="check">Перевірити</button><button type="button" class="pg-soft" data-p="rub" ${G.rub || !G.rubs ? "disabled" : ""}>Тест на гумку: ${G.rubs}</button></div>${G.rub && !t.ins ? '<p class="pg-hint">Жодного слова не можна стерти без втрати змісту.</p>' : G.rub ? '<p class="pg-hint">Закреслене можна стерти, і речення живе.</p>' : ""}`;
    } else if (t.t === "o") {
      h = `<p class="pg-q"><b>${esc(t.q)}</b></p><div class="pg-opts">${G.order.map(i => `<button type="button" class="pg-opt${G.done && i === 0 ? " ok" : ""}${G.off.has(i) ? " no" : ""}" data-p="opt" data-i="${i}" ${G.done || G.off.has(i) ? "disabled" : ""}>${esc(t.opts[i])}</button>`).join("")}</div>`;
    } else if (t.t === "s") {
      h = `<p class="pg-q"><b>${esc(t.q)}</b>${G.done ? "" : ` ${G.si + 1} з ${G.items.length}`}</p>${G.done ? "" : `<div class="pg-one">${G.items[G.si][0]}</div>`}<div class="pg-cats">${t.cats.map((c, k) => `<div><button type="button" class="pg-opt" data-p="cat" data-i="${k}" ${G.done ? "disabled" : ""}>${esc(c)}</button><ul>${G.got[k].map(x => `<li>${x}</li>`).join("")}</ul></div>`).join("")}</div>`;
    } else {
      h = `<p class="pg-q"><b>${esc(t.q)}</b></p>${G.seq.length ? `<ol class="pg-seq">${G.seq.map(i => `<li>${esc(t.list[i])}</li>`).join("")}</ol>` : ""}<div class="pg-opts">${G.order.filter(i => !G.seq.includes(i)).map(i => `<button type="button" class="pg-opt" data-p="seq" data-i="${i}">${esc(t.list[i])}</button>`).join("")}</div>`;
    }
    const m = G.msg ? `<div class="pg-msg ${G.msg.ok ? "ok" : "no"}" role="status"><b>${G.msg.ok ? (G.miss ? "Виправлено!" : "Правильно!") : "Ще ні."}</b> ${esc(G.msg.t)}</div>` : "";
    return `<section class="pg-card" tabindex="-1"><div class="pg-step">${G.list.map((_, i) => `<i class="${i < G.k || i === G.k && G.done ? "ok" : i === G.k ? "now" : ""}"></i>`).join("")}<span>${esc(p.n)}: завдання ${G.k + 1} з ${G.list.length}</span></div>
      ${say(p.a, p.who, t.say)}${h}${m}${G.done ? `<div class="pg-acts"><button type="button" class="pg-go" data-p="next">${G.k + 1 < G.list.length ? "Далі" : p.last ? "Запустити годинник" : "Забрати коліщатко"}</button></div>` : ""}</section>`;
  }
  /* Чи належить слово i до вставного вислову (для «тесту на гумку»). */
  function inside(t, i) {
    return [].concat(t.ins).some(ins => {
      const w = ins.split(" ");
      for (let a = 0; a + w.length <= G.words.length; a++) if (w.every((x, k) => G.words[a + k] === x)) return i >= a && i < a + w.length;
      return false;
    });
  }
  function panel() {
    const v = G.view;
    if (v === "task") return taskHtml();
    if (v === "hello") { const p = PT[G.i]; return `<section class="pg-card" tabindex="-1">${say(p.a, p.n, p.hi)}<div class="pg-acts"><button type="button" class="pg-go" data-p="begin">До завдань</button><button type="button" class="pg-soft" data-p="map">До мапи</button></div></section>`; }
    if (v === "won") return `<section class="pg-card" tabindex="-1">${say(PT[G.i].a, G.first ? "Коліщатко знайдено!" : "Точку пройдено ще раз!", PT[G.i].bye)}<div class="pg-acts">${starsHtml(G.st)}${G.i + 1 < PT.length ? `<button type="button" class="pg-go" data-p="walk" data-i="${G.i + 1}">Іти далі: ${PT[G.i + 1].n}</button>` : ""}<button type="button" class="pg-soft" data-p="map">До мапи</button></div></section>`;
    if (v === "end") {
      const n = total(), all = PT.length * 3;
      return `<section class="pg-card pg-end" tabindex="-1"><h2>Бам! Годинник пішов</h2><p>Над містечком сходить сонце, а вежа знову відлічує час. ${n === all ? "Усі коми на місці, і Остап вручає вам ключ від вежі: ви — майстер вставних слів." : "Остап дякує вам: без ваших ком годинник мовчав би й далі."}</p>
        <p class="pg-sum">★ ${n} з ${all}</p><p>${n === all ? "Зібрано всі зірки!" : "Щоб зібрати всі зірки, поверніться до будь-якої точки на мапі."}</p><div class="pg-acts"><button type="button" class="pg-go" data-p="map">До мапи</button><button type="button" class="pg-soft" data-p="close">До теорії</button></div></section>`;
    }
    if (G.going) return '<p class="pg-tip" role="status">Герой у дорозі…</p>';
    const nx = PT[SV.n], coats = COATS.map((c, i) => `<button type="button" class="pg-coat" data-p="coat" data-i="${i}" aria-pressed="${SV.coat === i}" aria-label="${c[1]}" style="--c:${c[0]}"></button>`).join("");
    return `<section class="pg-card" tabindex="-1">${SV.n === 0 ? `<p class="pg-lead">Опівночі годинник на вежі зупинився. Сорока порозносила його коліщата всією округою, а годинникар Остап лишив записку. Пройдіть стежкою, зберіть сім коліщат і запустіть годинник до світанку.</p>` : nx ? `<p class="pg-lead">Наступна точка — <b>${nx.n}</b>. До пройдених точок можна повернутися по зірки.</p>` : `<p class="pg-lead">Годинник іде! Виберіть будь-яку точку, щоб пройти її ще раз.</p>`}
      <div class="pg-acts">${nx ? `<button type="button" class="pg-go" data-p="walk" data-i="${SV.n}">${SV.n ? "Іти далі" : "Вирушити"}</button>` : ""}<span class="pg-coats"><span>Куртка</span>${coats}</span>${SV.n ? '<button type="button" class="pg-link" data-p="reset">Почати з нуля</button>' : ""}</div>
      ${SV.n ? `<div class="pg-list" role="group" aria-label="Пройдені точки">${PT.slice(0, SV.n).map((p, i) => `<button type="button" class="pg-chip" data-p="walk" data-i="${i}">${p.n} <b aria-label="зірок: ${SV.stars[i]} з 3">${"★".repeat(SV.stars[i] || 0)}<i>${"★".repeat(3 - (SV.stars[i] || 0))}</i></b></button>`).join("")}</div>` : ""}
      <p class="pg-tip">За точку можна отримати 3 зірки, помилка забирає одну. Гра не входить в оцінювання.</p></section>`;
  }
  function render() {
    let el = box();
    if (!el) {
      el = document.createElement("div"); el.id = "pgame"; el.className = "pg"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Гра «Стежка до вежі»"); document.body.appendChild(el);
    }
    el.dataset.view = G.view;
    el.innerHTML = `<div class="pg-in">${topHtml()}<div class="pg-scene">${mapHtml()}</div><div class="pg-panel">${panel()}</div></div>`;
    const q = walk || !pos ? P[SV.at + 1] : pos; place(q[0], q[1]);
    cards();
  }
  function focusMain() { const c = box() && box().querySelector(".pg-card"); if (c) c.focus({ preventScroll: true }); if (box()) box().scrollTop = 0; }
  let opener = null;
  function open() { SV = load(); opener = document.activeElement; G = { view: "map" }; pos = null; render(); document.documentElement.classList.add("mt-open"); focusMain(); }
  function close() { if (walk) cancelAnimationFrame(walk); walk = null; const el = box(); if (el) el.remove(); document.documentElement.classList.remove("mt-open"); const b = opener && opener.isConnected ? opener : document.querySelector("[data-path-open]"); if (b) b.focus({ preventScroll: true }); }

  /* ───── Картка в теорії ───── */
  function card() {
    const n = SV.n;
    return `<div class="mc-art"><svg viewBox="0 0 220 130" aria-hidden="true"><path d="M0 92 Q60 66 120 90 T220 80 V130 H0 Z" fill="#4a8a62"/><path d="M14 116 C60 90 84 128 122 104 S168 92 178 78" fill="none" stroke="#e9cf98" stroke-width="7" stroke-linecap="round" stroke-dasharray="1 12"/><g transform="translate(178 74) scale(.62)"><rect x="-19" y="-88" width="38" height="92" fill="#cdb78d"/><path d="M-25 -86 L0 -118 L25 -86 Z" fill="#7a3040"/><circle cy="-64" r="13" fill="#fff8e6" stroke="#5a3d2b" stroke-width="2"/><path d="M0 -64 V-73 M0 -64 H7" stroke="#3a2a1e" stroke-width="2.4"/></g><g transform="translate(52 108)">${heroSvg(COATS[SV.coat][0])}</g></svg></div><div class="mc-txt"><b>Гра «Стежка до вежі»</b>
      <p>Герой іде від точки до точки, виконує завдання зі вставними словами й збирає коліщата для годинника.</p>
      <p class="mc-prog">${n >= PT.length ? `Годинник запущено! ★ ${total()} з ${PT.length * 3}` : `Пройдено точок: ${n} з ${PT.length}`}</p>
      <button type="button" class="btn primary" data-path-open>${n ? (n >= PT.length ? "До мапи" : "Продовжити") : "Грати"}</button></div>`;
  }
  const put = el => { el.innerHTML = card(); el.dataset.on = "1"; };
  function cards() { document.querySelectorAll("[data-path]").forEach(put); }
  function mount() { document.querySelectorAll("[data-path]:not([data-on])").forEach(put); }

  function act(b) {
    const a = b.dataset.p, i = Number(b.dataset.i), t = G.list && G.list[G.k];
    if (a === "close") return close();
    if (walk) return;
    if (a === "walk") return go(i);
    if (a === "map") G = { view: "map" };
    else if (a === "coat") { SV.coat = i; save(); }
    else if (a === "reset") { if (!confirm("Почати гру з нуля? Пройдені точки й зірки зникнуть.")) return; const c = SV.coat; SV = fresh(); SV.coat = c; save(); pos = null; G = { view: "map" }; }
    else if (a === "begin") { G.view = "task"; newTask(); }
    else if (a === "next") { if (G.k + 1 < G.list.length) { G.k++; newTask(); } else finish(); }
    else if (a === "gap") { G.put[i] = !G.put[i]; G.bad.delete(i); G.msg = null; }
    else if (a === "rub") { G.rubs--; G.rub = true; }
    else if (a === "check") {
      G.bad = new Set(G.put.map((x, k) => x !== G.need[k] ? k : -1).filter(k => k >= 0));
      if (!G.bad.size) win();
      else { const extra = [...G.bad].some(k => G.put[k]), few = [...G.bad].some(k => !G.put[k]); miss(extra && few ? "Одна кома зайва або стоїть не там, а десь коми бракує. Місця позначено." : extra ? "Є зайва кома, її позначено. Спробуйте вилучити слово: чи зберігся зміст?" : "Коми бракує там, де позначено. Вставне слово в середині речення виділяємо з обох боків."); }
    }
    else if (a === "opt") { if (i === 0) win(); else { G.off.add(i); miss("Прочитайте ще раз: яке слово можна вилучити й що воно передає?"); if (t.opts.length - G.off.size === 1) win(); } }
    else if (a === "cat") {
      const it = G.items[G.si];
      if (it[1] === i) { G.got[i].push(it[0]); G.si++; G.msg = null; if (G.si >= G.items.length) win(); }
      else miss("Цей приклад належить до іншої групи. Спробуйте ще раз.");
    }
    else if (a === "seq") { if (i === G.seq.length) { G.seq.push(i); G.msg = null; if (G.seq.length === t.list.length) win(); } else miss("Зважайте на вставні слова: вони показують порядок."); }
    const el = box(), top = el.scrollTop; render(); el.scrollTop = top;
    const same = el.querySelector(`[data-p="${a}"]${b.dataset.i != null ? `[data-i="${b.dataset.i}"]` : ""}:not([disabled])`);
    if (/^(begin|next|map|reset)$/.test(a)) focusMain();
    else if (G.done) { const n = el.querySelector('[data-p="next"]'); if (n) { n.focus({ preventScroll: true }); n.scrollIntoView({ block: "nearest" }); } }
    else if (same) same.focus({ preventScroll: true });
    else { const c = el.querySelector(".pg-card"); if (c) c.focus({ preventScroll: true }); }
  }
  document.addEventListener("click", e => {
    if (!e.target.closest) return;
    if (e.target.closest("[data-path-open]")) { e.preventDefault(); return open(); }
    const b = e.target.closest("#pgame [data-p]"); if (b && !b.disabled) act(b);
  });
  document.addEventListener("keydown", e => {
    const el = box(); if (!el) return;
    if (e.key === "Escape") return close();
    if ((e.key === "Enter" || e.key === " ") && e.target.matches && e.target.matches("g[data-p]")) { e.preventDefault(); return act(e.target); }
    if (e.key === "ArrowRight" && !walk && (G.view === "map" || G.view === "won")) { e.preventDefault(); go(G.view === "won" ? G.i + 1 : SV.n); }
    if (e.key === "Tab") { // фокус лишаємо у вікні гри
      const f = [...el.querySelectorAll("button:not([disabled]), g[tabindex]")]; if (!f.length) return;
      const a = document.activeElement; if (!el.contains(a)) { e.preventDefault(); f[0].focus(); }
      else if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  window.addEventListener("resize", () => { if (box()) look(); });

  new MutationObserver(mount).observe(document.documentElement, { childList: true, subtree: true });
  mount();
  window.MGPath = { open, close, PT };
})();
