/* ============================================================
   اقرأ — js/app.js
   كل المنطق هنا، بدون أي مكتبات خارجية.
   ============================================================ */
"use strict";

// ---------- Storage ----------
const storage = {
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* التخزين غير متاح (وضع خاص أو مساحة ممتلئة): نكمل بدون حفظ */
    }
  }
};

// ---------- Elements ----------
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("overlay");
const surahList = document.getElementById("surahList");
const surahSearch = document.getElementById("surahSearch");
const home = document.getElementById("home");
const reader = document.getElementById("reader");
const title = document.getElementById("title");
const scrollInfo = document.getElementById("scrollInfo");
const juzBar = document.getElementById("juz-bar");
const hizbBar = document.getElementById("hizb-bar");
const tasbeehContainer = document.getElementById("tasbeeh-container");
const bmCircle = document.getElementById("bookmarkCircle");
const bmSurah = document.getElementById("bmSurah");
const bmAyah = document.getElementById("bmAyah");
const ramadanPlan = document.getElementById("ramadanPlan");
const khatmaCountEl = document.getElementById("khatmaCount");
const khatmaBar = document.getElementById("khatmaProgressBar");
const khatmaPercentEl = document.getElementById("khatmaPercent");
const welcomeModal = document.getElementById("welcomeModal");
const closeWelcome = document.getElementById("closeWelcome");
const menuBtn = document.getElementById("menuBtn");
const themeBtn = document.getElementById("themeBtn");
const homeBtn = document.getElementById("homeBtn");
const fontUpBtn = document.getElementById("fontUpBtn");
const fontDownBtn = document.getElementById("fontDownBtn");

// ---------- Surahs ----------
const allSurahs=[ "الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام","الأعراف","الأنفال","التوبة",
"يونس","هود","يوسف","الرعد","إبراهيم","الحجر","النحل","الإسراء","الكهف","مريم","طه",
"الأنبياء","الحج","المؤمنون","النور","الفرقان","الشعراء","النمل","القصص","العنكبوت","الروم",
"لقمان","السجدة","الأحزاب","سبأ","فاطر","يس","الصافات","ص","الزمر","غافر","فصلت","الشورى",
"الزخرف","الدخان","الجاثية","الأحقاف","محمد","الفتح","الحجرات","ق","الذاريات","الطور","النجم",
"القمر","الرحمن","الواقعة","الحديد","المجادلة","الحشر","الممتحنة","الصف","الجمعة","المنافقون",
"التغابن","الطلاق","التحريم","الملك","القلم","الحاقة","المعارج","نوح","الجن","المزمل","المدثر",
"القيامة","الإنسان","المرسلات","النبأ","النازعات","عبس","التكوير","الإنفطار","المطففين","الإنشقاق",
"البروج","الطارق","الأعلى","الغاشية","الفجر","البلد","الشمس","الليل","الضحى","الشرح","التين",
"العلق","القدر","البينة","الزلزلة","العاديات","القارعة","التكاثر","العصر","الهمزة","الفيل",
"قريش","الماعون","الكوثر","الكافرون","النصر","المسد","الإخلاص","الفلق","الناس"];

// ---------- Constants & state ----------
const KHATMA_DAYS = 15;
const JUZZ_PER_DAY = 2;
const THEMES = ["default", "light", "green"];
const MIN_FONT = 12;
const MAX_FONT = 40;
const DEFAULT_FONT = 22;

let ayahFontSize = clampFont(storage.get("ayahFontSize", DEFAULT_FONT));
let currentAudio = null;
let lastActiveAyah = null;
let lastView = { type: "home" };
let saveScrollTimer = null;

// ---------- Font size ----------
function clampFont(size) {
  const n = Number(size);
  if (!Number.isFinite(n)) return DEFAULT_FONT;
  return Math.min(MAX_FONT, Math.max(MIN_FONT, Math.round(n)));
}

