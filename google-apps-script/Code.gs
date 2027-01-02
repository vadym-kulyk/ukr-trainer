/**
 * Приймач результатів для тренажера «Дослівно».
 * Вставте цей код у Google Таблицю: Розширення → Apps Script, потім
 * Розгорнути → Нове розгортання → Веб-застосунок (доступ: «Усі»).
 * Аркуш «Результати»: кожен учень — один рядок, оновлюється після кожної відповіді.
 *   Стовпець «Прогрес» — шкала з 20 поділок: довжина показує, скільки виконано, колір — частку правильних
 *   (червоний < 30 %, помаранчевий < 50 %, жовтий < 70 %, салатовий < 85 %, зелений ≥ 85 %),
 *   блідо-червона частина — помилки; поруч підпис «виконано % · правильно %».
 *   Відсотки в стовпцях тем мають кольорову заливку. Аркуш «НМТ» має шкалу найкращого балу 100–200.
 * Стовпець «Робота над помилками» — скільки помилок учень виправив у розділі «Мої помилки» (перший результат теми не змінюється).
 * Аркуш «Спроби»: кожна відповідь учня — окремий рядок (і кроки роботи над помилками).
 * Аркуш «ЗНО»: прогрес у темах банку завдань ЗНО (відсоток правильних у кожній темі).
 * Аркуш «НМТ»: результати симуляцій НМТ (бал за шкалою 100–200, тестовий бал, кількість спроб).
 * Аркуш «Профілі»: облікові записи учнів (ім’я, клас, захищений PIN-код).
 * Аркуші «Повідомлення», «Відповіді учнів», «Призначення» ведуться з адмін-панелі (admin.html).
 * Аркуш «Помилки в завданнях»: що учні надіслали кнопкою «Помилка в завданні».
 *   Пароль адміністратора: меню таблиці «Тренажер» → «Задати пароль адміністратора».
 *   Забув PIN? Очистіть клітинку «PIN (хеш)» у рядку учня — під час наступного входу
 *   учень задасть новий PIN.
 */

const SHEET_NAME = 'Результати';
const LOG_SHEET = 'Спроби';
const SERVICE_VERSION = 26;
const ZNO_SHEET = 'ЗНО';
const NMT_SHEET = 'НМТ';
const PROFILE_SHEET = 'Профілі';
const PROFILE_HEADER = ['Ключ', 'Учень', 'Клас', 'PIN (хеш)', 'Сіль', 'Створено', 'Останній вхід'];
const MAX_FAILS = 8;
const LOG_HEADER = ['Час', 'Учень', 'Тема', 'Спроба теми №', 'Завдання №', 'Тип завдання', 'Результат', 'Запитання', 'Відповідь учня', 'Правильна відповідь',
  'Час на завдання, с', 'Виходів зі сторінки', 'Поза сторінкою, с'];
const TYPE_NAMES = { one: 'одна відповідь', multi: 'кілька відповідей', sort: 'розподіл за групами', match: 'відповідність', order: 'порядок',
  single: 'ЗНО: одна відповідь', multiple: 'ЗНО: кілька відповідей', matching: 'ЗНО: відповідність', nmt: 'НМТ: симуляція', nmtq: 'НМТ: завдання тесту', fix: 'робота над помилками',
  th: 'тренування теорії', wu: 'щоденна розминка', diag: 'діагностика', ctl: 'моніторингова робота' };
const EXTRA_TYPES = [TYPE_NAMES.th, TYPE_NAMES.wu, TYPE_NAMES.diag, TYPE_NAMES.ctl];
const TASKS_PER_TOPIC = 100;
const TOPICS = [
  ['stress', '1.1 Склад. Наголос'],
  ['sounds', '1.1 Співвідношення звуків і букв'],
  ['eio', '1.2 Ненаголошені е, и, о'],
  ['prefix', '1.2 Правопис префіксів'],
  ['simpl', '1.2 Спрощення в групах приголосних'],
  ['change', '1.2 Зміни приголосних при творенні слів'],
  ['apos', '1.2 Апостроф'],
  ['soft', '1.2 М’який знак'],
  ['yo', '1.2 Сполучення йо, ьо'],
  ['double', '1.2 Подвоєння літер'],
  ['foreign', '1.2 Слова іншомовного походження'],
  ['caps', '1.2 Велика буква та лапки у власних назвах'],
  ['compound', '1.2 Складні слова'],
  ['ne', '1.2 Правопис не з різними частинами мови'],
  ['uv', '1.2 Чергування у–в, і–й'],
  ['meaning', '1.3 Лексичне значення слова'],
  ['antonym', '1.3 Антоніми'],
  ['lexerr', '1.3 Лексична помилка'],
  ['phraseo', '1.3 Фразеологія'],
  // Теми, додані пізніше, — в кінці, щоб не зсувати наявні стовпці.
  ['assim_place', '1.1 Уподібнення за місцем творення'],
  ['assim_manner', '1.1 Уподібнення за способом творення'],
  ['alt_vowels', '1.1 Чергування голосних'],
  ['alt_cons', '1.1 Чергування приголосних'],
  ['unst_ph', '1.1 Ненаголошені [е], [и], [о]'],
  ['nn_adj', '1.2 Н та нн у прикметниках'],
  ['nn_part', '1.2 Н та нн у дієприкметниках'],
  ['comp_tog', '1.2 Складні слова разом'],
  ['comp_hyph', '1.2 Складні слова через дефіс'],
  ['dash_sp', '1.6 Тире між підметом і присудком'],
  ['ne_verb', '1.2 Не з дієсловами й дієприслівниками'],
  ['ne_noun', '1.2 Не з іменниками й прикметниками'],
  ['ne_part', '1.2 Не з дієприкметниками'],
  ['ne_adv', '1.2 Не і ні з прислівниками, займенниками'],
  ['sep_attr', '1.6 Відокремлені означення та прикладки'],
  ['sep_adv', '1.6 Відокремлені обставини'],
  ['sep_obj', '1.6 Відокремлені додатки'],
  ['n_pos', '1.4 Іменник як частина мови'],
  ['n_kinds', '1.4 Істоти й неістоти, конкретні й абстрактні'],
  ['n_gender', '1.4 Рід іменників'],
  ['n_number', '1.4 Число іменників'],
  ['n_cases', '1.4 Відмінки, відміни та групи'],
  ['n_decl1', '1.4 І відміна'],
  ['n_decl2', '1.4 ІІ відміна'],
  ['n_gen_au', '1.4 Родовий однини -а(-я), -у(-ю)'],
  ['n_decl34', '1.4 ІІІ і IV відміни'],
  ['n_voc', '1.4 Кличний відмінок'],
  ['n_patr', '1.4 Імена по батькові й прізвища'],
  ['n_suff', '1.4 Е, и, і в суфіксах іменників'],
  ['n_ne', '1.4 Не з іменниками'],
  ['n_comp', '1.4 Складні іменники'],
  ['cr_base', '1.5 Граматична основа: підмет і присудок'],
  ['cr_pred', '1.5 Види присудків'],
  ['cr_attr', '1.5 Означення і прикладка'],
  ['cr_obj', '1.5 Додаток: прямий і непрямий'],
  ['cr_adv', '1.5 Обставина та її види'],
  ['cr_all', '1.5 Розбір речення за членами'],
  ['aj_pos', '1.4 Прикметник як частина мови'],
  ['aj_kinds', '1.4 Якісні, відносні, присвійні прикметники'],
  ['aj_degree', '1.4 Ступені порівняння прикметників'],
  ['aj_decl', '1.4 Відмінювання прикметників'],
  ['aj_form', '1.4 Творення прикметників'],
  ['aj_suff', '1.4 Прикметникові суфікси'],
  ['nu_pos', '1.4 Числівник як частина мови'],
  ['nu_kinds', '1.4 Групи числівників'],
  ['nu_decl', '1.4 Відмінювання цілих чисел'],
  ['nu_decl2', '1.4 Відмінювання дробових, збірних, порядкових'],
  ['nu_agree', '1.4 Узгодження числівників з іменниками'],
  ['nu_spell', '1.4 Написання числівників'],
  ['nu_time', '1.4 Дати й час'],
  ['pn_pos', '1.4 Займенник як частина мови'],
  ['pn_kinds', '1.4 Розряди займенників'],
  ['pn_decl', '1.4 Відмінювання займенників'],
  ['pn_spell', '1.4 Заперечні й неозначені займенники'],
  ['pn_use', '1.4 Помилки вживання займенників'],
  ['sx_phr', '1.6 Словосполучення'],
  ['sx_one', '1.6 Односкладні речення'],
  ['sx_inc', '1.6 Неповні речення. Тире в неповному реченні'],
  ['sx_homo', '1.6 Однорідні члени речення'],
  ['sx_gen', '1.6 Узагальнювальні слова при однорідних членах'],
  ['sx_voc', '1.6 Звертання'],
  ['sx_ins', '1.6 Вставні слова']
];
// ZNO-TOPICS-START (оновлює tools/import_zno.py)
const ZNO_TOPICS = [
  ['z8f399c', '1.1 Склад. Наголос'],
  ['z5fd31e', '1.1 Співвідношення звуків і букв'],
  ['z93f6b1', '1.2 Правопис літер, що позначають ненаголошені голосні е, и, о'],
  ['z6059a6', '1.2 Правопис префіксів'],
  ['zb2c5fc', '1.2 Спрощення в групах приголосних'],
  ['z859941', '1.2 Зміни приголосних при творенні слів'],
  ['z867fa3', '1.2 Апостроф'],
  ['z444a6d', '1.2 Мʼякий знак'],
  ['z94e901', '1.2 Сполучення йо, ьо'],
  ['z28d931', '1.2 Подвоєння літер'],
  ['z6fab61', '1.2 Правопис слів іншомовного походження'],
  ['zf195d1', '1.2 Велика буква та лапки у власних назвах'],
  ['z4cf5b0', '1.2 Складні слова'],
  ['z001dd9', '1.2 Правопис не з різними частинами мови'],
  ['z716223', '1.2 Основні випадки чергування у–в, і–й'],
  ['zea2407', '1.3 Лексичне значення слова'],
  ['z891618', '1.3 Синоніми'],
  ['zbb8b5b', '1.3 Антоніми'],
  ['za0c673', '1.3 Лексична помилка'],
  ['z17087e', '1.3 Фразеологія'],
  ['z08b976', '1.4 Будова слова. Словотвір'],
  ['zef33c9', '1.5 Класифікація частин мови'],
  ['z6c5a6d', '1.5 Іменник: рід і число іменників'],
  ['zbbb104', '1.5 Іменник: відмінювання іменників'],
  ['zf607c5', '1.5 Іменник: написання імен по батькові'],
  ['z880329', '1.5 Прикметник'],
  ['z945e31', '1.5 Числівник'],
  ['z719e40', '1.5 Займенник'],
  ['ze14a76', '1.5 Дієслово'],
  ['zdda23e', '1.5 Дієприкметник'],
  ['zb509b5', '1.5 Дієприслівник'],
  ['z369782', '1.5 Прислівник'],
  ['z5fd6f1', '1.5 Прийменник'],
  ['z2cd3c2', '1.5 Сполучник'],
  ['za5487c', '1.5 Частка'],
  ['z094395', '1.6 Словосполучення'],
  ['ze89a5c', '1.6 Класифікація речень'],
  ['z348fa7', '1.6 Головні члени речення'],
  ['ze0e2d5', '1.6 Другорядні члени речення'],
  ['z31568c', '1.6 Односкладні речення'],
  ['zedca4f', '1.6 Ускладнене речення: однорідні члени речення'],
  ['z359546', '1.6 Ускладнене речення: звертання, вставні слова, словосполучення, речення'],
  ['z3d89e0', '1.6 Відокремлені члени речення: відокремлене означення'],
  ['zeff0df', '1.6 Відокремлені члени речення: відокремлена обставина'],
  ['z72d05b', '1.6 Відокремлені члени речення: відокремлений додаток'],
  ['z2d83b6', '1.6 Складне речення: складносурядне речення'],
  ['zeb0b79', '1.6 Складне речення: складнопідрядне речення'],
  ['z81259b', '1.6 Складне речення: складне безсполучникове речення'],
  ['ze59284', '1.6 Складне речення: складне речення з різними видами зв’язку'],
  ['zd7efda', '1.6 Чуже мовлення'],
  ['z73320f', '1.6 Засоби міжфразової єдності']
];
const ZNO_UNIQUE = 1378;
// ZNO-TOPICS-END
const ZNO_HEADER = ['Ключ', 'Учень', 'Оновлено', 'Прогрес', 'ЗНО разом, %', 'Виконано завдань']
  .concat(ZNO_TOPICS.map(t => t[1]))
  .concat(['Дані (не змінювати)']);
const ZNO_DATA_COL = ZNO_HEADER.length;

// NMT-TESTS-START (оновлює tools/import_nmt.py)
const NMT_TESTS = [
  ["a_promovazno_2", "Авторський: Promova.zno №2"],
  ["a_promovazno_1", "Авторський: Promova.zno №1"],
  ["a_studentua_1", "Авторський: Student.ua"],
  ["a_anny_kachmar_1", "Авторський: школи «ЗНО на 200»"],
  ["v29", "Варіант 29"],
  ["v28", "Варіант 28"],
  ["v27", "Варіант 27"],
  ["v26", "Варіант 26"],
  ["v25", "Варіант 25"],
  ["v24", "Варіант 24"],
  ["v23", "Варіант 23"],
  ["v22", "Варіант 22"],
  ["v21", "Варіант 21"],
  ["v20", "Варіант 20"],
  ["v19", "Варіант 19"],
  ["v18", "Варіант 18"],
  ["v17", "Варіант 17"],
  ["v16", "Варіант 16"],
  ["v15", "Варіант 15"],
  ["v14", "Варіант 14"],
  ["v13", "Варіант 13"],
  ["v12", "Варіант 12"],
  ["v11", "Варіант 11"],
  ["v10", "Варіант 10"],
  ["v9", "Варіант 9"],
  ["v8", "Варіант 8"],
  ["v7", "Варіант 7"],
  ["v6", "Варіант 6"],
  ["v5", "Варіант 5"],
  ["v4", "Варіант 4"],
  ["v3", "Варіант 3"],
  ["v2", "Варіант 2"],
  ["v1", "Варіант 1"],
  ["o26_2", "Тест 2026 року № 2"],
  ["o26_1", "Тест 2026 року № 1"],
  ["o26_d", "Демонстраційний 2026 року"],
  ["o25_2", "Тест 2025 року № 2"],
  ["o25_1", "Тест 2025 року № 1"],
  ["o24_2", "Тест 2024 року № 2"],
  ["o24_1", "Тест 2024 року № 1"],
  ["o24_d", "Демонстраційний 2024 року"],
  ["o23_2", "Тест 2023 року № 2"],
  ["o23_1", "Тест 2023 року № 1"],
  ["d1", "Тренувальний тест № 1"],
  ["d2", "Тренувальний тест № 2"],
  ["d3", "Тренувальний тест № 3"],
  ["d4", "Тренувальний тест № 4"],
  ["d5", "Тренувальний тест № 5"],
  ["d6", "Тренувальний тест № 6"],
  ["d7", "Тренувальний тест № 7"],
  ["d8", "Тренувальний тест № 8"],
  ["d9", "Тренувальний тест № 9"],
  ["d10", "Тренувальний тест № 10"],
  ["d11", "Тренувальний тест № 11"],
  ["d12", "Тренувальний тест № 12"],
  ["d13", "Тренувальний тест № 13"],
  ["d14", "Тренувальний тест № 14"],
  ["d15", "Тренувальний тест № 15"],
  ["d16", "Тренувальний тест № 16"],
  ["d17", "Тренувальний тест № 17"],
  ["d18", "Тренувальний тест № 18"],
  ["d19", "Тренувальний тест № 19"],
  ["d20", "Тренувальний тест № 20"]
];
// NMT-TESTS-END
const NMT_HEADER = ['Ключ', 'Учень', 'Оновлено', 'Шкала', 'Найкращий бал (100–200)', 'Пройдено тестів']
  .concat(NMT_TESTS.map(t => t[1]))
  .concat(['Дані (не змінювати)']);
const NMT_DATA_COL = NMT_HEADER.length;

// Стовпці: Ключ | Учень | Оновлено | Прогрес (шкала) | Разом % | Виконано | теми тренажера (% правильних) | Робота над помилками | Дані
const HEADER = ['Ключ', 'Учень', 'Оновлено', 'Прогрес', 'Разом, %', 'Виконано завдань']
  .concat(TOPICS.map(t => t[1]))
  .concat(['Робота над помилками', 'Дані (не змінювати)']);
const DATA_COL = HEADER.length;
const DATA_TITLE = HEADER[HEADER.length - 1];
const BAR_COL = 4; // стовпець зі шкалою на аркушах «Результати», «ЗНО», «НМТ»

/* ───────── Шкали й кольори ───────── */

/** Колір за відсотком правильних: червоний → помаранчевий → жовтий → зелений. */
function levelColor_(pct) {
  if (pct >= 85) return '#1e8e3e';
  if (pct >= 70) return '#7cb342';
  if (pct >= 50) return '#f9ab00';
  if (pct >= 30) return '#f57c00';
  return '#d93025';
}

const BAR_LEN = 20; // кількість поділок шкали

/**
 * Горизонтальна шкала з символів «█», без формул (працює за будь-яких мовних налаштувань таблиці).
 * parts — [[кількість, колір], …]; решту до BAR_LEN заповнюємо світло-сірим «░».
 */
function richBar_(parts, label) {
  let text = '', styles = [];
  parts.forEach(([n, color]) => {
    if (n <= 0) return;
    styles.push([text.length, text.length + n, color]);
    text += '█'.repeat(n);
  });
  const rest = BAR_LEN - text.length;
  if (rest > 0) { styles.push([text.length, BAR_LEN, '#dadce0']); text += '░'.repeat(rest); }
  if (label) { styles.push([text.length, text.length + label.length + 1, '#5f6368']); text += ' ' + label; }
  const b = SpreadsheetApp.newRichTextValue().setText(text);
  styles.forEach(([from, to, color]) => b.setTextStyle(from, to, SpreadsheetApp.newTextStyle().setForegroundColor(color).build()));
  return b.build();
}

/**
 * Шкала прогресу: довжина — скільки виконано з усіх завдань,
 * колір першої частини — частка правильних серед виконаних, блідо-червона частина — помилки.
 */
function progressBar_(ok, done, total) {
  if (!total || !done) return null;
  let okN = Math.round(ok / total * BAR_LEN), doneN = Math.max(1, Math.round(done / total * BAR_LEN));
  if (ok > 0 && okN === 0) okN = 1;
  okN = Math.min(okN, doneN);
  const label = Math.round(done / total * 100) + ' % · ' + Math.round(ok / done * 100) + ' % правильно';
  return richBar_([[okN, levelColor_(ok / done * 100)], [doneN - okN, '#f28b82']], label);
}

/** Шкала балу НМТ: 100 — порожньо, 200 — повна; колір за балом. */
function scoreBar_(score) {
  if (!score) return null;
  const color = score >= 180 ? '#1e8e3e' : score >= 160 ? '#7cb342' : score >= 140 ? '#f9ab00' : score >= 120 ? '#f57c00' : '#d93025';
  return richBar_([[Math.max(1, Math.round((score - 100) / 100 * BAR_LEN)), color]], String(score));
}

/** Кольорова заливка відсотків: 0 — червоний, 50 — жовтий, 100 — зелений. */
function gradientRule_(range, min, mid, max) {
  return SpreadsheetApp.newConditionalFormatRule()
    .setGradientMinpointWithValue('#f4c7c3', SpreadsheetApp.InterpolationType.NUMBER, String(min))
    .setGradientMidpointWithValue('#fce8b2', SpreadsheetApp.InterpolationType.NUMBER, String(mid))
    .setGradientMaxpointWithValue('#b7e1cd', SpreadsheetApp.InterpolationType.NUMBER, String(max))
    .setRanges([range]).build();
}

/** Оформлення аркуша: закріплення, приховані службові стовпці, ширина шкали, заливка відсотків. */
function styleSheet_(sh, header, gradients) {
  const dataCol = header.length;
  sh.setFrozenRows(1);
  sh.setFrozenColumns(2);
  sh.getRange(1, 1, 1, dataCol).setValues([header]).setFontWeight('bold').setWrap(true).setVerticalAlignment('middle');
  sh.hideColumns(1);
  sh.hideColumns(dataCol);
  sh.setColumnWidth(BAR_COL, 290);
  sh.getRange(1, BAR_COL, sh.getMaxRows(), 1).setFontFamily('Arial').setFontSize(10);
  if (sh.getMaxRows() < 1000) sh.insertRowsAfter(sh.getMaxRows(), 1000 - sh.getMaxRows());
  const rows = sh.getMaxRows() - 1;
  sh.setConditionalFormatRules(gradients.map(g => gradientRule_(sh.getRange(2, g[0], rows, g[1] - g[0] + 1), g[2], g[3], g[4])));
}

/**
 * Повертає аркуш із потрібним заголовком. Якщо заголовок змінився (нові теми чи стовпці),
 * перебудовує всі рядки з прихованого стовпця «Дані», тож прогрес учнів не зсувається.
 */
function ensureSheet_(name, header, gradients, build) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  const dataCol = header.length;
  if (sh.getLastRow() === 0) {
    if (sh.getMaxColumns() < dataCol) sh.insertColumnsAfter(sh.getMaxColumns(), dataCol - sh.getMaxColumns());
    styleSheet_(sh, header, gradients);
    return sh;
  }
  const lastCol = sh.getLastColumn();
  const cur = sh.getRange(1, 1, 1, lastCol).getValues()[0];
  if (cur.length === dataCol && cur.join('|') === header.join('|')) return sh;
  const oldData = cur.indexOf(DATA_TITLE), oldUpd = cur.indexOf('Оновлено');
  const n = sh.getLastRow() - 1;
  const old = n > 0 ? sh.getRange(2, 1, n, lastCol).getValues() : [];
  sh.clear();
  sh.setConditionalFormatRules([]);
  sh.showColumns(1, sh.getMaxColumns());
  if (sh.getMaxColumns() < dataCol) sh.insertColumnsAfter(sh.getMaxColumns(), dataCol - sh.getMaxColumns());
  styleSheet_(sh, header, gradients);
  old.forEach((r, i) => {
    let stored = {};
    try { stored = JSON.parse((oldData >= 0 && r[oldData]) || '{}'); } catch (err) { stored = {}; }
    const built = build(String(r[0]), String(r[1]), oldUpd >= 0 && r[oldUpd] ? r[oldUpd] : new Date(), stored);
    writeRow_(sh, i + 2, built);
  });
  return sh;
}

/** Записує рядок і шкалу. built = { values: [...], bar: RichTextValue або null }. */
function writeRow_(sh, rowNum, built) {
  if (rowNum < 0) rowNum = sh.getLastRow() + 1;
  if (rowNum > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 100);
  const vals = built.values.slice();
  vals[BAR_COL - 1] = '';
  sh.getRange(rowNum, 1, 1, vals.length).setValues([vals]);
  const cell = sh.getRange(rowNum, BAR_COL);
  if (built.bar) cell.setRichTextValue(built.bar); else cell.clearContent();
}

/* ───────── Рядки аркушів ───────── */

function buildResults_(key, display, updated, stored) {
  let answered = 0, correct = 0;
  const perTopic = TOPICS.map(([id]) => {
    const r = cleanR_(stored[id]) || '.'.repeat(TASKS_PER_TOPIC);
    const done = r.replace(/\./g, '').length;
    const ok = r.replace(/[^1]/g, '').length;
    answered += done; correct += ok;
    return done ? ok : '';
  });
  const all = TOPICS.length * TASKS_PER_TOPIC;
  const total = Math.round(correct / all * 1000) / 10;
  return {
    values: [key, display, updated, '', total, answered].concat(perTopic).concat([fixText_(stored._fixSum), JSON.stringify(stored)]),
    bar: progressBar_(correct, answered, all)
  };
}

/** Підсумок роботи над помилками: «виправлено 12 з 30 (тренажер 10/20, ЗНО 2/6, НМТ 0/4)». */
function fixText_(sum) {
  if (!sum || !(sum.open + sum.done)) return '';
  const part = (name, x) => x && (x.open + x.done) ? name + ' ' + x.done + '/' + (x.open + x.done) : '';
  const parts = [part('тренажер', sum.t), part('ЗНО', sum.z), part('НМТ', sum.n)].filter(Boolean);
  return 'виправлено ' + sum.done + ' з ' + (sum.open + sum.done) + (parts.length ? ' (' + parts.join(', ') + ')' : '');
}

/** Поєднує позначки виправлених помилок: виправлене лишається виправленим, кількість спроб — більша. */
function mergeFix_(a, b) {
  const out = Object.assign({}, a || {});
  Object.keys(b || {}).slice(0, 5000).forEach(k => {
    const x = out[k] || {}, y = b[k] || {};
    const d = Number(x.d) || Number(y.d) || 0, t = Math.max(Number(x.t) || 0, Number(y.t) || 0);
    out[String(k).slice(0, 80)] = d ? { d } : { t };
  });
  return out;
}

function buildZno_(key, display, updated, stored) {
  const done = {};
  const perTopic = ZNO_TOPICS.map(([id]) => {
    const t = stored[id];
    if (!t || !t.s) return '';
    let ok = 0;
    t.s.split(';').forEach(pair => {
      const m = pair.match(/^(\d+):([01])$/);
      if (!m) return;
      if (m[2] === '1') ok++;
      if (m[2] === '1' || !(m[1] in done)) done[m[1]] = m[2];
    });
    return t.n ? Math.round(ok / t.n * 1000) / 10 : '';
  });
  const ids = Object.keys(done);
  const ok = ids.filter(id => done[id] === '1').length;
  const total = ZNO_UNIQUE ? Math.round(ok / ZNO_UNIQUE * 1000) / 10 : '';
  return {
    values: [key, display, updated, '', ids.length ? total : '', ids.length || ''].concat(perTopic).concat([JSON.stringify(stored)]),
    bar: progressBar_(ok, ids.length, ZNO_UNIQUE)
  };
}

function buildNmt_(key, display, updated, stored) {
  let done = 0, bestAll = '';
  const perTest = NMT_TESTS.map(([id]) => {
    const t = stored[id];
    if (!t) return '';
    done++;
    if (t.bs && (bestAll === '' || t.bs > bestAll)) bestAll = t.bs;
    return 'найкраще ' + (t.bs || 'поріг не подолано') + ' (' + t.bp + '/45); останнє ' + (t.s || 'поріг не подолано') + ' (' + t.p + '/45); спроб ' + t.n + (t.blur ? '; виходів зі сторінки ' + t.blur : '');
  });
  return {
    values: [key, display, updated, '', bestAll, done || ''].concat(perTest).concat([JSON.stringify(stored)]),
    bar: scoreBar_(bestAll)
  };
}

function sheet_() {
  return ensureSheet_(SHEET_NAME, HEADER, [[7, 6 + TOPICS.length, 0, 50, 100]], buildResults_);
}

function znoSheet_() {
  return ensureSheet_(ZNO_SHEET, ZNO_HEADER, [[7, 6 + ZNO_TOPICS.length, 0, 50, 100]], buildZno_);
}

function nmtSheet_() {
  return ensureSheet_(NMT_SHEET, NMT_HEADER, [[5, 5, 100, 150, 200]], buildNmt_);
}

/** Запустіть вручну в редакторі Apps Script, щоб одразу перебудувати всі аркуші (не обов’язково). */
function rebuildAll() {
  sheet_();
  znoSheet_();
  nmtSheet_();
}

function readNmt_(key) {
  const sh = nmtSheet_();
  const row = findRow_(sh, key);
  if (row < 0) return {};
  try { return JSON.parse(sh.getRange(row, NMT_DATA_COL).getValue() || '{}'); } catch (err) { return {}; }
}

/** Результат тесту: p — тестовий бал (0–45), s — бал 100–200 (0 — поріг не подолано), bp/bs — найкращі, n — спроб. */
function cleanNmt_(v) {
  if (!v || typeof v !== 'object') return null;
  const num = (x, max) => { x = Math.round(Number(x)); return isFinite(x) && x >= 0 && x <= max ? x : null; };
  const o = { p: num(v.p, 60), s: num(v.s, 200), bp: num(v.bp, 60), bs: num(v.bs, 200), n: num(v.n, 1000), at: Number(v.at) || 0, blur: num(v.blur, 100000) || 0 };
  return o.p === null || o.s === null || o.bp === null || o.bs === null || !o.n ? null : o;
}