function applyFontSize() {
  document.documentElement.style.setProperty("--ayah-font", ayahFontSize + "px");
}

function changeFontSize(delta) {
  ayahFontSize = clampFont(ayahFontSize + delta);
  applyFontSize();
  storage.set("ayahFontSize", ayahFontSize);
}

// ---------- Theme ----------
function applyTheme(theme) {
  document.body.classList.remove("light", "green");
  if (theme === "light") document.body.classList.add("light");
  else if (theme === "green") document.body.classList.add("green");
}

// تعديل الثيم ليعمل على الثلاث أوضاع
function toggleTheme() {
  const current = storage.get("theme", "default");
  const index = THEMES.indexOf(current);
  const next = THEMES[(index + 1) % THEMES.length];
  applyTheme(next);
  storage.set("theme", next);
}

// ---------- Menu ----------
function toggleMenu(force) {
  const open = typeof force === "boolean" ? force : !sidebar.classList.contains("open");
  sidebar.classList.toggle("open", open);
  overlay.classList.toggle("show", open);
  menuBtn.setAttribute("aria-expanded", String(open));
  if (!open) menuBtn.focus({ preventScroll: true });
}

// ---------- Last view (position memory) ----------
function setView(view) {
  lastView = view;
  storage.set("lastView", view);
}

// الصفحة كلها هي التي تُمرَّر، لذا نحفظ موضع النافذة
function scheduleSaveScroll() {
  if (saveScrollTimer) clearTimeout(saveScrollTimer);
  saveScrollTimer = setTimeout(() => {
    if (lastView.type === "surah" || lastView.type === "khatma") {
      lastView.scroll = Math.round(window.scrollY);
      storage.set("lastView", lastView);
    }
  }, 250);
}

// ---------- Sidebar ----------
function renderSurahList(filter = "") {
  surahList.innerHTML = "";
  allSurahs.forEach((name, id) => {
    if (!name.includes(filter)) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "surah-item";
    btn.textContent = (id + 1) + " - " + name;
    btn.addEventListener("click", () => {
      loadSurah(id + 1, name);
      toggleMenu(false);
    });
    surahList.appendChild(btn);
  });
}

// ---------- Bookmark ----------
function saveBookmark(surah, verse) {
  storage.set("bookmark", { surah, verse });
  bmSurah.textContent = surah;
  bmAyah.textContent = verse;
}

function loadBookmark() {
  const bm = storage.get("bookmark", null);
  if (bm) {
    bmSurah.textContent = bm.surah;
    bmAyah.textContent = bm.verse;
  }
}

async function goToBookmark() {
  const bm = storage.get("bookmark", null);
  if (!bm) { alert("لا يوجد آية محفوظة"); return; }
  const surahId = allSurahs.indexOf(bm.surah) + 1;
  if (!surahId) { alert("لا يوجد آية محفوظة"); return; }
  await loadSurah(surahId, bm.surah);
  const target = [...document.querySelectorAll(".ayah-number")]
    .find((n) => n.textContent == bm.verse);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "center" });
    target.classList.add("highlight-audio");
    setTimeout(() => target.classList.remove("highlight-audio"), 2000);
  }
}

// ---------- Home ----------
function showHome() {
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  reader.hidden = true;
  home.hidden = false;
  title.textContent = "📖 اقرأ";
  scrollInfo.hidden = true;
  tasbeehContainer.hidden = false;
  juzBar.textContent = "-";
  hizbBar.textContent = "-";
  window.scrollTo(0, 0);
  setView({ type: "home" });
  updateKhatmaUI();
}

// ---------- Tasbeeh ----------
const tasbeehs = [
  { id: "c1", text: "سبحان الله" },
  { id: "c2", text: "الحمد لله" },
  { id: "c3", text: "الله أكبر" },
  { id: "c4", text: "لا إله إلا الله" },
  { id: "c5", text: "أشهد أن لا إله إلا الله" },
  { id: "c6", text: "لا حول ولا قوة إلا بالله" }
];