function saveNmt_(d, p, display) {
  if (!d.nmt || typeof d.nmt !== 'object') return;
  const sh = nmtSheet_();
  const row = findRow_(sh, p.key);
  const stored = readNmt_(p.key);
  Object.keys(d.nmt).forEach(id => {
    if (!NMT_TESTS.some(t => t[0] === id)) return;
    const v = cleanNmt_(d.nmt[id]);
    if (!v) return;
    const old = stored[id];
    if (old && old.n > v.n) return;
    stored[id] = v;
  });
  writeRow_(sh, row, buildNmt_(p.key, display, new Date(), stored));
}

function readZno_(key) {
  const sh = znoSheet_();
  const row = findRow_(sh, key);
  if (row < 0) return {};
  try { return JSON.parse(sh.getRange(row, ZNO_DATA_COL).getValue() || '{}'); } catch (err) { return {}; }
}

/** Прогрес теми ЗНО — рядок «id:1;id:0;…» (1 — правильно, 0 — помилка). */
function cleanZno_(s) {
  s = String(s || '');
  return /^(\d+:[01];?)*$/.test(s) ? s.replace(/;$/, '') : null;
}

function saveZno_(d, p, display) {
  if (!d.zno || typeof d.zno !== 'object') return;
  const sh = znoSheet_();
  const row = findRow_(sh, p.key);
  const stored = readZno_(p.key);
  Object.keys(d.zno).forEach(id => {
    if (!ZNO_TOPICS.some(t => t[0] === id)) return;
    const s = cleanZno_(d.zno[id] && d.zno[id].s);
    if (s === null) return;
    stored[id] = { s: s, n: Number(d.zno[id].n) || 0 };
  });
  writeRow_(sh, row, buildZno_(p.key, display, new Date(), stored));
}

function znoOut_(key) {
  const stored = readZno_(key), out = {};
  Object.keys(stored).forEach(id => { if (stored[id] && stored[id].s != null) out[id] = stored[id].s; });
  return out;
}

function logSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(LOG_SHEET);
  if (!sh) sh = ss.insertSheet(LOG_SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(LOG_HEADER);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, LOG_HEADER.length).setFontWeight('bold');
  } else if (sh.getLastColumn() < LOG_HEADER.length) {
    // Старий журнал без стовпців зосередженості: дописуємо заголовки.
    sh.getRange(1, 1, 1, LOG_HEADER.length).setValues([LOG_HEADER]).setFontWeight('bold');
  }
  return sh;
}

/** Невід’ємне ціле число або порожньо (для старих версій сайту, що не надсилають час). */
function num_(v) {
  if (v === undefined || v === null || v === '' || isNaN(Number(v))) return '';
  return Math.max(0, Math.round(Number(v)));
}

/** Текст від учня: обрізаємо й не даємо таблиці сприйняти його як формулу. */
function txt_(v, max) {
  return String(v == null ? '' : v).replace(/^[=+\-@]+/, '').slice(0, max || 500);
}

function appendEvents_(name, events) {
  if (!Array.isArray(events) || !events.length) return 0;
  const titles = {};
  TOPICS.forEach(([id, title]) => { titles[id] = title; });
  ZNO_TOPICS.forEach(([id, title]) => { titles[id] = 'ЗНО ' + title; });
  NMT_TESTS.forEach(([id, title]) => { titles['nmt:' + id] = 'НМТ ' + title; });
  const rows = events.slice(0, 300).filter(ev => ev && titles[ev.topic]).map(ev => [
    ev.at ? new Date(Number(ev.at)) : new Date(),
    name,
    titles[ev.topic],
    Number(ev.att) || 1,
    Number(ev.n) || '',
    TYPE_NAMES[ev.type] || txt_(ev.type, 30),
    ev.type === 'nmt' ? (ev.ok ? 'поріг подолано' : 'поріг не подолано') : ev.ok ? '✓ правильно' : '✗ помилка',
    txt_(ev.q),
    txt_(ev.ans),
    txt_(ev.right),
    num_(ev.sec),
    num_(ev.ex),
    num_(ev.away)
  ]);
  if (!rows.length) return 0;
  const sh = logSheet_();
  sh.getRange(sh.getLastRow() + 1, 1, rows.length, LOG_HEADER.length).setValues(rows);
  return rows.length;
}

function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function cleanR_(r) {
  r = String(r || '');
  if (!/^[.01]+$/.test(r)) return null;
  return (r + '.'.repeat(TASKS_PER_TOPIC)).slice(0, TASKS_PER_TOPIC);
}

function findRow_(sh, key) {
  const last = sh.getLastRow();
  if (last < 2) return -1;
  const keys = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < keys.length; i++) if (keys[i][0] === key) return i + 2;
  return -1;
}

/* ───────── Профілі ───────── */

function profileSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(PROFILE_SHEET);
  if (!sh) sh = ss.insertSheet(PROFILE_SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(PROFILE_HEADER);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, PROFILE_HEADER.length).setFontWeight('bold');
    sh.hideColumns(1);
    sh.hideColumns(5);
  }
  return sh;
}

/** Такий самий ключ, як на сайті: малі літери, пробіли й апострофи → «_». */
function slug_(s) {
  return String(s).trim().toLowerCase().replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N} ’'-]/gu, '').replace(/[ ’'-]+/g, '_').slice(0, 80);
}

function hash_(s) {
  return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8));
}

function secret_() {
  const p = PropertiesService.getScriptProperties();
  let s = p.getProperty('SECRET');
  if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('SECRET', s); }
  return s;
}

/** Токен сесії: підпис ключа секретом скрипта. Його не можна підробити без секрету. */
function token_(key) {
  return hash_(secret_() + '|' + key).replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
}

function cleanPart_(v) {
  return txt_(v, 40).trim().replace(/\s+/g, ' ');
}

function readStored_(sh, rowNum) {
  if (rowNum < 0) return {};
  try { return JSON.parse(sh.getRange(rowNum, DATA_COL).getValue() || '{}'); } catch (err) { return {}; }
}

function topicsOut_(stored) {
  const topics = {}, att = stored._att || {};
  TOPICS.forEach(([id]) => { if (stored[id]) topics[id] = { r: stored[id], att: Number(att[id]) || 1 }; });
  return topics;
}

function failCount_(key) {
  return Number(CacheService.getScriptCache().get('fail_' + key) || 0);
}

function addFail_(key) {
  const c = CacheService.getScriptCache();
  c.put('fail_' + key, String(failCount_(key) + 1), 15 * 60);
}

function register_(d) {
  const first = cleanPart_(d.first), last = cleanPart_(d.last), cls = cleanPart_(d.cls).toUpperCase().slice(0, 12);
  const pin = String(d.pin || '');
  if (!first || !last || !cls) return { ok: false, error: 'bad_name' };
  if (!/^\d{4,6}$/.test(pin)) return { ok: false, error: 'bad_pin_format' };
  const name = first + ' ' + last;
  const key = slug_(name + ' ' + cls);
  const ps = profileSheet_();
  if (findRow_(ps, key) > 0) return { ok: false, error: 'exists' };
  const salt = Utilities.getUuid();
  ps.appendRow([key, name, cls, hash_(salt + '|' + pin), salt, new Date(), new Date()]);
  if (d.consent) simpleSheet_(CONSENT_SHEET, CONSENT_HEADER).appendRow([new Date(), key, name, cls, txt_(d.consent, 10), 'Учень позначив: є 18 років або батьки дозволили']);

  // Переносимо прогрес, збережений раніше лише за ім’ям (до появи профілів).
  const rs = sheet_();
  let rowNum = findRow_(rs, key);
  if (rowNum < 0) {
    const legacy = findRow_(rs, slug_(name));
    if (legacy > 0 && findRow_(ps, slug_(name)) < 0) {
      rs.getRange(legacy, 1, 1, 2).setValues([[key, name + ' (' + cls + ')']]);
      rowNum = legacy;
    }
  }
  return { ok: true, key, token: token_(key), name, cls, topics: topicsOut_(readStored_(rs, rowNum)), zno: znoOut_(key), nmt: readNmt_(key), v: SERVICE_VERSION };
}

function login_(d) {
  const first = cleanPart_(d.first), last = cleanPart_(d.last), cls = cleanPart_(d.cls).toUpperCase().slice(0, 12);
  const pin = String(d.pin || '');
  const name = first + ' ' + last;
  const key = slug_(name + ' ' + cls);
  const ps = profileSheet_();
  const row = findRow_(ps, key);
  if (row < 0) return { ok: false, error: 'not_found' };
  if (failCount_(key) >= MAX_FAILS) return { ok: false, error: 'locked' };
  if (!/^\d{4,6}$/.test(pin)) return { ok: false, error: 'bad_pin_format' };
  const vals = ps.getRange(row, 1, 1, PROFILE_HEADER.length).getValues()[0];
  let pinHash = String(vals[3] || ''), salt = String(vals[4] || '');
  if (!pinHash) {
    // Учитель скинув PIN: цей вхід задає новий.
    salt = Utilities.getUuid();
    ps.getRange(row, 4, 1, 2).setValues([[hash_(salt + '|' + pin), salt]]);
  } else if (hash_(salt + '|' + pin) !== pinHash) {
    addFail_(key);
    return { ok: false, error: 'bad_pin' };
  }
  CacheService.getScriptCache().remove('fail_' + key);
  ps.getRange(row, 7).setValue(new Date());
  const rs = sheet_();
  const stored = readStored_(rs, findRow_(rs, key));
  return { ok: true, key, token: token_(key), name: String(vals[1]), cls: String(vals[2]), topics: topicsOut_(stored), zno: znoOut_(key), nmt: readNmt_(key), fix: stored._fix || {}, plus: readPlus_(key), act: actDays_(String(vals[1]) + ' (' + String(vals[2]) + ')'), v: SERVICE_VERSION };
}

/** Перевіряє токен і повертає профіль учня або null. */
function auth_(d) {
  const key = String(d.key || '').slice(0, 100);
  if (!key || String(d.token || '') !== token_(key)) return null;
  const ps = profileSheet_();
  const row = findRow_(ps, key);
  if (row < 0) return null;
  const vals = ps.getRange(row, 1, 1, 3).getValues()[0];
  return { key, name: String(vals[1]), cls: String(vals[2]) };
}

/** Відкидає записи журналу, які вже надходили (на випадок повторного надсилання). */
function freshEvents_(events) {
  if (!Array.isArray(events)) return [];
  const c = CacheService.getScriptCache(), out = [];
  events.slice(0, 300).forEach(ev => {
    const id = ev && ev.id ? 'ev_' + String(ev.id).slice(0, 200) : null;
    if (id && c.get(id)) return;
    if (id) c.put(id, '1', 6 * 60 * 60);
    out.push(ev);
  });
  return out;
}

function save_(d, p) {
  const display = p.name + ' (' + p.cls + ')';
  const logged = appendEvents_(display, freshEvents_(d.events));
  const sh = sheet_();
  const rowNum = findRow_(sh, p.key);
  const stored = readStored_(sh, rowNum);
  const incoming = d.topics || {};
  const att = stored._att || {};
  TOPICS.forEach(([id]) => {
    const a = cleanR_(stored[id]) || '.'.repeat(TASKS_PER_TOPIC);
    const b = incoming[id] ? cleanR_(incoming[id].r) : null;
    // Сайт перед надсиланням уже об’єднав прогрес із таблицею, тож новий стан теми
    // (зокрема після «Почати тему заново») приймаємо як є; теми, яких немає в запиті, лишаються.
    stored[id] = b || a;
    if (incoming[id]) att[id] = Math.max(Number(att[id]) || 1, Number(incoming[id].att) || 1);
  });
  stored._att = att;
  if (d.fix && typeof d.fix === 'object') {
    stored._fix = mergeFix_(stored._fix, d.fix.map);
    if (d.fix.sum) stored._fixSum = d.fix.sum;
  }
  writeRow_(sh, rowNum, buildResults_(p.key, display, new Date(), stored));
  saveZno_(d, p, display);
  saveNmt_(d, p, display);
  if (d.plus && typeof d.plus === 'object') savePlus_(p.key, d.plus);
  const bugs = saveBugs_(d.bugs, p, display);
  return { ok: true, logged, bugs, v: SERVICE_VERSION };
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'server', detail: 'bad json' }); }
  // Читання статистики й вхід адміністратора нічого не записують у спільні аркуші,
  // тож не стоять у черзі за збереженнями учнів.
  if (d.action === 'parent' || d.action === 'parent_answers') {
    try { return out_(d.action === 'parent' ? parentReport_(d) : parentAnswers_(d)); } catch (err) { return out_({ ok: false, error: 'server', detail: String(err) }); }
  }
  // Урок у класі: учні питають часто, тож відповідаємо з кешу, без аркушів і без черги.
  if (d.action === 'class_state') {
    try { return out_(classState_(d)); } catch (err) { return out_({ ok: false, error: 'server', detail: String(err) }); }
  }
  if (d.action === 'admin_data' || d.action === 'admin_answers' || d.action === 'admin_task' || d.action === 'admin_login' || d.action === 'admin_live' || d.action === 'admin_class_set' || d.action === 'admin_class_get') {
    try { return out_(admin_(d)); } catch (err) { return out_({ ok: false, error: 'server', detail: String(err) }); }
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    if (String(d.action || '').indexOf('admin_') === 0) { const res = admin_(d); if (res.ok) extrasDrop_(); return out_(res); }
    if (d.action === 'register' || d.action === 'login') {
      const res = d.action === 'register' ? register_(d) : login_(d);
      if (res.ok) Object.assign(res, studentExtras_(res.key, res.cls));
      return out_(res);
    }
    if (d.action === 'load' || d.action === 'save' || d.action === 'reply' || d.action === 'test_start' || d.action === 'test_submit' || d.action === 'test_time') {
      const p = auth_(d);
      if (!p) return out_({ ok: false, error: 'auth' });
      if (d.action === 'test_start') return out_(Object.assign(testStart_(d, p), studentExtras_(p.key, p.cls)));
      if (d.action === 'test_submit') return out_(Object.assign(testSubmit_(d, p), studentExtras_(p.key, p.cls)));
      if (d.action === 'test_time') return out_(testTime_(d, p));
      if (d.action === 'reply') return out_(Object.assign(studentReply_(d, p), studentExtras_(p.key, p.cls)));
      if (Array.isArray(d.read) && d.read.length) markRead_(p.key, d.read);
      if (d.action === 'load') {
        const sh = sheet_();
        const stored = readStored_(sh, findRow_(sh, p.key));
        return out_(Object.assign({ ok: true, topics: topicsOut_(stored), zno: znoOut_(p.key), nmt: readNmt_(p.key), fix: stored._fix || {}, plus: readPlus_(p.key), act: actDays_(p.name + ' (' + p.cls + ')'), v: SERVICE_VERSION }, studentExtras_(p.key, p.cls)));
      }
      return out_(Object.assign(save_(d, p), studentExtras_(p.key, p.cls, d.exv)));
    }
    return out_({ ok: false, error: 'auth' });
  } catch (err) {
    return out_({ ok: false, error: 'server', detail: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** Перевірка, що скрипт працює. Прогрес без входу в профіль не видаємо. */
function doGet() {
  return out_({ ok: true, service: 'mg-ukr-trainer', v: SERVICE_VERSION });
}


/* ═════════════════════════ Адміністратор, повідомлення, призначення ═════════════════════════ */

const MSG_SHEET = 'Повідомлення';
const MSG_HEADER = ['ID', 'Час', 'Кому', 'Отримувачі (код)', 'Заголовок', 'Текст', 'Важливе', 'Прочитали (ключі)'];
const REPLY_SHEET = 'Відповіді учнів';
const REPLY_HEADER = ['ID', 'Час', 'Ключ', 'Учень', 'До повідомлення', 'Текст', 'Прочитано вчителем'];
const ASSIGN_SHEET = 'Призначення';
const ASSIGN_HEADER = ['ID', 'Час', 'Назва', 'Кому', 'Отримувачі (код)', 'Теми (коди)', 'Термін', 'Примітка'];
const ADMIN_TTL = 12 * 60 * 60 * 1000; // сесія адміністратора — 12 годин

/** Меню в таблиці: пароль адміністратора й перебудова аркушів. */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Тренажер')
    .addItem('Задати пароль адміністратора', 'adminSetPassword')
    .addItem('Перебудувати аркуші результатів', 'rebuildAll')
    .addItem('Перерахувати статистику адмін-панелі', 'adminRebuildStats')
    .addToUi();
}

function adminSetPassword() {
  const ui = SpreadsheetApp.getUi();
  const a = ui.prompt('Пароль адміністратора', 'Впишіть новий пароль (щонайменше 8 символів). З ним ви входитимете в адмін-панель admin.html.', ui.ButtonSet.OK_CANCEL);
  if (a.getSelectedButton() !== ui.Button.OK) return;
  const pw = a.getResponseText();
  if (pw.length < 8) { ui.alert('Пароль закороткий: потрібно щонайменше 8 символів.'); return; }
  const b = ui.prompt('Пароль адміністратора', 'Повторіть пароль.', ui.ButtonSet.OK_CANCEL);
  if (b.getSelectedButton() !== ui.Button.OK) return;
  if (b.getResponseText() !== pw) { ui.alert('Паролі не збігаються. Спробуйте ще раз.'); return; }
  const salt = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperties({ ADMIN_SALT: salt, ADMIN_HASH: hash_(salt + '|' + pw) });
  CacheService.getScriptCache().remove('fail_admin');
  ui.alert('Пароль збережено. Відкрийте admin.html на сайті тренажера й увійдіть.');
}

function adminToken_(exp) {
  const h = PropertiesService.getScriptProperties().getProperty('ADMIN_HASH') || '';
  return hash_(secret_() + '|admin|' + exp + '|' + h).replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
}
function adminOk_(d) {
  const exp = Number(d.aexp) || 0;
  return exp > Date.now() && exp < Date.now() + ADMIN_TTL + 60000 && String(d.atoken || '') === adminToken_(exp);
}

// Аркуші, які раніше мали іншу назву: перейменовуємо, щоб не загубити дані.
const LEGACY_SHEETS = { 'Моніторингові роботи': 'Контрольні', 'Результати моніторингових робіт': 'Результати контрольних' };
function simpleSheet_(name, header) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh && LEGACY_SHEETS[name]) { sh = ss.getSheetByName(LEGACY_SHEETS[name]); if (sh) sh.setName(name); }
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(header);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, header.length).setFontWeight('bold');
  } else if (sh.getLastColumn() < header.length) {
    // Нові стовпці (напр. «Додатковий час»): дописуємо заголовки, дані не чіпаємо.
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
  }
  return sh;
}
function rows_(sh, width) {
  const last = sh.getLastRow();
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, width).getValues();
}
const newId_ = p => p + Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
const iso_ = v => v instanceof Date ? v.getTime() : (Number(v) || 0);

/** Чи адресовано повідомлення (призначення) цьому учневі. code: all | class:7-А | keys:k1,k2 */
/* ───── Урок у класі: пауза й показ слайда ─────
   Керування (режим, кому, повідомлення, слайд) — у кеші та властивостях скрипта; позначки слайда — лише в кеші.
   Якщо вчитель забув відновити роботу, через 4 години без змін пауза знімається сама. */
const CLASS_KEY = 'CLASS_STATE', CLASS_INK = 'CLASS_INK', CLASS_TTL = 4 * 3600 * 1000;
function classCtl_() {
  const c = CacheService.getScriptCache();
  let s = c.get(CLASS_KEY);
  if (s == null) { s = PropertiesService.getScriptProperties().getProperty(CLASS_KEY) || '{}'; c.put(CLASS_KEY, s, 21600); }
  let o; try { o = JSON.parse(s) || {}; } catch (e) { o = {}; }
  if (o.mode && o.mode !== 'off' && Date.now() - (Number(o.at) || 0) > CLASS_TTL) o = { v: o.v, mode: 'off', to: o.to, msg: o.msg };
  if (!o.mode) o.mode = 'off';
  return o;
}
function classState_(d) {
  const o = classCtl_(), on = o.mode === 'pause' || o.mode === 'show';
  const mine = on && addressed_(o.to || 'all', String(d.key || ''), String(d.cls || ''));
  const v = String(o.v || 0) + (mine ? '' : 'x');
  const nx = !mine ? 8000 : o.mode === 'show' ? 3000 : 5000; // через скільки мс питати знову
  if (String(d.v || '') === v) return { ok: true, same: true, nx };
  if (!mine) return { ok: true, v, mode: 'off', nx };
  const r = { ok: true, v, mode: o.mode, msg: o.msg || '', nx };
  if (o.mode === 'show') {
    let ink = {}; try { ink = JSON.parse(CacheService.getScriptCache().get(CLASS_INK) || '{}') || {}; } catch (e) { ink = {}; }
    r.show = o.show || null; r.mk = ink.mk || []; r.ink = ink.ink || [];
  }
  return r;
}
function adminClassSet_(d) {
  const s = d.st || {}, mode = ['off', 'pause', 'show'].indexOf(s.mode) >= 0 ? s.mode : 'off', now = Date.now();
  const ctl = { v: now, at: now, mode, to: String(s.to || 'all').slice(0, 4000), msg: String(s.msg || '').slice(0, 300) };
  if (mode === 'show' && s.show && typeof s.show === 'object') {
    const x = s.show;
    ctl.show = { src: x.src === 'z' ? 'z' : 't', id: String(x.id || '').slice(0, 40), view: x.view === 'task' ? 'task' : 'theory', n: Math.max(0, Math.floor(Number(x.n) || 0)),
      rev: !!x.rev, w: Math.max(200, Math.min(2000, Number(x.w) || 860)), fy: Math.max(0, Math.min(1, Number(x.fy) || 0)) };
  }
  const ink = mode === 'show' ? JSON.stringify({ mk: Array.isArray(s.mk) ? s.mk.slice(0, 500) : [], ink: Array.isArray(s.ink) ? s.ink.slice(0, 400) : [] }) : '{}';
  const txt = JSON.stringify(ctl);
  if (ink.length > 95000 || txt.length > 8000) return { ok: false, error: 'too_big' };
  const c = CacheService.getScriptCache(), props = PropertiesService.getScriptProperties();
  c.putAll({ [CLASS_KEY]: txt, [CLASS_INK]: ink }, 21600);
  // У властивості пишемо лише тоді, коли змінилося щось, крім слайда: їх читаємо, якщо кеш очистився.
  let old = {}; try { old = JSON.parse(props.getProperty(CLASS_KEY) || '{}') || {}; } catch (e) { old = {}; }
  if (old.mode !== ctl.mode || old.to !== ctl.to || old.msg !== ctl.msg || now - (Number(old.at) || 0) > 30 * 60000) props.setProperty(CLASS_KEY, txt);
  return { ok: true, v: now, mode };
}

function addressed_(code, key, cls) {
  code = String(code || '');
  if (code.indexOf(';') >= 0) return code.split(';').some(c => addressed_(c, key, cls)); // «клас + окремі учні»
  if (code === 'all') return true;
  if (code.indexOf('class:') === 0) return code.slice(6).split(',').some(c => c.trim().toUpperCase() === String(cls || '').toUpperCase());
  if (code.indexOf('keys:') === 0) return code.slice(5).split(',').indexOf(key) >= 0;
  return false;
}

/* ───── Кеш повідомлень і призначень ─────
   Учні отримують повідомлення з кожним збереженням прогресу. Щоб не читати три аркуші щоразу,
   тримаємо їх у кеші скрипта. Кеш скидаємо, коли вчитель щось змінює, учень відповідає чи читає
   повідомлення, а без змін — що 10 хвилин (на випадок ручного редагування аркушів). */
const EX_KEY = 'ex1';
const EX_TTL = 600;
const CHUNK = 25000; // символів в одному записі кешу (обмеження — 100 КБ)

function cacheGetBig_(k) {
  const c = CacheService.getScriptCache(), n = Number(c.get(k + '_n') || 0);
  if (!n) return null;
  const keys = []; for (let i = 0; i < n; i++) keys.push(k + '_' + i);
  const all = c.getAll(keys);
  let s = '';
  for (let i = 0; i < n; i++) { if (all[keys[i]] == null) return null; s += all[keys[i]]; }
  return s;
}
function cachePutBig_(k, s, ttl) {
  const c = CacheService.getScriptCache(), o = {};
  let n = 0;
  for (let i = 0; i < s.length; i += CHUNK) o[k + '_' + (n++)] = s.slice(i, i + CHUNK);
  try { c.putAll(o, ttl); c.put(k + '_n', String(n), ttl); } catch (e) { c.remove(k + '_n'); }
}
function extrasDrop_() { CacheService.getScriptCache().remove(EX_KEY + '_n'); }