const RING_LENGTH = 471;

function ringOffset(count) {
  return RING_LENGTH - ((count % 33) / 33) * RING_LENGTH;
}

function initTasbeeh() {
  tasbeehContainer.innerHTML = "";
  tasbeehs.forEach((t) => {
    const box = document.createElement("button");
    box.type = "button";
    box.className = "circle-box";
    box.id = t.id + "-circle";
    box.innerHTML = `
      <svg class="circle-svg" viewBox="0 0 160 160" aria-hidden="true">
        <circle class="circle-bg" cx="80" cy="80" r="75"/>
        <circle class="circle-progress" id="${t.id}-progress" cx="80" cy="80" r="75"/>
      </svg>
      <span class="circle-number" id="${t.id}">0</span>
      <span class="circle-text"></span>
    `;
    box.querySelector(".circle-text").textContent = t.text;
    tasbeehContainer.appendChild(box);

    const numEl = document.getElementById(t.id);
    const ring = document.getElementById(t.id + "-progress");

    const savedCount = storage.get("tasbeeh-" + t.id, 0);
    numEl.textContent = savedCount;
    ring.style.setProperty("--dash", ringOffset(savedCount));

    let longPressTimer = null;
    let pressFired = false;

    const startLongPress = () => {
      pressFired = false;
      longPressTimer = setTimeout(() => {
        pressFired = true;
        numEl.textContent = 0;
        ring.style.setProperty("--dash", RING_LENGTH);
        storage.set("tasbeeh-" + t.id, 0);
      }, 800);
    };
    const cancelLongPress = () => { clearTimeout(longPressTimer); };

    box.addEventListener("pointerdown", startLongPress);
    box.addEventListener("pointerup", cancelLongPress);
    box.addEventListener("pointerleave", cancelLongPress);
    box.addEventListener("pointercancel", cancelLongPress);
    box.addEventListener("contextmenu", (e) => e.preventDefault());

    box.addEventListener("click", () => {
      if (pressFired) { pressFired = false; return; }
      const val = +numEl.textContent + 1;
      numEl.textContent = val;
      ring.style.setProperty("--dash", ringOffset(val));
      storage.set("tasbeeh-" + t.id, val);
    });
  });
}

// ---------- Ayah building blocks ----------
function createJuzObserver() {
  return new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        juzBar.textContent = e.target.dataset.juz;
        hizbBar.textContent = e.target.dataset.hizb;
      }
    });
  }, { root: reader, rootMargin: "-50% 0px -50% 0px", threshold: 0 });
}

function buildAyah(verse, surahName) {
  const a = document.createElement("div");
  a.className = "ayah";
  a.dataset.juz = verse.juz_number;
  a.dataset.hizb = verse.hizb_number;

  const txt = document.createElement("span");
  txt.className = "ayah-text";
  txt.textContent = verse.text_uthmani;

  const num = document.createElement("button");
  num.type = "button";
  num.className = "ayah-number";
  num.textContent = verse.verse_number;
  num.setAttribute("aria-label", "الآية " + verse.verse_number);

  let longPressTimer = null;
  let pressFired = false;

  const playAyah = () => {
    if (currentAudio) { currentAudio.pause(); currentAudio = null; }
    if (lastActiveAyah) {
      lastActiveAyah.classList.remove("active");
      lastActiveAyah.parentElement.classList.remove("active-voice");
    }
    if (lastActiveAyah === num) { lastActiveAyah = null; return; }
    currentAudio = new Audio(`https://cdn.islamic.network/quran/audio/128/ar.alafasy/${verse.id}.mp3`);
    currentAudio.play().catch(() => {});
    num.classList.add("active");
    a.classList.add("active-voice");
    lastActiveAyah = num;
  };

  // حفظ العلامة عند الضغط الطويل
  const startLongPress = () => {
    pressFired = false;
    longPressTimer = setTimeout(() => {
      pressFired = true;
      saveBookmark(surahName, verse.verse_number);
      document.querySelectorAll(".ayah-number.bookmark").forEach((n) => n.classList.remove("bookmark"));
      num.classList.add("bookmark");
    }, 800);
  };
  const cancelLongPress = () => { clearTimeout(longPressTimer); };

  num.addEventListener("pointerdown", startLongPress);
  num.addEventListener("pointerup", cancelLongPress);
  num.addEventListener("pointerleave", cancelLongPress);
  num.addEventListener("pointercancel", cancelLongPress);
  num.addEventListener("contextmenu", (e) => e.preventDefault());

  // تشغيل الصوت عند النقر
  num.addEventListener("click", () => {
    if (pressFired) { pressFired = false; return; }
    playAyah();
  });

  a.append(txt, num);
  return a;
}