function extrasData_() {
  const cached = cacheGetBig_(EX_KEY);
  if (cached) { try { return JSON.parse(cached); } catch (e) {} }
  const m = rows_(simpleSheet_(MSG_SHEET, MSG_HEADER), MSG_HEADER.length).filter(r => r[0])
    .map(r => [String(r[0]), iso_(r[1]), String(r[3] || ''), String(r[4] || ''), String(r[5] || ''), r[6] ? 1 : 0, String(r[7] || '').split(',').filter(Boolean)]).slice(-500);
  const rp = rows_(simpleSheet_(REPLY_SHEET, REPLY_HEADER), REPLY_HEADER.length).filter(r => r[0])
    .map(r => [String(r[0]), iso_(r[1]), String(r[2]), String(r[4] || ''), String(r[5] || '')]).slice(-5000);
  const a = rows_(simpleSheet_(ASSIGN_SHEET, ASSIGN_HEADER), ASSIGN_HEADER.length).filter(r => r[0])
    .map(r => [String(r[0]), iso_(r[1]), String(r[2] || ''), String(r[4] || ''), String(r[5] || ''), iso_(r[6]), String(r[7] || '')]);
  const c = rows_(simpleSheet_(TEST_SHEET, TEST_HEADER), TEST_HEADER.length).filter(r => r[0])
    .map(r => [String(r[0]), iso_(r[1]), String(r[2] || ''), String(r[4] || ''), String(r[5] || '[]'), Number(r[6]) || 0, r[7] ? 1 : 0, iso_(r[8]), String(r[9] || '')]);
  const cr = rows_(simpleSheet_(TRES_SHEET, TRES_HEADER), TRES_HEADER.length).filter(r => r[0])
    .map(r => [String(r[0]), String(r[1]), iso_(r[3]), iso_(r[4]), Number(r[5]) || 0, Number(r[6]) || 0, Number(r[8]) || 0, String(r[11] || '').replace(/^'/, ''), String(r[12] || ''), Number(r[14]) || 0]);
  const o = { m, r: rp, a, c, cr };
  o.h = hash_(JSON.stringify(o)).replace(/[^A-Za-z0-9]/g, '').slice(0, 12);
  cachePutBig_(EX_KEY, JSON.stringify(o), EX_TTL);
  return o;
}

/** Повідомлення, відповіді й призначення для учня (додаємо до відповідей load/save/login).
    exv — мітка версії, яку сайт отримав минулого разу: якщо нічого не змінилося, списки не надсилаємо. */
function studentExtras_(key, cls, exv) {
  if (!key) return {};
  const x = extrasData_();
  if (exv && String(exv) === x.h) return { exv: x.h };
  const msgs = x.m.filter(r => addressed_(r[2], key, cls))
    .map(r => ({ id: r[0], at: r[1], title: r[3], text: r[4], imp: !!r[5], read: r[6].indexOf(key) >= 0 }))
    .slice(-50);
  const replies = x.r.filter(r => r[2] === key).map(r => ({ id: r[0], at: r[1], msg: r[3], text: r[4] })).slice(-100);
  const assign = x.a.filter(r => addressed_(r[3], key, cls))
    .map(r => ({ id: r[0], at: r[1], title: r[2], items: r[4].split(',').filter(Boolean), due: r[5], note: r[6] }));
  const mine = {}; (x.cr || []).forEach(r => { if (r[1] === key) mine[r[0]] = r; });
  const tests = (x.c || []).filter(r => addressed_(r[3], key, cls)).map(r => {
    const res = mine[r[0]], show = !!r[6] && res && res[3];
    return { id: r[0], at: r[1], title: r[2], items: JSON.parse(r[4] || '[]'), min: r[5], show: !!r[6], due: r[7], note: r[8],
      res: res ? { started: res[2], done: res[3], score: res[4], max: res[5], grade: res[6], okStr: show ? res[7] : '', late: res[8] === 'так', extra: res[9] || 0 } : null };
  });
  return { msgs, replies, assign, tests, exv: x.h };
}

function markRead_(key, ids) {
  // Спершу перевіряємо за кешем: якщо все вже позначено, аркуш не відкриваємо.
  const known = {};
  extrasData_().m.forEach(r => { known[r[0]] = r[6].indexOf(key) >= 0; });
  const want = {};
  let any = false;
  ids.slice(0, 100).forEach(id => { id = String(id); if (known[id] === false) { want[id] = true; any = true; } });
  if (!any) return;
  const sh = simpleSheet_(MSG_SHEET, MSG_HEADER), rows = rows_(sh, MSG_HEADER.length);
  rows.forEach((r, i) => {
    if (!want[String(r[0])]) return;
    const readers = String(r[7] || '').split(',').filter(Boolean);
    if (readers.indexOf(key) < 0) { readers.push(key); sh.getRange(i + 2, 8).setValue(readers.join(',')); }
  });
  extrasDrop_();
}

function studentReply_(d, p) {
  const text = txt_(d.text, 1000).trim();
  if (!text) return { ok: false, error: 'empty' };
  const c = CacheService.getScriptCache(), cid = 'rp_' + String(d.cid || '').slice(0, 60);
  if (d.cid && c.get(cid)) return { ok: true };
  if (d.cid) c.put(cid, '1', 6 * 60 * 60);
  simpleSheet_(REPLY_SHEET, REPLY_HEADER).appendRow([newId_('r'), new Date(), p.key, p.name + ' (' + p.cls + ')', txt_(d.msg, 40), text, '']);
  extrasDrop_();
  return { ok: true };
}

/* ───── Дії адміністратора ───── */
function admin_(d) {
  if (d.action === 'admin_login') {
    const props = PropertiesService.getScriptProperties();
    const h = props.getProperty('ADMIN_HASH'), salt = props.getProperty('ADMIN_SALT');
    if (!h) return { ok: false, error: 'no_admin' };
    const c = CacheService.getScriptCache(), fails = Number(c.get('fail_admin') || 0);
    if (fails >= 10) return { ok: false, error: 'locked' };
    if (hash_(salt + '|' + String(d.password || '')) !== h) { c.put('fail_admin', String(fails + 1), 15 * 60); return { ok: false, error: 'bad_password' }; }
    c.remove('fail_admin');
    const exp = Date.now() + ADMIN_TTL;
    return { ok: true, atoken: adminToken_(exp), aexp: exp, v: SERVICE_VERSION };
  }
  if (!adminOk_(d)) return { ok: false, error: 'admin_auth' };
  switch (d.action) {
    case 'admin_data': return adminData_();
    case 'admin_answers': return adminAnswers_(d);
    case 'admin_task': return adminTask_(d);
    case 'admin_bug_state': return adminBugState_(d);
    case 'admin_bug_delete': return deleteById_(simpleSheet_(BUG_SHEET, BUG_HEADER), d.id);
    case 'admin_class_set': return adminClassSet_(d);
    case 'admin_class_get': return { ok: true, st: classCtl_() };
    case 'admin_live': return adminLive_(d);
    case 'admin_test_save': return adminTestSave_(d);
    case 'admin_test_delete': return deleteById_(simpleSheet_(TEST_SHEET, TEST_HEADER), d.id);
    case 'admin_test_reset': return adminTestReset_(d);
    case 'admin_test_time': return adminTestTime_(d);
    case 'admin_test_add': return adminTestAdd_(d);
    case 'admin_test_accept': return adminTestAccept_(d);
    case 'admin_test_due': return adminTestDue_(d);
    case 'admin_parent_link': return adminParentLink_(d);
    case 'admin_msg_send': return adminMsgSend_(d);
    case 'admin_msg_delete': return deleteById_(simpleSheet_(MSG_SHEET, MSG_HEADER), d.id);
    case 'admin_reply_read': return adminReplyRead_(d);
    case 'admin_assign_save': return adminAssignSave_(d);
    case 'admin_assign_delete': return deleteById_(simpleSheet_(ASSIGN_SHEET, ASSIGN_HEADER), d.id);
    case 'admin_reset_pin': return adminResetPin_(d);
    case 'admin_delete_student': return adminDeleteStudent_(d);
  }
  return { ok: false, error: 'unknown' };
}

function deleteById_(sh, id) {
  const rows = rows_(sh, 1);
  for (let i = rows.length - 1; i >= 0; i--) if (String(rows[i][0]) === String(id)) { sh.deleteRow(i + 2); return { ok: true }; }
  return { ok: false, error: 'not_found' };
}

function recipients_(to) {
  to = to || {};
  if (to.type === 'all') return 'all';
  if (to.type === 'class') { const list = (to.classes || []).map(c => txt_(c, 12).toUpperCase()).filter(Boolean); return list.length ? 'class:' + list.join(',') : ''; }
  if (to.type === 'keys') { const list = (to.keys || []).map(k => txt_(k, 100)).filter(Boolean).slice(0, 500); return list.length ? 'keys:' + list.join(',') : ''; }
  return '';
}

function adminMsgSend_(d) {
  const code = recipients_(d.to), title = txt_(d.title, 120).trim(), text = txt_(d.text, 4000).trim();
  if (!code) return { ok: false, error: 'no_recipients' };
  if (!text) return { ok: false, error: 'empty' };
  const id = newId_('m');
  simpleSheet_(MSG_SHEET, MSG_HEADER).appendRow([id, new Date(), txt_(d.toLabel, 200), code, title, text, d.important ? 'так' : '', '']);
  return { ok: true, id };
}

function adminReplyRead_(d) {
  const sh = simpleSheet_(REPLY_SHEET, REPLY_HEADER), rows = rows_(sh, REPLY_HEADER.length);
  const want = {}; (d.ids || []).forEach(id => { want[String(id)] = true; });
  rows.forEach((r, i) => { if (want[String(r[0])] && !r[6]) sh.getRange(i + 2, 7).setValue('так'); });
  return { ok: true };
}

function adminAssignSave_(d) {
  const code = recipients_(d.to), title = txt_(d.title, 120).trim();
  const items = (d.items || []).map(x => txt_(x, 40)).filter(x => /^[tzn]:[A-Za-z0-9_]+$/.test(x)).slice(0, 60);
  if (!code) return { ok: false, error: 'no_recipients' };
  if (!items.length) return { ok: false, error: 'no_items' };
  const due = Number(d.due) ? new Date(Number(d.due)) : '';
  const row = [d.id || newId_('a'), new Date(), title || 'Завдання від учителя', txt_(d.toLabel, 200), code, items.join(','), due, txt_(d.note, 1000)];
  const sh = simpleSheet_(ASSIGN_SHEET, ASSIGN_HEADER);
  if (d.id) {
    const rows = rows_(sh, 1);
    for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(d.id)) { sh.getRange(i + 2, 1, 1, row.length).setValues([row]); return { ok: true, id: d.id }; }
  }
  sh.appendRow(row);
  return { ok: true, id: row[0] };
}

function adminResetPin_(d) {
  const ps = profileSheet_(), row = findRow_(ps, String(d.key || ''));
  if (row < 0) return { ok: false, error: 'not_found' };
  ps.getRange(row, 4, 1, 2).setValues([['', '']]);
  CacheService.getScriptCache().remove('fail_' + d.key);
  return { ok: true };
}

function adminDeleteStudent_(d) {
  const key = String(d.key || '');
  if (!key) return { ok: false, error: 'not_found' };
  const pr = findRow_(profileSheet_(), key), pv = pr > 0 ? profileSheet_().getRange(pr, 2, 1, 2).getValues()[0] : null, who = pv ? pv[0] + ' (' + pv[1] + ')' : '';
  [profileSheet_(), sheet_(), znoSheet_(), nmtSheet_(), plusSheet_()].forEach(sh => { const r = findRow_(sh, key); if (r > 0) sh.deleteRow(r); });
  const ts = simpleSheet_(TRES_SHEET, TRES_HEADER), tr = rows_(ts, 2);
  for (let i = tr.length - 1; i >= 0; i--) if (String(tr[i][1]) === key) ts.deleteRow(i + 2);
  [[simpleSheet_(REPLY_SHEET, REPLY_HEADER), 2], [simpleSheet_(BUG_SHEET, BUG_HEADER), 2], [simpleSheet_(CONSENT_SHEET, CONSENT_HEADER), 1]].forEach(([sh, col]) => {
    const l = rows_(sh, 3); for (let i = l.length - 1; i >= 0; i--) if (String(l[i][col]) === key) sh.deleteRow(i + 2);
  });
  if (who) forgetInLog_(who);
  return { ok: true };
}

/** Прибирає ім’я видаленого учня з журналу «Спроби»; самі відповіді лишаються без імені. */
function forgetInLog_(who) {
  const sh = logSheet_(), last = sh.getLastRow(); if (last < 2) return;
  const r = sh.getRange(2, 2, last - 1, 1), v = r.getValues(); let n = 0;
  v.forEach(x => { if (String(x[0]) === who) { x[0] = 'Видалений учень'; n++; } });
  if (!n) return;
  r.setValues(v);
  const agg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AGG_SHEET); if (agg) agg.clearContents();
}

/** Повний знімок для адмін-панелі: профілі, прогрес, активність із журналу, повідомлення, призначення. */
function adminData_() {
  const tz = Session.getScriptTimeZone() || 'Europe/Kyiv';
  const dayOf = t => Utilities.formatDate(new Date(t), tz, 'yyyy-MM-dd');
  const students = {};
  rows_(profileSheet_(), PROFILE_HEADER.length).forEach(r => {
    if (!r[0]) return;
    students[r[0]] = { key: String(r[0]), name: String(r[1]), cls: String(r[2]), created: iso_(r[5]), lastLogin: iso_(r[6]), pin: !!r[3] };
  });
  const readData = (sh, col) => { const out = {}; rows_(sh, col).forEach(r => { if (!r[0]) return; let v = {}; try { v = JSON.parse(r[col - 1] || '{}'); } catch (e) {} out[r[0]] = { updated: iso_(r[2]), data: v }; }); return out; };
  const res = readData(sheet_(), DATA_COL), zno = readData(znoSheet_(), ZNO_DATA_COL), nmt = readData(nmtSheet_(), NMT_DATA_COL);
  Object.keys(students).forEach(k => {
    const st = students[k], r = res[k] ? res[k].data : {}, att = r._att || {};
    st.updated = Math.max(res[k] ? res[k].updated : 0, zno[k] ? zno[k].updated : 0, nmt[k] ? nmt[k].updated : 0);
    st.topics = {};
    TOPICS.forEach(([id]) => { if (r[id]) st.topics[id] = { r: r[id], att: Number(att[id]) || 1 }; });
    st.fix = r._fixSum || null;
    st.zno = {}; const z = zno[k] ? zno[k].data : {};
    Object.keys(z).forEach(id => { if (z[id] && z[id].s) st.zno[id] = z[id].s; });
    st.nmt = nmt[k] ? nmt[k].data : {};
  });
  rows_(plusSheet_(), 3).forEach(r => {
    const st = students[r[0]]; if (!st) return;
    try { st.plus = plusSummary_(JSON.parse(String(r[2]).replace(/^j/, '') || '{}')); } catch (e) {}
  });

  // Журнал «Спроби»: активність по днях і учнях, орієнтовний час роботи, найчастіші хибні відповіді.
  // Підсумки рахуються наростаюче (logAgg_): щоразу обробляються лише нові рядки журналу.
  const byName = {}; Object.keys(students).forEach(k => { const s = students[k]; byName[s.name + ' (' + s.cls + ')'] = s; });
  const { agg, partial } = logAgg_();
  const cut = dayOf(Date.now() - AGG_DAYS * 86400000);
  const days = {}, wrong = {};
  Object.keys(agg.days).forEach(dk => {
    if (dk < cut) return;
    const x = agg.days[dk];
    days[dk] = { a: x.a, ok: x.ok, fix: x.fix, x: x.x || 0, users: Object.keys(x.u).filter(n => byName[n]).length };
  });
  Object.keys(agg.st).forEach(name => {
    const s = byName[name], x = agg.st[name];
    if (!s) return;
    const dd = {}; Object.keys(x.days).forEach(dk => { if (dk >= cut) dd[dk] = x.days[dk]; });
    const dn = {}; Object.keys(x.dn || {}).forEach(dk => { if (dk >= cut) dn[dk] = x.dn[dk]; });
    s.act = { last: x.last, n: x.n, ok: x.ok, fix: x.fix, x: x.x || 0, xs: x.xs || {}, mins: Math.round(x.mins), days: dd, dn, tp: x.tp || {} };
    if (x.focus) s.act.focus = x.focus;
    if (x.nq) s.act.nq = x.nq; // { тест: { f: [спроба, «10.1…»], l: [спроба, рядок] } }
  });
  Object.keys(agg.wrong).forEach(k => {
    const w = agg.wrong[k], top = Object.keys(w).sort((a, b) => w[b] - w[a]).slice(0, 4);
    const o = {}; top.forEach(a => { o[a] = w[a]; }); wrong[k] = o;
  });

  const msgs = rows_(simpleSheet_(MSG_SHEET, MSG_HEADER), MSG_HEADER.length).filter(r => r[0]).map(r => ({
    id: String(r[0]), at: iso_(r[1]), toLabel: String(r[2]), code: String(r[3]), title: String(r[4]), text: String(r[5]), imp: !!r[6],
    readers: String(r[7] || '').split(',').filter(Boolean) }));
  const replies = rows_(simpleSheet_(REPLY_SHEET, REPLY_HEADER), REPLY_HEADER.length).filter(r => r[0]).map(r => ({
    id: String(r[0]), at: iso_(r[1]), key: String(r[2]), name: String(r[3]), msg: String(r[4]), text: String(r[5]), seen: !!r[6] }));
  const assign = rows_(simpleSheet_(ASSIGN_SHEET, ASSIGN_HEADER), ASSIGN_HEADER.length).filter(r => r[0]).map(r => ({
    id: String(r[0]), at: iso_(r[1]), title: String(r[2]), toLabel: String(r[3]), code: String(r[4]), items: String(r[5]).split(',').filter(Boolean), due: iso_(r[6]), note: String(r[7]) }));

  const tr = testsForAdmin_();
  return { ok: true, v: SERVICE_VERSION, now: Date.now(), tz, partial, logRows: agg.row - 1, tests: tr.tests, tresults: tr.results, students: Object.keys(students).map(k => students[k]), days, wrong, msgs, replies, assign, bugs: bugsForAdmin_(),
    meta: { topics: TOPICS, zno: ZNO_TOPICS, nmt: NMT_TESTS, znoUnique: ZNO_UNIQUE, perTopic: TASKS_PER_TOPIC },
    sheetUrl: SpreadsheetApp.getActiveSpreadsheet().getUrl() };
}


/* ───── Наростаючі підсумки журналу «Спроби» ─────
   Готові підсумки й номер останнього обробленого рядка лежать на прихованому службовому аркуші.
   Наступного разу читаємо лише рядки, додані відтоді, тож час не росте разом із журналом.
   Якщо рядки журналу видалили чи переставили (останній оброблений рядок не збігається), рахуємо все заново. */
const AGG_SHEET = 'Службове: статистика';
const AGG_VER = 3; // 2: динаміка по днях і темах, окремий лічильник тренувань; 3: відповіді на завдання симуляцій НМТ
const AGG_DAYS = 120;   // скільки днів показувати в графіках активності
const AGG_BATCH = 5000; // рядків журналу за одне читання

function aggLoad_() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AGG_SHEET);
  if (!sh || sh.getLastRow() < 1) return null;
  // Кожен шматок починається з «j», щоб таблиця не сприйняла його як число, дату чи формулу.
  const json = sh.getRange(1, 1, sh.getLastRow(), 1).getValues().map(r => String(r[0]).slice(1)).join('');
  try { const o = JSON.parse(json); return o && o.ver === AGG_VER ? o : null; } catch (e) { return null; }
}

function aggSave_(o) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(AGG_SHEET);
  if (!sh) { sh = ss.insertSheet(AGG_SHEET); try { sh.hideSheet(); } catch (e) {} }
  const s = JSON.stringify(o), parts = [];
  for (let i = 0; i < s.length; i += 40000) parts.push(['j' + s.slice(i, i + 40000)]);
  sh.clearContents();
  sh.getRange(1, 1, parts.length, 1).setValues(parts);
}

const aggFp_ = r => iso_(r[0]) + '|' + String(r[1]);

function logAgg_() {
  const tz = Session.getScriptTimeZone() || 'Europe/Kyiv';
  const memo = {}; // дата за годиною: formatDate повільний, а рядків журналу — десятки тисяч
  const dayOf = t => { const h = Math.floor(t / 3600000); return memo[h] || (memo[h] = Utilities.formatDate(new Date(h * 3600000), tz, 'yyyy-MM-dd')); };
  const ls = logSheet_(), last = ls.getLastRow();
  let agg = aggLoad_();
  if (agg && agg.row > 1 && (agg.row > last || aggFp_(ls.getRange(agg.row, 1, 1, 2).getValues()[0]) !== agg.fp)) agg = null;
  if (!agg) agg = { ver: AGG_VER, row: 1, fp: '', days: {}, st: {}, wrong: {} };

  const titleToId = {};
  TOPICS.forEach(([id, t]) => { titleToId[t] = id; });
  ZNO_TOPICS.forEach(([id, t]) => { titleToId['ЗНО ' + t] = id; });
  const nmtToId = {};
  NMT_TESTS.forEach(([id, t]) => { nmtToId['НМТ ' + t] = id; });
  const newSt = () => ({ last: 0, n: 0, ok: 0, fix: 0, x: 0, mins: 0, days: {}, dn: {}, tp: {}, xs: {}, prev: 0 });
  const hasFocus = ls.getMaxColumns() >= 13;
  const start = Date.now();
  let changed = false, partial = false;

  while (agg.row < last) {
    if (Date.now() - start > 200000) { partial = true; break; } // решту доробимо наступного разу
    const from = agg.row + 1, n = Math.min(AGG_BATCH, last - agg.row);
    const main = ls.getRange(from, 1, n, 7).getValues(), ans = ls.getRange(from, 9, n, 1).getValues();
    const foc = hasFocus ? ls.getRange(from, 11, n, 3).getValues() : [];
    main.forEach((r, i) => {
      const t = iso_(r[0]); if (!t) return;
      const name = String(r[1]), type = String(r[5]), ok = String(r[6]).indexOf('✓') >= 0, isX = EXTRA_TYPES.indexOf(type) >= 0;
      if (type === TYPE_NAMES.nmtq) {
        // Завдання симуляції НМТ: у загальну статистику не йдуть, але для кожного учня зберігаємо
        // результати першої й останньої спроби тесту рядком «1»/«0»/«.» — учитель бачить найскладніші завдання.
        const tid = nmtToId[r[2]], num = Number(r[4]), att = Number(r[3]) || 1;
        if (!name || !tid || !num || num > 200) return;
        const a = agg.st[name] || (agg.st[name] = newSt()), nq = a.nq || (a.nq = {}), x = nq[tid] || (nq[tid] = {});
        const put = (k, c) => { const str = String(x[k][1]).padEnd(num, '.'); x[k][1] = str.slice(0, num - 1) + c + str.slice(num); };
        const c = ok ? '1' : '0';
        if (!x.f || att < x.f[0]) x.f = [att, '']; if (att === x.f[0]) put('f', c);
        if (!x.l || att > x.l[0]) x.l = [att, '']; if (att === x.l[0]) put('l', c);
        if (!ok) {
          const k = 'nmt:' + tid + '|' + num, w = agg.wrong[k] || (agg.wrong[k] = {}), a2 = txt_(ans[i][0], 80);
          if (a2) {
            w[a2] = (w[a2] || 0) + 1;
            const ks = Object.keys(w);
            if (ks.length > 30) ks.sort((p, q) => w[q] - w[p]).slice(15).forEach(z => { delete w[z]; });
          }
        }
        return;
      }
      const isFix = type === TYPE_NAMES.fix || isX, isNmt = type === TYPE_NAMES.nmt, plain = !isFix && !isNmt;
      const dk = dayOf(t), dd = agg.days[dk] || (agg.days[dk] = { a: 0, ok: 0, fix: 0, x: 0, u: {} });
      if (isX) dd.x++; else if (isFix) dd.fix++; else if (!isNmt) { dd.a++; if (ok) dd.ok++; }
      if (name) dd.u[name] = 1;
      if (name) {
        const a = agg.st[name] || (agg.st[name] = newSt());
        if (isX) { a.x++; a.xs[type] = (a.xs[type] || 0) + 1; } else if (isFix) a.fix++; else if (!isNmt) { a.n++; if (ok) a.ok++; }
        // Динаміка: відповіді й правильні по днях — загалом і за темами (тренажер і ЗНО).
        if (plain) {
          const x = a.dn[dk] || (a.dn[dk] = [0, 0]); x[0]++; if (ok) x[1]++;
          const tid = titleToId[r[2]];
          if (tid) { const tp = a.tp[tid] || (a.tp[tid] = {}), y = tp[dk] || (tp[dk] = [0, 0]); y[0]++; if (ok) y[1]++; }
        }
        a.last = Math.max(a.last, t);
        a.days[dk] = (a.days[dk] || 0) + 1;
        a.mins += a.prev && t > a.prev && t - a.prev <= 5 * 60000 ? (t - a.prev) / 60000 : 0.5;
        a.prev = t;
        // Зосередженість: час на завдання й виходи зі сторінки (надсилає сайт від версії 15).
        const fr = foc[i];
        if (!isNmt && fr && fr[0] !== '' && fr[0] !== null) {
          const sec = Number(fr[0]) || 0, ex = Number(fr[1]) || 0, away = Number(fr[2]) || 0;
          const f = a.focus || (a.focus = { timed: 0, sec: 0, away: 0, exits: 0, exAns: 0, exOk: 0, fast: 0, fastOk: 0, recent: [] });
          f.timed++; f.sec += sec; f.away += away; f.exits += ex;
          if (ex > 0) {
            f.exAns++; if (ok) f.exOk++;
            f.recent.push({ at: t, topic: String(r[2]), n: Number(r[4]) || 0, ok, ex, away, sec, fix: isFix });
            if (f.recent.length > 20) f.recent.shift();
          }
          if (sec < 3) { f.fast++; if (ok) f.fastOk++; }
        }
      }
      if (!ok && !isFix && !isNmt) {
        const id = titleToId[r[2]], num = Number(r[4]);
        if (id && num) {
          const k = id + '|' + num, w = agg.wrong[k] || (agg.wrong[k] = {}), a2 = txt_(ans[i][0], 80);
          if (a2) {
            w[a2] = (w[a2] || 0) + 1;
            const ks = Object.keys(w);
            if (ks.length > 30) ks.sort((x, y) => w[y] - w[x]).slice(15).forEach(x => { delete w[x]; });
          }
        }
      }
    });
    agg.row = from + n - 1;
    agg.fp = aggFp_(main[n - 1]);
    changed = true;
  }

  if (changed) {
    const cut = dayOf(Date.now() - AGG_DAYS * 86400000), cutYear = dayOf(Date.now() - 400 * 86400000);
    Object.keys(agg.days).forEach(dk => { if (dk < cut) delete agg.days[dk]; });
    Object.keys(agg.st).forEach(nm => {
      const x = agg.st[nm];
      // Дні занять учня тримаємо цілий навчальний рік (календар на сайті), решту — AGG_DAYS.
      Object.keys(x.days).forEach(dk => { if (dk < cutYear) delete x.days[dk]; });
      Object.keys(x.dn).forEach(dk => { if (dk < cut) delete x.dn[dk]; });
      Object.keys(x.tp).forEach(id => { const tp = x.tp[id]; Object.keys(tp).forEach(dk => { if (dk < cut) delete tp[dk]; }); if (!Object.keys(tp).length) delete x.tp[id]; });
    });
    // Два вікна панелі можуть рахувати одночасно: зберігає те, що першим отримало блокування.
    const lock = LockService.getDocumentLock();
    if (lock && lock.tryLock(0)) { try { aggSave_(agg); } finally { lock.releaseLock(); } }
  }
  return { agg, partial };
}

/** Меню «Тренажер»: перерахувати статистику адмін-панелі з нуля (наприклад, після ручного редагування журналу). */
function adminRebuildStats() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(AGG_SHEET);
  if (sh) sh.clearContents();
  extrasDrop_();
  logAgg_();
  try { SpreadsheetApp.getUi().alert('Статистику перераховано.'); } catch (e) {}
}


/* ───── Додаткові дані учня (s.plus на сайті) ─────
   Тренування теорії, щоденна розминка, серії днів, тижнева ціль, діагностика. Окремий службовий аркуш:
   так рядок «Результати» не переростає обмеження клітинки (50 000 символів). */
const PLUS_SHEET = 'Службове: дані учнів';
const PLUS_MAX = 45000;

function plusSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(PLUS_SHEET);
  if (!sh) {
    sh = ss.insertSheet(PLUS_SHEET);
    sh.appendRow(['Ключ', 'Оновлено', 'Дані (JSON)']);
    sh.setFrozenRows(1);
    try { sh.hideSheet(); } catch (e) {}
  }
  return sh;
}

function readPlus_(key) {
  const sh = plusSheet_(), row = findRow_(sh, key);
  if (row < 0) return {};
  try { return JSON.parse(String(sh.getRange(row, 3).getValue()).replace(/^j/, '') || '{}'); } catch (e) { return {}; }
}

/** Об’єднання: об’єкти — по ключах; різні номери версії v — беремо новішу цілком (так само, як на сайті). */
function mergePlus_(a, b) {
  const isObj = x => x && typeof x === 'object' && !Array.isArray(x);
  if (!isObj(b)) return b === undefined ? a : b;
  if (!isObj(a)) return b;
  if (a.v != null && b.v != null && a.v !== b.v) return a.v > b.v ? a : b;
  const out = Object.assign({}, a);
  Object.keys(b).slice(0, 2000).forEach(k => { out[String(k).slice(0, 80)] = k in a ? mergePlus_(a[k], b[k]) : b[k]; });
  return out;
}

function savePlus_(key, incoming) {
  const sh = plusSheet_(), row = findRow_(sh, key);
  let cur = {};
  if (row > 0) { try { cur = JSON.parse(String(sh.getRange(row, 3).getValue()).replace(/^j/, '') || '{}'); } catch (e) { cur = {}; } }
  const merged = mergePlus_(cur, incoming);
  let json = JSON.stringify(merged);
  if (json.length > PLUS_MAX) { // спершу жертвуємо збереженими відповідями тренування теорії (сам результат лишається)
    Object.keys(merged.th || {}).forEach(id => { if (merged.th[id]) merged.th[id].ch = {}; });
    json = JSON.stringify(merged);
  }
  if (json.length > PLUS_MAX) return;
  // Префікс «j»: таблиця не сприйме текст як число чи формулу.
  const vals = [[key, new Date(), 'j' + json]];
  if (row > 0) sh.getRange(row, 1, 1, 3).setValues(vals); else sh.getRange(sh.getLastRow() + 1, 1, 1, 3).setValues(vals);
}

/** Короткий підсумок для адмін-панелі: без збережених відповідей. */
/** Скільки відповідей учень дав щодня — з журналу «Спроби» (усі заняття, навіть до появи серій на сайті). */
function actDays_(display) {
  try { const x = logAgg_().agg.st[display]; return x ? x.days : {}; } catch (e) { return {}; }
}

function plusSummary_(p) {
  const out = {};
  if (p.th) { out.th = {}; Object.keys(p.th).forEach(id => { const m = (p.th[id] || {}).m || {}, v = Object.keys(m).map(k => m[k]); out.th[id] = [v.length, v.filter(x => x === '1').length]; }); }
  if (p.wu) out.wu = { n: Object.keys(p.wu.box || {}).length, done: p.wu.done || {} };
  ['days', 'goal', 'diag', 'badges'].forEach(k => { if (p[k] !== undefined) out[k] = p[k]; });
  return out;
}


/* ═════════════════════════ Моніторингові роботи ═════════════════════════
   Учитель збирає набір завдань тренажера (тема + номер завдання), задає час і чи показувати відповіді після здачі.
   Одна спроба: рядок результату створюється під час початку й заповнюється під час здачі. */
const TEST_SHEET = 'Моніторингові роботи';
const TEST_HEADER = ['ID', 'Час', 'Назва', 'Кому', 'Отримувачі (код)', 'Завдання (JSON)', 'Хвилин', 'Показувати відповіді', 'Термін', 'Примітка', 'Зараховано також (JSON)'];
const TRES_SHEET = 'Результати моніторингових робіт';
const TRES_HEADER = ['ID роботи', 'Ключ', 'Учень', 'Почато', 'Здано', 'Балів', 'З', '%', 'Оцінка (12)', 'Виходів зі сторінки', 'Поза сторінкою, с', 'Правильність (1/0)', 'Запізнення', 'Відповіді (JSON)', 'Додатковий час, хв', 'Правильність до зарахування'];