function renderStatus(text) {
  reader.innerHTML = "";
  const div = document.createElement("div");
  div.className = "status";
  div.textContent = text;
  reader.appendChild(div);
}

function renderLoadError(retry) {
  reader.innerHTML = "";
  scrollInfo.hidden = true;
  const div = document.createElement("div");
  div.className = "status";
  div.textContent = "تعذر التحميل. تأكد من الاتصال بالإنترنت ثم أعد المحاولة.";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "btn-day";
  btn.textContent = "إعادة المحاولة";
  btn.addEventListener("click", retry);
  div.appendChild(btn);
  reader.appendChild(div);
}

// ---------- Load Surah ----------
async function loadSurah(id, name) {
  if (currentAudio) { currentAudio.pause(); currentAudio = null; }
  home.hidden = true;
  reader.hidden = false;
  title.textContent = name;
  tasbeehContainer.hidden = true;
  scrollInfo.hidden = true;
  juzBar.textContent = "-";
  hizbBar.textContent = "-";
  window.scrollTo(0, 0);
  renderStatus("جاري التحميل...");
  setView({ type: "surah", surahId: id, scroll: 0 });

  let data;
  try {
    const res = await fetch(`https://api.quran.com/api/v4/verses/by_chapter/${id}?fields=text_uthmani,juz_number,hizb_number,verse_number&per_page=400`);
    if (!res.ok) throw new Error("HTTP " + res.status);
    data = await res.json();
  } catch (err) {
    renderLoadError(() => loadSurah(id, name));
    return;
  }

  reader.innerHTML = "";

  if (name !== "التوبة") {
    const basmalaDiv = document.createElement("div");
    basmalaDiv.id = "basmala";
    basmalaDiv.textContent = "بسم الله الرحمن الرحيم";
    reader.appendChild(basmalaDiv);
  }

  const observer = createJuzObserver();

  data.verses.forEach((v, index) => {
    const a = buildAyah(v, name);
    reader.appendChild(a);
    observer.observe(a);

    if (index === data.verses.length - 1 && id < allSurahs.length) {
      const arrow = document.createElement("button");
      arrow.type = "button";
      arrow.className = "next-surah-arrow";
      arrow.textContent = "⬇";
      arrow.setAttribute("aria-label", "السورة التالية");
      arrow.addEventListener("click", () => loadSurah(id + 1, allSurahs[id]));
      a.appendChild(arrow);
    }
  });

  const firstAyah = reader.querySelector(".ayah");
  if (firstAyah) {
    juzBar.textContent = firstAyah.dataset.juz;
    hizbBar.textContent = firstAyah.dataset.hizb;
    scrollInfo.hidden = false;
  }
}

// ===============================
// 🌙 نظام ختمة 15 يوم (مرتبط بالأجزاء)
// ===============================

function applyDayButtonState(btn, done) {
  btn.textContent = done ? "تم الحمد لله ✅" : "اكمل اليوم";
  btn.classList.toggle("is-done", done);
  btn.setAttribute("aria-pressed", String(done));
}