function adminTestSave_(d) {
  const code = recipients_(d.to), title = txt_(d.title, 120).trim();
  const items = (Array.isArray(d.items) ? d.items : []).filter(x => Array.isArray(x) && /^[a-z_0-9]+$/.test(String(x[0])) && Number(x[1]) >= 0 && Number(x[1]) < TASKS_PER_TOPIC)
    .slice(0, 100).map(x => [String(x[0]), Number(x[1])]);
  if (!code) return { ok: false, error: 'no_recipients' };
  if (!items.length) return { ok: false, error: 'no_items' };
  const min = Math.max(1, Math.min(240, Number(d.min) || 30));
  const due = Number(d.due) ? new Date(Number(d.due)) : '';
  const row = [d.id || newId_('k'), new Date(), title || 'Моніторингова робота', txt_(d.toLabel, 200), code, JSON.stringify(items), min, d.show ? 'так' : '', due, txt_(d.note, 1000)];
  const sh = simpleSheet_(TEST_SHEET, TEST_HEADER);
  if (d.id) {
    const rows = rows_(sh, 1);
    for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(d.id)) { sh.getRange(i + 2, 1, 1, row.length).setValues([row]); return { ok: true, id: d.id }; }
  }
  sh.appendRow(row);
  return { ok: true, id: row[0] };
}

function testRow_(id) {
  const rows = rows_(simpleSheet_(TEST_SHEET, TEST_HEADER), TEST_HEADER.length);
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(id)) return rows[i];
  return null;
}
function resRowNum_(sh, id, key) {
  const rows = rows_(sh, 2);
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(id) && String(rows[i][1]) === key) return i + 2;
  return -1;
}

function testStart_(d, p) {
  const t = testRow_(d.id);
  if (!t || !addressed_(t[4], p.key, p.cls)) return { ok: false, error: 'not_found' };
  const sh = simpleSheet_(TRES_SHEET, TRES_HEADER), row = resRowNum_(sh, d.id, p.key);
  if (row > 0) { const v = sh.getRange(row, 4, 1, 2).getValues()[0]; return { ok: true, started: iso_(v[0]), done: !!v[1] }; }
  if (iso_(t[8]) && iso_(t[8]) < Date.now()) return { ok: false, error: 'closed' };
  const now = new Date();
  sh.appendRow([String(d.id), p.key, p.name + ' (' + p.cls + ')', now, '', '', '', '', '', '', '', '', '', '', '']);
  extrasDrop_();
  return { ok: true, started: now.getTime(), done: false };
}

function testSubmit_(d, p) {
  const t = testRow_(d.id); if (!t) return { ok: false, error: 'not_found' };
  const sh = simpleSheet_(TRES_SHEET, TRES_HEADER);
  let row = resRowNum_(sh, d.id, p.key);
  if (row < 0) { testStart_(d, p); row = resRowNum_(sh, d.id, p.key); }
  const v = sh.getRange(row, 4, 1, 2).getValues()[0], extra = Number(sh.getRange(row, 15).getValue()) || 0;
  if (v[1]) return { ok: false, error: 'done' };
  const n = JSON.parse(String(t[5] || '[]')).length;
  const orig = String(d.ok || '').replace(/[^01]/g, '').slice(0, n).padEnd(n, '0');
  const okStr = acceptOk_(orig, Array.isArray(d.ans) ? d.ans : [], accOf_(t));
  const score = okStr.split('').filter(x => x === '1').length, pct = n ? score / n : 0;
  const grade = Math.max(1, Math.round(pct * 12));
  sh.getRange(row, 16).setValue("'" + orig);
  const started = iso_(v[0]) || Date.now(), late = Date.now() - started > (Number(t[6]) + extra + 2) * 60000;
  sh.getRange(row, 5, 1, 10).setValues([[new Date(), score, n, Math.round(pct * 100), grade, num_(d.ex), num_(d.away), "'" + okStr, late ? 'так' : '', txt_(JSON.stringify(d.ans || []), 20000)]]);
  extrasDrop_();
  return { ok: true, score, max: n, grade, late };
}

/** Учитель додає час: усім (змінюється тривалість роботи) або одному учневі (додаткові хвилини в його рядку). add може бути й від’ємним. */
function adminTestTime_(d) {
  const add = Math.round(Number(d.add) || 0);
  if (!add) return { ok: false, error: 'no_time' };
  const key = String(d.key || '');
  if (key) {
    const sh = simpleSheet_(TRES_SHEET, TRES_HEADER), row = resRowNum_(sh, d.id, key);
    if (row < 0) return { ok: false, error: 'not_started' };
    const cell = sh.getRange(row, 15), extra = Math.max(0, Math.min(240, (Number(cell.getValue()) || 0) + add));
    cell.setValue(extra);
    extrasDrop_();
    return { ok: true, extra };
  }
  const sh = simpleSheet_(TEST_SHEET, TEST_HEADER), rows = rows_(sh, 1);
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(d.id)) {
    const cell = sh.getRange(i + 2, 7), min = Math.max(1, Math.min(480, (Number(cell.getValue()) || 0) + add));
    cell.setValue(min);
    extrasDrop_();
    return { ok: true, min };
  }
  return { ok: false, error: 'not_found' };
}
/* ───── Зарахування інших відповідей ─────
   «Зараховано також» — {номер завдання: [відповідь у JSON, …]}. Зарахування лише додає бали:
   правильність, обчислена під час здачі, зберігається окремо («Правильність до зарахування»). */
function accOf_(t) { try { const a = JSON.parse(String(t[10] || '{}')); return a && typeof a === 'object' ? a : {}; } catch (e) { return {}; } }
function acceptOk_(orig, ans, acc) {
  return orig.split('').map((c, i) => c === '1' || ((acc[i] || []).indexOf(JSON.stringify(ans[i] == null ? null : ans[i])) >= 0 && ans[i] != null) ? '1' : '0').join('');
}
function adminTestAccept_(d) {
  const tsh = simpleSheet_(TEST_SHEET, TEST_HEADER), trows = rows_(tsh, TEST_HEADER.length);
  let ti = -1; for (let i = 0; i < trows.length; i++) if (String(trows[i][0]) === String(d.id)) { ti = i; break; }
  if (ti < 0) return { ok: false, error: 'not_found' };
  const n = JSON.parse(String(trows[ti][5] || '[]')).length, q = Math.floor(Number(d.q)), a = String(d.a || '').slice(0, 2000);
  if (!(q >= 0 && q < n) || !a) return { ok: false, error: 'bad' };
  const acc = accOf_(trows[ti]), list = acc[q] || [];
  const k = list.indexOf(a);
  if (d.on) { if (k < 0) list.push(a); } else if (k >= 0) list.splice(k, 1);
  if (list.length) acc[q] = list; else delete acc[q];
  tsh.getRange(ti + 2, 11).setValue(JSON.stringify(acc));
  // Перераховуємо всі здані роботи.
  const sh = simpleSheet_(TRES_SHEET, TRES_HEADER), last = sh.getLastRow();
  let changed = 0;
  if (last >= 2) {
    const vals = sh.getRange(2, 1, last - 1, 16).getValues();
    vals.forEach((r, i) => {
      if (String(r[0]) !== String(d.id) || !r[4]) return;
      const cur = String(r[11] || '').replace(/^'/, '').padEnd(n, '0').slice(0, n);
      const orig = String(r[15] || '').replace(/^'/, '') || cur;
      let ans = []; try { ans = JSON.parse(String(r[13] || '[]')); } catch (e) {}
      const ok = acceptOk_(orig.padEnd(n, '0').slice(0, n), ans, acc);
      const score = ok.split('').filter(x => x === '1').length, pct = n ? score / n : 0;
      if (ok !== cur || !r[15]) {
        sh.getRange(i + 2, 6, 1, 4).setValues([[score, n, Math.round(pct * 100), Math.max(1, Math.round(pct * 12))]]);
        sh.getRange(i + 2, 12).setValue("'" + ok);
        sh.getRange(i + 2, 16).setValue("'" + orig);
        if (ok !== cur) changed++;
      }
    });
  }
  extrasDrop_();
  return { ok: true, acc, changed };
}

/** Учитель змінює термін роботи (дата й час) або прибирає його (due = 0). Хто вже здав — без змін;
    хто не встиг почати, після продовження знову бачить кнопку «Почати». */
function adminTestDue_(d) {
  const due = Number(d.due) || 0;
  if (due && (due < Date.now() - 365 * 864e5 || due > Date.now() + 3 * 365 * 864e5)) return { ok: false, error: 'bad_due' };
  const sh = simpleSheet_(TEST_SHEET, TEST_HEADER), rows = rows_(sh, 1);
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(d.id)) {
    sh.getRange(i + 2, 9).setValue(due ? new Date(due) : '');
    extrasDrop_();
    return { ok: true, due };
  }
  return { ok: false, error: 'not_found' };
}

/** Учитель додає учнів або класи до вже створеної роботи. Отримувачі зберігаються як «class:…;keys:…». */
function adminTestAdd_(d) {
  const sh = simpleSheet_(TEST_SHEET, TEST_HEADER), rows = rows_(sh, 5);
  for (let i = 0; i < rows.length; i++) if (String(rows[i][0]) === String(d.id)) {
    const code = String(rows[i][4] || '');
    if (code === 'all') return { ok: true, code };
    const cls = [], keys = [];
    code.split(';').forEach(c => {
      if (c.indexOf('class:') === 0) c.slice(6).split(',').forEach(x => { x = x.trim().toUpperCase(); if (x && cls.indexOf(x) < 0) cls.push(x); });
      if (c.indexOf('keys:') === 0) c.slice(5).split(',').forEach(x => { if (x && keys.indexOf(x) < 0) keys.push(x); });
    });
    const n0 = cls.length + keys.length;
    (Array.isArray(d.classes) ? d.classes : []).map(c => txt_(c, 12).toUpperCase().replace(/[,;]/g, '')).filter(Boolean).forEach(c => { if (cls.indexOf(c) < 0) cls.push(c); });
    (Array.isArray(d.keys) ? d.keys : []).map(k => txt_(k, 100).replace(/[,;]/g, '')).filter(Boolean).forEach(k => { if (keys.indexOf(k) < 0) keys.push(k); });
    if (cls.length + keys.length === n0) return { ok: false, error: 'nothing' };
    const next = [cls.length ? 'class:' + cls.join(',') : '', keys.length ? 'keys:' + keys.slice(0, 1000).join(',') : ''].filter(Boolean).join(';');
    sh.getRange(i + 2, 5).setValue(next);
    if (d.toLabel) sh.getRange(i + 2, 4).setValue(txt_(d.toLabel, 200));
    extrasDrop_();
    return { ok: true, code: next };
  }
  return { ok: false, error: 'not_found' };
}
/** Для учня під час роботи: поточна тривалість і його додаткові хвилини (щоб таймер підхопив зміни вчителя). */
function testTime_(d, p) {
  const t = testRow_(d.id); if (!t) return { ok: false, error: 'not_found' };
  const sh = simpleSheet_(TRES_SHEET, TRES_HEADER), row = resRowNum_(sh, d.id, p.key);
  const v = row > 0 ? sh.getRange(row, 4, 1, 12).getValues()[0] : null;
  return { ok: true, min: Number(t[6]) || 0, extra: v ? Number(v[11]) || 0 : 0, started: v ? iso_(v[0]) : 0, done: v ? !!v[1] : false };
}

function adminTestReset_(d) {
  const sh = simpleSheet_(TRES_SHEET, TRES_HEADER), row = resRowNum_(sh, d.id, String(d.key || ''));
  if (row > 0) sh.deleteRow(row);
  return { ok: true };
}

function testsForAdmin_() {
  const tests = rows_(simpleSheet_(TEST_SHEET, TEST_HEADER), TEST_HEADER.length).filter(r => r[0]).map(r => ({
    id: String(r[0]), at: iso_(r[1]), title: String(r[2]), toLabel: String(r[3]), code: String(r[4]), items: JSON.parse(String(r[5] || '[]')),
    min: Number(r[6]) || 0, show: !!r[7], due: iso_(r[8]), note: String(r[9] || ''), acc: accOf_(r) }));
  const results = rows_(simpleSheet_(TRES_SHEET, TRES_HEADER), TRES_HEADER.length).filter(r => r[0]).map(r => ({
    id: String(r[0]), key: String(r[1]), name: String(r[2]), started: iso_(r[3]), done: iso_(r[4]), score: Number(r[5]) || 0, max: Number(r[6]) || 0,
    grade: Number(r[8]) || 0, ex: Number(r[9]) || 0, away: Number(r[10]) || 0, okStr: String(r[11] || '').replace(/^'/, ''), late: String(r[12]) === 'так', extra: Number(r[14]) || 0, ans: r[4] ? String(r[13] || '') : '' }));
  return { tests, results };
}

/* ═════════════════════════ Урок наживо ═════════════════════════
   Останні 20 хвилин журналу «Спроби»: хто зараз відповідає, яка тема, останні відповіді, виходи зі сторінки. */
/** «Урок наживо»: хто відповідав за останні min хвилин (20–120) і які саме завдання.
    ev — відповіді учня [час, № теми в tp, № завдання, № типу в ty, 1/0, відповідь учня];
    qs — текст завдання й правильна відповідь для кожного «тема|тип|№». */
function adminLive_(d) {
  const mins = Math.max(10, Math.min(120, Number(d && d.min) || 20));
  const ls = logSheet_(), last = ls.getLastRow(), since = Date.now() - mins * 60000;
  const byName = {};
  rows_(profileSheet_(), 3).forEach(r => { if (r[0]) byName[r[1] + ' (' + r[2] + ')'] = { key: String(r[0]), cls: String(r[2]) }; });
  const out = {}, tp = [], ty = [], tpi = {}, tyi = {}, qs = {};
  const idx = (arr, map, v) => (map[v] != null ? map[v] : (map[v] = arr.push(v) - 1));
  const ids = {};
  TOPICS.forEach(([id, title]) => { ids[title] = 't:' + id; });
  ZNO_TOPICS.forEach(([id, title]) => { ids['ЗНО ' + title] = 'z:' + id; });
  if (last >= 2) {
    const n = Math.min(mins > 20 ? 4000 : 1500, last - 1), from = last - n + 1, wide = ls.getMaxColumns() >= 13;
    const vals = ls.getRange(from, 1, n, wide ? 13 : 10).getValues();
    vals.forEach(r => {
      const t = iso_(r[0]); if (t < since || String(r[5]) === TYPE_NAMES.nmtq) return;
      const name = String(r[1]), p = byName[name] || {};
      const o = out[name] || (out[name] = { name, key: p.key || '', cls: p.cls || '', first: t, last: 0, topic: '', type: '', seq: [], n: 0, ok: 0, ex: 0, away: 0, ev: [] });
      const ok = String(r[6]).indexOf('✓') >= 0 || String(r[6]) === 'поріг подолано';
      o.n++; if (ok) o.ok++;
      if (t >= o.last) { o.last = t; o.topic = String(r[2]); o.type = String(r[5]); }
      o.first = Math.min(o.first, t);
      o.seq.push(ok ? 1 : 0); if (o.seq.length > 12) o.seq.shift();
      if (wide) { o.ex += Number(r[11]) || 0; o.away += Number(r[12]) || 0; }
      const a = idx(tp, tpi, String(r[2])), b = idx(ty, tyi, String(r[5])), num = Number(r[4]) || 0;
      if (o.ev.length < 400) o.ev.push([t, a, num, b, ok ? 1 : 0, String(r[8]).slice(0, 160)]);
      const qk = a + '|' + b + '|' + num;
      if (!qs[qk]) qs[qk] = [String(r[7]).slice(0, 400), String(r[9]).slice(0, 200)];
    });
  }
  const running = [];
  const tr = testsForAdmin_();
  tr.results.forEach(r => { if (r.started && !r.done && Date.now() - r.started < 4 * 3600000) running.push(r); });
  return { ok: true, now: Date.now(), min: mins, list: Object.keys(out).map(k => out[k]), tp, tid: tp.map(x => ids[x] || ''), ty, qs, running, tests: tr.tests.map(t => ({ id: t.id, title: t.title, min: t.min, n: t.items.length })) };
}

/* ═════════════════════════ Звіт для батьків ═════════════════════════
   Посилання parent.html?r=<підпис> (без імені учня). Підпис можна змінити в адмін-панелі — старе посилання перестане працювати. */
function parentToken_(key) {
  const n = PropertiesService.getScriptProperties().getProperty('PRN_' + key) || '0';
  return hash_(secret_() + '|parent|' + key + '|' + n).replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
}
function adminParentLink_(d) {
  const key = String(d.key || ''); if (findRow_(profileSheet_(), key) < 0) return { ok: false, error: 'not_found' };
  if (d.renew) { const pr = PropertiesService.getScriptProperties(), n = Number(pr.getProperty('PRN_' + key) || 0) + 1; pr.setProperty('PRN_' + key, String(n)); }
  return { ok: true, key, t: parentToken_(key) };
}
function parentReport_(d) {
  // У посиланні лише підпис (без імені учня): шукаємо, кому він належить.
  const t = String(d.t || '').replace(/[^A-Za-z0-9]/g, '');
  if (t.length < 8) return { ok: false, error: 'link' };
  const ps = profileSheet_();
  const keys = rows_(ps, 1).map(r => String(r[0])).filter(Boolean);
  const key = keys.find(k => parentToken_(k) === t);
  if (!key) return { ok: false, error: 'link' };
  const prow = findRow_(ps, key);
  const pv = ps.getRange(prow, 1, 1, PROFILE_HEADER.length).getValues()[0];
  const name = String(pv[1]), cls = String(pv[2]), display = name + ' (' + cls + ')';
  const sh = sheet_(), stored = readStored_(sh, findRow_(sh, key));
  const topics = TOPICS.map(([id, title]) => { const r = cleanR_(stored[id]) || ''; let a = 0, c = 0; for (const ch of r) { if (ch !== '.') a++; if (ch === '1') c++; } return { id, title, a, c }; });
  const zno = znoOut_(key);
  // ЗНО: одне завдання може бути в кількох темах — рахуємо унікальні (правильно хоч раз — правильно).
  const zu = {}; Object.keys(zno).forEach(id => String(zno[id]).split(';').forEach(x => { const m = x.match(/^(\d+):([01])$/); if (m && (m[2] === '1' || !(m[1] in zu))) zu[m[1]] = m[2]; }));
  const za = Object.keys(zu).length, zc = Object.keys(zu).filter(k => zu[k] === '1').length;
  const nmt = readNmt_(key), plus = plusSummary_(readPlus_(key));
  let best = 0, tests = 0, sims = 0; Object.keys(nmt || {}).forEach(id => { tests++; sims += Number(nmt[id].n) || 0; best = Math.max(best, Number(nmt[id].bs) || 0); });
  const { agg } = logAgg_(), x = agg.st[display] || null;
  const act = x ? { last: x.last, n: x.n, ok: x.ok, mins: Math.round(x.mins), days: x.days, dn: x.dn } : null;
  const ex = extrasData_();
  const assign = ex.a.filter(r => addressed_(r[3], key, cls)).map(r => ({ title: r[2], items: r[4].split(',').filter(Boolean), due: r[5] }));
  const tr = testsForAdmin_(), myTests = tr.results.filter(r => r.key === key && r.done).map(r => { const t = tr.tests.find(z => z.id === r.id); return { title: t ? t.title : 'Моніторингова робота', done: r.done, score: r.score, max: r.max, grade: r.grade }; });
  return { ok: true, now: Date.now(), name, cls, topics, zno: { a: za, c: zc, total: ZNO_UNIQUE }, nmt: { tests, sims, best, list: nmt }, fix: stored._fixSum || null, plus, act, assign, tests: myTests };
}

/* ═════════════════════════ Відповіді учня (для вчителя й батьків) ═════════════════════════
   Рядки журналу «Спроби» одного учня: що саме він відповів у кожному завданні.
   src: t — тренажер, z — ЗНО, n — НМТ, f — робота над помилками, x — розминка, діагностика, теорія, моніторингові. */
const ANSWERS_MAX = 1500;
function srcOf_(title, type) {
  if (type === TYPE_NAMES.fix) return 'f';
  if (EXTRA_TYPES.indexOf(type) >= 0) return 'x';
  if (title.indexOf('НМТ ') === 0) return 'n';
  if (title.indexOf('ЗНО ') === 0) return 'z';
  return 't';
}
function studentAnswers_(display, src) {
  const ls = logSheet_(), last = ls.getLastRow(), counts = { t: 0, z: 0, n: 0, f: 0, x: 0 };
  if (last < 2) return { ok: true, rows: [], counts, more: false };
  // Спершу лише ім’я, тема й тип (стовпці B–F), потім — повні рядки потрібного проміжку.
  const head = ls.getRange(2, 2, last - 1, 5).getValues(), hit = [];
  for (let i = head.length - 1; i >= 0; i--) {
    const r = head[i]; if (String(r[0]) !== display) continue;
    const k = srcOf_(String(r[1]), String(r[4])); counts[k]++;
    if (k === src && hit.length < ANSWERS_MAX) hit.push(i + 2);
  }
  if (!hit.length) return { ok: true, rows: [], counts, more: false };
  const from = hit[hit.length - 1], to = hit[0], cols = Math.min(11, ls.getMaxColumns());
  const vals = ls.getRange(from, 1, to - from + 1, cols).getValues();
  const rows = hit.map(rn => {
    const v = vals[rn - from];
    return [iso_(v[0]), String(v[2]), Number(v[3]) || 1, Number(v[4]) || 0, String(v[5]), String(v[6]), String(v[7]).slice(0, 500), String(v[8]).slice(0, 300), String(v[9]).slice(0, 300), cols >= 11 && v[10] !== '' ? Number(v[10]) : null];
  });
  return { ok: true, rows, counts, more: counts[src] > rows.length };
}
const ANS_SRC = ['t', 'z', 'n', 'f', 'x'];
function displayOf_(key) {
  const ps = profileSheet_(), row = findRow_(ps, key);
  if (row < 0) return null;
  const v = ps.getRange(row, 1, 1, 3).getValues()[0];
  return String(v[1]) + ' (' + String(v[2]) + ')';
}
function adminAnswers_(d) {
  const display = displayOf_(String(d.key || ''));
  if (!display) return { ok: false, error: 'not_found' };
  return studentAnswers_(display, ANS_SRC.indexOf(d.src) >= 0 ? d.src : 't');
}
function parentAnswers_(d) {
  const t = String(d.t || '').replace(/[^A-Za-z0-9]/g, '');
  if (t.length < 8) return { ok: false, error: 'link' };
  const key = rows_(profileSheet_(), 1).map(r => String(r[0])).filter(Boolean).find(k => parentToken_(k) === t);
  if (!key) return { ok: false, error: 'link' };
  return studentAnswers_(displayOf_(key), ANS_SRC.indexOf(d.src) >= 0 ? d.src : 't');
}

/* ═════════════════════════ «Помилка в завданні» ═════════════════════════
   Учень натискає кнопку біля завдання й пише, що не так. Повідомлення приходять разом зі збереженням прогресу
   (поле bugs), тож не губляться без інтернету. Повтор того самого повідомлення впізнаємо за його ID. */
const CONSENT_SHEET = 'Згоди';
const CONSENT_HEADER = ['Час', 'Ключ', 'Учень', 'Клас', 'Версія політики', 'Що підтверджено'];
const BUG_SHEET = 'Помилки в завданнях';
const BUG_HEADER = ['ID', 'Час', 'Ключ', 'Учень', 'Код завдання', 'Тема', 'Завдання №', 'Запитання', 'Правильна відповідь на сайті', 'Відповідь учня', 'Що не так', 'Коментар учня', 'Стан'];
const BUG_OPEN_MAX = 30; // скільки нерозглянутих повідомлень приймаємо від одного учня

function saveBugs_(list, p, display) {
  if (!Array.isArray(list) || !list.length) return [];
  const sh = simpleSheet_(BUG_SHEET, BUG_HEADER), rows = rows_(sh, BUG_HEADER.length), known = {}, done = [], add = [];
  let open = 0;
  rows.forEach(r => { known[String(r[0])] = true; if (String(r[2]) === p.key && !r[12]) open++; });
  list.slice(0, 20).forEach(b => {
    if (!b || !b.id) return;
    const id = 'b' + String(b.id).replace(/[^A-Za-z0-9]/g, '').slice(0, 40);
    done.push(b.id); // прийнято, повторено чи понад межу — сайт більше його не надсилатиме
    if (known[id] || open >= BUG_OPEN_MAX) return;
    known[id] = true; open++;
    add.push([id, b.at ? new Date(Number(b.at)) : new Date(), p.key, display, txt_(b.task, 80), txt_(b.topic, 160), Number(b.n) || '', txt_(b.q, 700), txt_(b.right, 500), txt_(b.ans, 500), txt_(b.why, 80), txt_(b.text, 600), '']);
  });
  if (add.length) sh.getRange(sh.getLastRow() + 1, 1, add.length, BUG_HEADER.length).setValues(add);
  return done;
}

/** Останні 400 повідомлень. Стан: порожньо — нове, «виправлено», «помилки немає». */
function bugsForAdmin_() {
  return rows_(simpleSheet_(BUG_SHEET, BUG_HEADER), BUG_HEADER.length).filter(r => r[0]).slice(-400).map(r => ({
    id: String(r[0]), at: iso_(r[1]), key: String(r[2]), name: String(r[3]), task: String(r[4]), topic: String(r[5]), n: Number(r[6]) || 0,
    q: String(r[7]), right: String(r[8]), ans: String(r[9]), why: String(r[10]), text: String(r[11]), state: String(r[12] || '') }));
}

function adminBugState_(d) {
  const st = ['', 'виправлено', 'помилки немає'].indexOf(String(d.state || '')) >= 0 ? String(d.state || '') : '';
  const sh = simpleSheet_(BUG_SHEET, BUG_HEADER), rows = rows_(sh, 1), want = {};
  (d.ids || []).slice(0, 200).forEach(id => { want[String(id)] = true; });
  let n = 0;
  rows.forEach((r, i) => { if (want[String(r[0])]) { sh.getRange(i + 2, 13).setValue(st); n++; } });
  return n ? { ok: true, n } : { ok: false, error: 'not_found' };
}

/* ═════════════════════════ Аналіз завдання: хто й що відповів ═════════════════════════
   Рядки журналу «Спроби» для одного завдання теми (d.topic — код теми, d.n — номер від 1), найновіші спершу. */
const TASK_ROWS_MAX = 400;
function adminTask_(d) {
  const id = String(d.topic || ''), n = Number(d.n) || 0;
  const t = TOPICS.find(x => x[0] === id), z = ZNO_TOPICS.find(x => x[0] === id);
  const title = t ? t[1] : z ? 'ЗНО ' + z[1] : '';
  if (!title || !n) return { ok: false, error: 'not_found' };
  const ls = logSheet_(), last = ls.getLastRow();
  if (last < 2) return { ok: true, rows: [], more: false };
  const head = ls.getRange(2, 2, last - 1, 5).getValues(), hit = [];
  let total = 0;
  for (let i = head.length - 1; i >= 0; i--) {
    if (String(head[i][1]) !== title || Number(head[i][3]) !== n) continue;
    total++;
    if (hit.length < TASK_ROWS_MAX) hit.push(i + 2);
  }
  if (!hit.length) return { ok: true, rows: [], more: false };
  // Рядки одного завдання розкидані по журналу, тож читаємо частинами навколо них, а не весь проміжок.
  const asc = hit.slice().reverse(), cols = Math.min(11, ls.getMaxColumns()), byRow = {};
  for (let i = 0; i < asc.length;) {
    let j = i;
    while (j + 1 < asc.length && asc[j + 1] - asc[j] <= 1500) j++;
    ls.getRange(asc[i], 1, asc[j] - asc[i] + 1, cols).getValues().forEach((v, k) => { byRow[asc[i] + k] = v; });
    i = j + 1;
  }
  return { ok: true, more: total > hit.length, rows: hit.map(rn => {
    const v = byRow[rn];
    return [iso_(v[0]), String(v[1]), Number(v[3]) || 1, String(v[5]), String(v[6]).indexOf('✓') >= 0 ? 1 : 0, String(v[7]).slice(0, 500), String(v[8]).slice(0, 300), String(v[9]).slice(0, 300), cols >= 11 && v[10] !== '' ? Number(v[10]) : null];
  }) };
}