function updateKhatmaUI() {
  const completed = storage.get("ramadanCompleted", []);
  const khatmaCount = storage.get("khatmaCount", 0);

  khatmaCountEl.textContent = khatmaCount;

  const percent = Math.floor((completed.length / KHATMA_DAYS) * 100);
  khatmaBar.style.setProperty("--pct", percent + "%");
  khatmaPercentEl.textContent = percent + "%";

  [...ramadanPlan.children].forEach((box, index) => {
    const done = completed.includes(index + 1);
    box.classList.toggle("completed", done);
    box.setAttribute("aria-pressed", String(done));
  });
}

function initRamadanPlan() {
  if (!ramadanPlan) return;

  ramadanPlan.innerHTML = "";

  const completed = storage.get("ramadanCompleted", []);

  for (let i = 1; i <= KHATMA_DAYS; i++) {
    const startJuz = ((i - 1) * JUZZ_PER_DAY) + 1;
    const endJuz = startJuz + 1;

    const box = document.createElement("button");
    box.type = "button";
    box.className = "ramadan-day";
    if (completed.includes(i)) box.classList.add("completed");
    box.setAttribute("aria-pressed", String(completed.includes(i)));

    box.innerHTML = `
      اليوم ${i}<br>
      <small>جزء ${startJuz} - ${endJuz}</small>
    `;

    // عند الضغط على اليوم، تحميل ختمة اليوم
    box.addEventListener("click", () => loadKhatmaDay(i, startJuz, endJuz));

    ramadanPlan.appendChild(box);
  }

  updateKhatmaUI();
}

async function fetchVersesByJuz(juz) {
  const res = await fetch(`https://api.quran.com/api/v4/verses/by_juz/${juz}?fields=text_uthmani,juz_number,hizb_number,verse_number,chapter_id&per_page=300`);
  if (!res.ok) throw new Error("HTTP " + res.status);
  return res.json();
}

async function loadKhatmaDay(day, startJuz, endJuz) {
  home.hidden = true;
  reader.hidden = false;
  title.textContent = `  ختمة رمضان - اليوم ${day}`;
  tasbeehContainer.hidden = true;
  scrollInfo.hidden = true;
  juzBar.textContent = "-";
  hizbBar.textContent = "-";
  window.scrollTo(0, 0);
  renderStatus("جاري تحميل الجزء...");
  setView({ type: "khatma", day: day, startJuz: startJuz, endJuz: endJuz, scroll: 0 });

  if (currentAudio) { currentAudio.pause(); currentAudio = null; }

  let allVerses = [];

  // جلب الجزئين
  try {
    const [d1, d2] = await Promise.all([
      fetchVersesByJuz(startJuz),
      fetchVersesByJuz(endJuz)
    ]);
    allVerses = d1.verses.concat(d2.verses);
  } catch (err) {
    renderLoadError(() => loadKhatmaDay(day, startJuz, endJuz));
    return;
  }

  // ترتيب حسب السورة ثم الآية
  allVerses.sort((a, b) => {
    if (a.chapter_id !== b.chapter_id) return a.chapter_id - b.chapter_id;
    return a.verse_number - b.verse_number;
  });

  reader.innerHTML = "";

  let currentSurah = null;
  const observer = createJuzObserver();
  const completedDays = storage.get("ramadanCompleted", []);

  allVerses.forEach((v, index) => {
    const surahName = allSurahs[v.chapter_id - 1];

    // شريط اسم السورة
    if (currentSurah !== v.chapter_id) {
      currentSurah = v.chapter_id;
      const surahDiv = document.createElement("div");
      surahDiv.className = "surah-divider";
      surahDiv.textContent = `سورة ${surahName}`;
      reader.appendChild(surahDiv);
    }

    const a = buildAyah(v, surahName);
    reader.appendChild(a);
    observer.observe(a);

    // آخر آية في اليوم: إضافة أزرار إتمام/إلغاء اليوم
    if (index === allVerses.length - 1) {
      const btnContainer = document.createElement("div");
      btnContainer.className = "day-actions";

      const completeBtn = document.createElement("button");
      completeBtn.type = "button";
      completeBtn.className = "btn-day";
      applyDayButtonState(completeBtn, completedDays.includes(day));

      // عند الضغط على الزر يعكس حالة اليوم
      completeBtn.addEventListener("click", () => {
        let completed = storage.get("ramadanCompleted", []);
        if (completed.includes(day)) {
          // إزالة اليوم
          completed = completed.filter((d) => d !== day);
        } else {
          // إضافة اليوم
          completed.push(day);
        }
        storage.set("ramadanCompleted", completed);

        applyDayButtonState(completeBtn, completed.includes(day));
        // تحديث عداد الختمة
        updateKhatmaUI();
      });

      btnContainer.appendChild(completeBtn);
      reader.appendChild(btnContainer);
    }
  });

  scrollInfo.hidden = false;
}

// غير مستدعاة (كما في الأصل)
function finishKhatmaDay(day) {
  let completed = storage.get("ramadanCompleted", []);

  if (!completed.includes(day)) {
    completed.push(day);
    storage.set("ramadanCompleted", completed);
  }

  if (completed.length === KHATMA_DAYS) {
    let khatmaCount = storage.get("khatmaCount", 0);
    khatmaCount++;

    storage.set("khatmaCount", khatmaCount);
    storage.set("ramadanCompleted", []);

    alert("🎉 ما شاء الله! أتممت ختمة كاملة 🎉");
  }

  showHome();
  initRamadanPlan();
}

// ---------- Welcome Modal ----------
function initWelcome() {
  if (!storage.get("visited", false)) {
    welcomeModal.classList.add("is-open");
    welcomeModal.setAttribute("aria-hidden", "false");
    closeWelcome.focus({ preventScroll: true });
  }

  closeWelcome.addEventListener("click", () => {
    welcomeModal.classList.remove("is-open");
    welcomeModal.setAttribute("aria-hidden", "true");
    storage.set("visited", true); // حفظ أن المستخدم شاهد الرسالة
    menuBtn.focus({ preventScroll: true });
  });
}

// ---------- Restore where he stopped ----------
function restoreLastView() {
  const view = storage.get("lastView", null);

  if (!view || !view.type) { showHome(); return; }

  if (view.type === "surah" && view.surahId >= 1 && view.surahId <= allSurahs.length) {
    const id = view.surahId;
    loadSurah(id, allSurahs[id - 1]).then(() => {
      if (view.scroll) window.scrollTo(0, view.scroll);
    });
    return;
  }

  if (view.type === "khatma" && view.day >= 1 && view.day <= KHATMA_DAYS) {
    const day = view.day;
    const startJuz = view.startJuz || ((day - 1) * JUZZ_PER_DAY) + 1;
    const endJuz = view.endJuz || startJuz + 1;
    loadKhatmaDay(day, startJuz, endJuz).then(() => {
      if (view.scroll) window.scrollTo(0, view.scroll);
    });
    return;
  }

  showHome();
}

// ---------- Wire up ----------
menuBtn.addEventListener("click", () => toggleMenu());
themeBtn.addEventListener("click", toggleTheme);
homeBtn.addEventListener("click", showHome);
fontUpBtn.addEventListener("click", () => changeFontSize(2));
fontDownBtn.addEventListener("click", () => changeFontSize(-2));
bmCircle.addEventListener("click", goToBookmark);
overlay.addEventListener("click", () => toggleMenu(false));
surahSearch.addEventListener("input", (e) => renderSurahList(e.target.value));
window.addEventListener("scroll", scheduleSaveScroll, { passive: true });

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && sidebar.classList.contains("open")) toggleMenu(false);
});

// ---------- Init ----------
function init() {
  applyTheme(storage.get("theme", "default"));
  applyFontSize();
  initTasbeeh();
  loadBookmark();
  initRamadanPlan();
  renderSurahList();
  initWelcome();
  restoreLastView();
}

init();
