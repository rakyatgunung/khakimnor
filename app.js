// ==================== DAFTAR MASTER (SESUAI TextData.kt) ====================
const BIDANG_LIST = ["Umum", "Pekerjaan", "Norskprøven"];

const TEMA_UMUM = [
  "Perkenalan Diri (Presentasjon)",
  "Salam (Hilsener)",
  "Keluarga (Familie)",
  "Hal yang Disukai (Favoritter)",
  "Kehidupan Sehari-hari (Hverdagsliv)",
  "Waktu (Tid)",
  "Hari dan Tanggal (Dager og Datoer)",
  "Hobi (Hobbyer)",
  "Cuaca (Vær)",
  "Perasaan dan Kondisi (Følelser og Tilstand)",
  "Makanan (Mat)",
  "Restoran (Restaurant)",
  "Rapat (Møte)",
  "Belanja (Handling)",
  "Toko Kelontong (Dagligvare)",
  "Memasak (Matlaging)",
  "Rumah dan Kamar (Hus og Rom)",
  "Bersama Keluarga (Sammen med Familien)",
  "Teman (Venner)",
  "Obrolan Hobi (Hobbysamtale)",
  "Rencana Liburan (Ferieplaner)",
  "Kendaraan (Kjøretøy)",
  "Stasiun (Stasjon)",
  "Menanyakan Jalan (Veibeskrivelse)",
  "Pemanduan Tempat (Stedsveiledning)",
  "Lalu Lintas dan Kereta (Trafikk og Tog)",
  "Perjalanan (Reise)",
  "Hotel (Hotell)",
  "Bandara (Flyplass)",
  "Rumah Sakit (Sykehus)",
  "Apotek (Apotek)",
  "Sekolah dan Belajar (Skole og Læring)",
  "Pertanyaan dan Konfirmasi (Spørsmål og Bekreftelse)",
  "Laporan dan Kontak (Rapport og Kontakt)",
  "Bahaya (Fare)",
  "Masalah Kunci (Nøkkelproblem)",
  "Telepon (Telefon)",
  "Reservasi (Reservasjon)",
  "Permintaan (Forespørsel)",
  "Penolakan dan Permintaan Maaf (Avslag og Unnskyldning)",
  "Perasaan dan Pendapat (Følelser og Meninger)",
  "Penjelasan (Forklaring)",
  "Penanganan Masalah (Problemløsning)",
];

const TEMA_PEKERJAAN = [
  "Pertanian (Landbruk)",
  "Perikanan dan Kelautan (Fiskeri)",
  "Kehutanan (Skogbruk)",
  "Konstruksi (Konstruksjon)",
  "Manufaktur (Produksjon)",
  "Industri Otomotif (Bilindustri)",
  "Industri Makanan dan Minuman (Næringsmiddelindustri)",
  "Restoran dan Kuliner (Restaurant og Kulinarisk)",
  "Hotel dan Pariwisata (Hotell og Reiseliv)",
  "Logistik dan Pergudangan (Logistikk og Lager)",
  "Transportasi (Transport)",
  "Perawatan Lansia dan Caregiving (Eldreomsorg)",
  "Pekerjaan (Arbeid)",
  "Tempat Kerja (Arbeidsplass)",
  "Rekan Kerja (Kollega)",
  "Atasan (Sjef)",
  "Instruksi Kerja (Arbeidsinstruks)",
  "Keselamatan (Sikkerhet)",
  "Wawancara Kerja (Jobbintervju)",
  "Percakapan Kerja Praktis (Praktisk Arbeidssamtale)",
];

const TEMA_NORSKPROVE = [
  "Norskprøven A1",
  "Norskprøven A2",
  "Norskprøven B1",
  "Norskprøven B2",
  "Norskprøven C1",
  "Norskprøven C2",
];

const JENIS_LIST = ["Kosa Kata", "Contoh Kalimat"];
const LOOP_OPTIONS = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50];
const SPEED_OPTIONS = [0.5, 0.6, 0.7, 0.8, 0.9, 1.0, 2.0];

// ==================== STATE APLIKASI ====================
const state = {
  isDarkMode: true,
  meta: null,
  selectedBidang: "",
  selectedTema: "",
  selectedJenis: "",
  items: [], // Array of [norwegian, indonesian]
  currentIndex: 0,
  isPlaying: false,
  isWaitingNext: false,
  sessionId: 0,
  nextResolver: null,
  sleepResolver: null,
  audioAbort: null,
  wakeLock: null,
  voices: [],
  config: {
    loopEnabled: false,
    loopCount: 5,
    autoNextEnabled: true,
    randomOrder: false,
    speed: 1.0,
    ttsEngine: "online", // "online" (Norwegia asli via audio) | "browser" (Web Speech API)
    voiceNoURI: "",
    voiceIdURI: "",
  },
};

// Satu elemen Audio dipakai ulang agar diizinkan autoplay terus-menerus di Safari iOS & Chrome Android
const ttsAudio = new Audio();
ttsAudio.preload = "auto";
let audioUnlocked = false;
let activeUtterance = null;
let draftConfig = null;

// ==================== STORAGE ====================
function loadSavedPreferences() {
  try {
    const savedTheme = localStorage.getItem("khakimnor_theme");
    if (savedTheme === "light") state.isDarkMode = false;

    const savedCfg = localStorage.getItem("khakimnor_config");
    if (savedCfg) {
      const parsed = JSON.parse(savedCfg);
      Object.assign(state.config, parsed);
      if (state.config.ttsEngine !== "online" && state.config.ttsEngine !== "browser") {
        state.config.ttsEngine = "online";
      }
    }
  } catch (_) {}
}

function savePreferences() {
  try {
    localStorage.setItem("khakimnor_theme", state.isDarkMode ? "dark" : "light");
    localStorage.setItem("khakimnor_config", JSON.stringify(state.config));
  } catch (_) {}
}

// ==================== TEMA GELAP / TERANG ====================
function applyTheme() {
  const theme = state.isDarkMode ? "dark" : "light";
  document.documentElement.setAttribute("data-theme", theme);
  document
    .getElementById("meta-theme-color")
    .setAttribute("content", state.isDarkMode ? "#0D0D0D" : "#FFFFFF");
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.textContent = state.isDarkMode ? "☀️" : "🌙";
  });
}

function toggleTheme() {
  state.isDarkMode = !state.isDarkMode;
  applyTheme();
  savePreferences();
}

// ==================== NAVIGASI SCREEN ====================
function showScreen(screenId) {
  document.querySelectorAll(".screen").forEach((el) => el.classList.remove("active"));
  document.getElementById(screenId).classList.add("active");
}

// ==================== DATABASE LOADER ====================
async function loadDatabaseMeta() {
  try {
    const res = await fetch(`db/meta.json?v=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    state.meta = await res.json();
  } catch (err) {
    console.error("Gagal memuat db/meta.json:", err);
    state.meta = { counts: {}, totalItems: 0, totalFiles: 0 };
  }
}

function getBidangIcon(bidang) {
  if (bidang === "Umum") return "📚";
  if (bidang === "Pekerjaan") return "💼";
  if (bidang === "Norskprøven") return "🎓";
  return "📌";
}

function getTemaListForBidang(bidang) {
  let base = [];
  if (bidang === "Umum") base = [...TEMA_UMUM];
  else if (bidang === "Pekerjaan") base = [...TEMA_PEKERJAAN];
  else if (bidang === "Norskprøven") base = [...TEMA_NORSKPROVE];

  const fromDb = Object.keys(state.meta?.counts?.[bidang] || {});
  for (const t of fromDb) {
    if (!base.includes(t)) base.push(t);
  }
  return base;
}

function getCountForBidang(bidang) {
  const temaMap = state.meta?.counts?.[bidang];
  if (!temaMap) return 0;
  let total = 0;
  for (const tema of Object.values(temaMap)) {
    for (const jenis of Object.values(tema)) {
      total += jenis.count || 0;
    }
  }
  return total;
}

function getCountForTema(bidang, tema) {
  const jenisMap = state.meta?.counts?.[bidang]?.[tema];
  if (!jenisMap) return 0;
  return Object.values(jenisMap).reduce((sum, j) => sum + (j.count || 0), 0);
}

// ==================== RENDER BIDANG ====================
function renderBidangScreen() {
  const listEl = document.getElementById("bidang-list");
  const statsEl = document.getElementById("bidang-stats");

  const totalItems = state.meta?.totalItems || 0;
  const totalFiles = state.meta?.totalFiles || 0;
  statsEl.textContent =
    totalItems > 0
      ? `Terhubung ke ${totalFiles} database • ${totalItems.toLocaleString("id-ID")} entri`
      : "Belum ada database terbaca. Pastikan file .kt sudah diunggah ke folder data/.";

  const bidangSet = [...BIDANG_LIST];
  for (const b of Object.keys(state.meta?.counts || {})) {
    if (!bidangSet.includes(b)) bidangSet.push(b);
  }

  listEl.innerHTML = "";
  bidangSet.forEach((bidang) => {
    const count = getCountForBidang(bidang);
    const btn = document.createElement("button");
    btn.className = "nav-card";
    btn.innerHTML = `
      <span class="card-icon">${getBidangIcon(bidang)}</span>
      <div class="card-body">
        <div class="card-title large">${escapeHtml(bidang)}</div>
        <div class="card-meta">${count.toLocaleString("id-ID")} materi tersedia</div>
      </div>
      <span class="card-arrow">▶</span>
    `;
    btn.addEventListener("click", () => {
      state.selectedBidang = bidang;
      document.getElementById("tema-search").value = "";
      renderTemaScreen();
      showScreen("screen-tema");
    });
    listEl.appendChild(btn);
  });
}

// ==================== RENDER TEMA ====================
function renderTemaScreen(filterQuery = "") {
  const bidang = state.selectedBidang;
  document.getElementById("tema-header-title").textContent = `📖 ${bidang}`;
  const listEl = document.getElementById("tema-list");
  const temas = getTemaListForBidang(bidang);
  const q = filterQuery.trim().toLowerCase();

  listEl.innerHTML = "";
  temas
    .filter((t) => !q || t.toLowerCase().includes(q))
    .forEach((tema) => {
      const count = getCountForTema(bidang, tema);
      const btn = document.createElement("button");
      btn.className = "nav-card compact";
      btn.innerHTML = `
        <div class="card-body">
          <div class="card-title">${escapeHtml(tema)}</div>
          <div class="card-meta">${count > 0 ? count.toLocaleString("id-ID") + " item" : "Belum ada data"}</div>
        </div>
        <span class="card-arrow">▶</span>
      `;
      btn.addEventListener("click", () => {
        state.selectedTema = tema;
        renderJenisScreen();
        showScreen("screen-jenis");
      });
      listEl.appendChild(btn);
    });
}

// ==================== RENDER JENIS ====================
function renderJenisScreen() {
  const { selectedBidang: bidang, selectedTema: tema } = state;
  document.getElementById("jenis-header-title").textContent = `📝 ${tema}`;
  const listEl = document.getElementById("jenis-list");

  const jenisSet = [...JENIS_LIST];
  for (const j of Object.keys(state.meta?.counts?.[bidang]?.[tema] || {})) {
    if (!jenisSet.includes(j)) jenisSet.push(j);
  }

  listEl.innerHTML = "";
  jenisSet.forEach((jenis) => {
    const info = state.meta?.counts?.[bidang]?.[tema]?.[jenis];
    const count = info?.count || 0;
    const isEmpty = count === 0;

    const btn = document.createElement("button");
    btn.className = "nav-card";
    btn.disabled = isEmpty;
    const icon = jenis === "Kosa Kata" ? "📖" : jenis === "Contoh Kalimat" ? "💬" : "📌";
    btn.innerHTML = `
      <span class="card-icon">${icon}</span>
      <div class="card-body">
        <div class="card-title">${escapeHtml(jenis)}</div>
        <div class="card-meta">${isEmpty ? "Belum ada data" : count.toLocaleString("id-ID") + " item"}</div>
      </div>
      ${isEmpty ? "" : '<span class="card-arrow">▶</span>'}
    `;
    if (!isEmpty) {
      btn.addEventListener("click", () => openTtsScreen(jenis, info.file));
    }
    listEl.appendChild(btn);
  });
}

// ==================== OPEN TTS SCREEN ====================
async function openTtsScreen(jenis, filePath) {
  state.selectedJenis = jenis;
  document.getElementById("loading-status-text").textContent = "Menyiapkan materi";
  showScreen("screen-loading");

  try {
    const res = await fetch(`${filePath}?v=${Date.now()}`);
    if (!res.ok) throw new Error(`Gagal memuat ${filePath}`);
    state.items = await res.json();
  } catch (err) {
    alert("Gagal memuat data tema: " + err.message);
    showScreen("screen-jenis");
    return;
  }

  if (!state.items || state.items.length === 0) {
    alert("Data kosong.");
    showScreen("screen-jenis");
    return;
  }

  document.getElementById("tts-tema-title").textContent = state.selectedTema;
  document.getElementById("tts-jenis-title").textContent = state.selectedJenis;

  state.currentIndex = Math.floor(Math.random() * state.items.length);
  renderCurrentWord();
  setStatusText("Siap! Tekan Mulai");
  updateConfigStatusText();
  updateControlButtons();
  showScreen("screen-tts");
}

function renderCurrentWord() {
  const [norwegian, indonesian] = state.items[state.currentIndex];
  const noEl = document.getElementById("card-norwegian");
  const idEl = document.getElementById("card-indonesian");

  const len = norwegian.length;
  let fontSize = "28px";
  if (len <= 6) fontSize = "54px";
  else if (len <= 10) fontSize = "46px";
  else if (len <= 15) fontSize = "38px";
  else if (len <= 20) fontSize = "32px";

  noEl.style.fontSize = fontSize;
  noEl.textContent = norwegian;
  idEl.textContent = indonesian;
}

function setStatusText(text) {
  document.getElementById("tts-status-text").textContent = text;
}

function updateConfigStatusText() {
  const c = state.config;
  const engStr = c.ttsEngine === "online" ? "Suara: Online NO" : "Suara: HP";
  const loopStr = c.loopEnabled ? `Loop: ${c.loopCount}x` : "Loop: OFF";
  const autoStr = c.autoNextEnabled ? "Auto Next: ON" : "Auto Next: OFF";
  const orderStr = c.randomOrder ? "Acak" : "Urut";
  const speedStr = `${c.speed}x`;
  document.getElementById("tts-config-status").textContent =
    `${engStr} | ${loopStr} | ${autoStr} | ${orderStr} | ${speedStr}`;
}

function updateControlButtons() {
  document.getElementById("btn-start").disabled = state.isPlaying || state.items.length === 0;
  document.getElementById("btn-next").disabled =
    !(state.isPlaying && !state.config.autoNextEnabled && state.isWaitingNext);
  document.getElementById("btn-stop").disabled = !state.isPlaying;
  document.getElementById("btn-config").disabled = state.isPlaying;
}

// ==================== DETEKSI SUARA BROWSER ====================
function isNorwegianVoice(v) {
  const l = (v.lang || "").toLowerCase().replace("_", "-");
  const n = (v.name || "").toLowerCase();
  return (
    l === "nb" ||
    l === "no" ||
    l === "nn" ||
    l.startsWith("nb-") ||
    l.startsWith("no-") ||
    l.startsWith("nn-") ||
    n.includes("norwegian") ||
    n.includes("norsk") ||
    n.includes("bokmål") ||
    n.includes("bokmal")
  );
}

function isIndonesianVoice(v) {
  const l = (v.lang || "").toLowerCase().replace("_", "-");
  const n = (v.name || "").toLowerCase();
  return l === "id" || l.startsWith("id-") || n.includes("indonesian") || n.includes("indonesia");
}

function scoreVoice(v) {
  const name = (v.name || "").toLowerCase();
  const lang = (v.lang || "").toLowerCase().replace("_", "-");
  let s = 0;
  if (lang === "nb-no" || lang === "no-no") s += 15;
  if (name.includes("natural") || name.includes("online")) s += 50;
  if (name.includes("google")) s += 30;
  if (name.includes("microsoft")) s += 20;
  if (v.default) s += 5;
  return s;
}

function loadVoices() {
  if (!("speechSynthesis" in window)) return;
  const all = window.speechSynthesis.getVoices();
  if (!all || all.length === 0) return;

  state.voices = all;

  // Hanya otomatis pilih suara Norwegia jika benar-benar tersedia di perangkat
  const noMatches = all.filter(isNorwegianVoice).sort((a, b) => scoreVoice(b) - scoreVoice(a));
  if (state.config.voiceNoURI && !all.some((v) => v.voiceURI === state.config.voiceNoURI)) {
    state.config.voiceNoURI = "";
  }
  if (!state.config.voiceNoURI && noMatches.length > 0) {
    state.config.voiceNoURI = noMatches[0].voiceURI;
  }

  const idMatches = all.filter(isIndonesianVoice).sort((a, b) => scoreVoice(b) - scoreVoice(a));
  if (state.config.voiceIdURI && !all.some((v) => v.voiceURI === state.config.voiceIdURI)) {
    state.config.voiceIdURI = "";
  }
  if (!state.config.voiceIdURI && idMatches.length > 0) {
    state.config.voiceIdURI = idMatches[0].voiceURI;
  }
}

// ==================== MESIN TTS 1: ONLINE NORWEGIA ASLI ====================
async function unlockAudioElement() {
  if (audioUnlocked) return;
  try {
    // WAV hening 44 byte untuk membuka kunci autoplay di Safari iOS & Chrome Android
    ttsAudio.src =
      "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
    await ttsAudio.play();
    ttsAudio.pause();
    ttsAudio.currentTime = 0;
    audioUnlocked = true;
  } catch (_) {}
}

function splitTextForTTS(text, maxLen = 165) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const chunks = [];
  let remaining = clean;
  while (remaining.length > maxLen) {
    let cut = -1;
    // Prioritaskan potong di akhir kalimat atau koma
    for (const sep of [". ", "! ", "? ", "; ", ": ", ", ", " "]) {
      const idx = remaining.lastIndexOf(sep, maxLen);
      if (idx > maxLen * 0.4) {
        cut = idx + sep.length;
        break;
      }
    }
    if (cut === -1) cut = maxLen;
    chunks.push(remaining.slice(0, cut).trim());
    remaining = remaining.slice(cut).trim();
  }
  if (remaining) chunks.push(remaining);
  return chunks;
}

function playSingleAudioUrl(url, rate, mySession) {
  return new Promise((resolve) => {
    if (mySession !== state.sessionId) return resolve("aborted");

    let settled = false;
    const clampedRate = Math.min(2.0, Math.max(0.5, Number(rate) || 1.0));

    const cleanup = () => {
      ttsAudio.onended = null;
      ttsAudio.onerror = null;
      ttsAudio.onloadedmetadata = null;
      ttsAudio.onplay = null;
      if (state.audioAbort === abortFn) state.audioAbort = null;
    };

    const finish = (status) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      cleanup();
      resolve(status);
    };

    const abortFn = () => {
      try {
        ttsAudio.pause();
      } catch (_) {}
      finish("aborted");
    };

    const applyRate = () => {
      try {
        ttsAudio.playbackRate = clampedRate;
        ttsAudio.preservesPitch = true;
        ttsAudio.mozPreservesPitch = true;
        ttsAudio.webkitPreservesPitch = true;
      } catch (_) {}
    };

    state.audioAbort = abortFn;

    const timeoutId = setTimeout(() => {
      try {
        ttsAudio.pause();
      } catch (_) {}
      finish("error");
    }, 18000);

    ttsAudio.onloadedmetadata = applyRate;
    ttsAudio.onplay = applyRate;
    ttsAudio.onended = () => finish("ok");
    ttsAudio.onerror = () => finish("error");

    ttsAudio.src = url;
    applyRate();

    const playPromise = ttsAudio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => finish("error"));
    }
  });
}

async function speakOnlineAudio(text, langCode, rate, mySession) {
  if (!navigator.onLine) return false;
  const chunks = splitTextForTTS(text);
  if (chunks.length === 0) return true;

  for (const chunk of chunks) {
    if (mySession !== state.sessionId) return true;

    const encoded = encodeURIComponent(chunk);
    // Endpoint utama (tl=no untuk Norwegia Bokmål asli, tl=id untuk Indonesia)
    const primaryUrl = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=${langCode}&q=${encoded}`;
    let result = await playSingleAudioUrl(primaryUrl, rate, mySession);

    if (result === "aborted") return true;

    // Coba endpoint cadangan sekali jika gagal
    if (result === "error" && mySession === state.sessionId) {
      const altLang = langCode === "no" ? "nb" : langCode;
      const backupUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${altLang}&q=${encoded}`;
      result = await playSingleAudioUrl(backupUrl, rate, mySession);
      if (result === "aborted") return true;
      if (result === "error") return false;
    }
  }
  return true;
}

// ==================== MESIN TTS 2: BROWSER (OFFLINE / FALLBACK) ====================
async function speakWithBrowser(text, langType, voiceURI, rate, mySession) {
  if (mySession !== state.sessionId) return;
  if (!("speechSynthesis" in window)) return;

  // Jeda 60ms setelah cancel agar Chrome Android tidak mereset pilihan suara
  if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
    await interruptibleSleep(60, mySession);
    if (mySession !== state.sessionId) return;
  }

  return new Promise((resolve) => {
    if (mySession !== state.sessionId) return resolve();

    const utter = new SpeechSynthesisUtterance(text);
    activeUtterance = utter;

    let chosen = voiceURI ? state.voices.find((v) => v.voiceURI === voiceURI) : null;
    if (!chosen) {
      const pool = state.voices.filter(langType === "no" ? isNorwegianVoice : isIndonesianVoice);
      pool.sort((a, b) => scoreVoice(b) - scoreVoice(a));
      chosen = pool[0] || null;
    }

    if (chosen) {
      utter.voice = chosen;
      utter.lang = chosen.lang;
    } else {
      utter.lang = langType === "no" ? "nb-NO" : "id-ID";
    }

    utter.rate = Math.min(2.0, Math.max(0.5, Number(rate) || 1.0));
    utter.pitch = 1.0;

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      activeUtterance = null;
      resolve();
    };

    const maxWaitMs = Math.max(8000, (text.length * 180) / utter.rate + 5000);
    const timer = setTimeout(finish, maxWaitMs);

    utter.onend = finish;
    utter.onerror = finish;

    window.speechSynthesis.speak(utter);
  });
}

// ==================== FUNGSI BICARA TERPADU ====================
async function speakText(text, langType, cfg, mySession) {
  if (mySession !== state.sessionId) return;

  if (cfg.ttsEngine === "online") {
    const langCode = langType === "no" ? "no" : "id";
    const ok = await speakOnlineAudio(text, langCode, cfg.speed, mySession);
    if (ok || mySession !== state.sessionId) return;
    // Fallback otomatis ke suara browser jika offline / gagal memuat audio online
  }

  const voiceURI = langType === "no" ? cfg.voiceNoURI : cfg.voiceIdURI;
  await speakWithBrowser(text, langType, voiceURI, cfg.speed, mySession);
}

function interruptibleSleep(ms, mySession) {
  return new Promise((resolve) => {
    if (mySession !== state.sessionId) return resolve();
    const timer = setTimeout(() => {
      state.sleepResolver = null;
      resolve();
    }, ms);
    state.sleepResolver = () => {
      clearTimeout(timer);
      state.sleepResolver = null;
      resolve();
    };
  });
}

function waitForNextSignal(mySession) {
  return new Promise((resolve) => {
    if (mySession !== state.sessionId) return resolve();
    state.isWaitingNext = true;
    updateControlButtons();
    state.nextResolver = () => {
      state.isWaitingNext = false;
      state.nextResolver = null;
      updateControlButtons();
      resolve();
    };
  });
}

// ==================== WAKE LOCK ====================
async function requestWakeLock() {
  try {
    if ("wakeLock" in navigator) {
      state.wakeLock = await navigator.wakeLock.request("screen");
    }
  } catch (_) {}
}

function releaseWakeLock() {
  try {
    if (state.wakeLock) {
      state.wakeLock.release();
      state.wakeLock = null;
    }
  } catch (_) {}
}

// ==================== PLAYBACK LOOP ====================
async function startPlayback() {
  if (state.isPlaying || state.items.length === 0) return;

  // Buka kunci audio langsung dalam klik user (wajib untuk iPhone/Android)
  if (state.config.ttsEngine === "online") {
    await unlockAudioElement();
  }

  loadVoices();
  state.sessionId++;
  const mySession = state.sessionId;

  state.isPlaying = true;
  state.isWaitingNext = false;
  setStatusText("Mulai...");
  updateControlButtons();
  requestWakeLock();

  const total = state.items.length;
  const startIdx = state.currentIndex;

  let order = [];
  if (state.config.randomOrder) {
    order.push(startIdx);
    const rest = [];
    for (let i = 0; i < total; i++) {
      if (i !== startIdx) rest.push(i);
    }
    for (let i = rest.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [rest[i], rest[j]] = [rest[j], rest[i]];
    }
    order = order.concat(rest);
  } else {
    for (let i = startIdx; i < total; i++) order.push(i);
    for (let i = 0; i < startIdx; i++) order.push(i);
  }

  const loopsPerWord = state.config.loopEnabled ? state.config.loopCount : 1;

  try {
    for (let pos = 0; pos < order.length; pos++) {
      if (mySession !== state.sessionId) break;

      const idx = order[pos];
      state.currentIndex = idx;
      renderCurrentWord();

      const [norwegian, indonesian] = state.items[idx];

      for (let loopIdx = 0; loopIdx < loopsPerWord; loopIdx++) {
        if (mySession !== state.sessionId) break;

        setStatusText(`${pos + 1}/${order.length} • loop ${loopIdx + 1}/${loopsPerWord}`);

        // 1. Bacakan Bahasa Norwegia
        await speakText(norwegian, "no", state.config, mySession);
        if (mySession !== state.sessionId) break;

        // Jeda 1 detik
        await interruptibleSleep(1000, mySession);
        if (mySession !== state.sessionId) break;

        // 2. Bacakan Bahasa Indonesia
        await speakText(indonesian, "id", state.config, mySession);
        if (mySession !== state.sessionId) break;

        // Jeda antar loop
        if (loopIdx < loopsPerWord - 1) {
          await interruptibleSleep(1000, mySession);
        }
      }

      if (mySession !== state.sessionId) break;

      if (!state.config.autoNextEnabled && pos < order.length - 1) {
        setStatusText(`Menunggu Next... (${pos + 1}/${order.length})`);
        await waitForNextSignal(mySession);
      } else if (pos < order.length - 1) {
        await interruptibleSleep(600, mySession);
      }
    }

    if (mySession === state.sessionId) {
      setStatusText("Selesai!");
    }
  } finally {
    if (mySession === state.sessionId) {
      state.isPlaying = false;
      state.isWaitingNext = false;
      updateControlButtons();
      releaseWakeLock();
    }
  }
}

function stopAudioAndSpeech() {
  if (state.audioAbort) state.audioAbort();
  try {
    ttsAudio.pause();
  } catch (_) {}
  try {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  } catch (_) {}
}

function stopPlayback(statusMessage = "Dihentikan") {
  state.sessionId++;
  state.isPlaying = false;
  state.isWaitingNext = false;

  stopAudioAndSpeech();
  if (state.sleepResolver) state.sleepResolver();
  if (state.nextResolver) state.nextResolver();

  releaseWakeLock();
  setStatusText(statusMessage);
  updateControlButtons();
}

// ==================== MODAL KONFIGURASI ====================
function openConfigModal() {
  loadVoices();
  draftConfig = { ...state.config };
  renderConfigModal();
  document.getElementById("modal-config").classList.remove("hidden");
}

function closeConfigModal() {
  state.sessionId++;
  stopAudioAndSpeech();
  document.getElementById("modal-config").classList.add("hidden");
}

function renderConfigModal() {
  const loopCheck = document.getElementById("cfg-loop-enabled");
  const loopWrap = document.getElementById("cfg-loop-count-wrap");
  loopCheck.checked = draftConfig.loopEnabled;
  loopWrap.classList.toggle("hidden", !draftConfig.loopEnabled);

  const loopChips = document.getElementById("cfg-loop-chips");
  loopChips.innerHTML = "";
  LOOP_OPTIONS.forEach((cnt) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (draftConfig.loopCount === cnt ? " selected" : "");
    btn.textContent = `${cnt}x`;
    btn.addEventListener("click", () => {
      draftConfig.loopCount = cnt;
      renderConfigModal();
    });
    loopChips.appendChild(btn);
  });

  document.getElementById("cfg-autonext-enabled").checked = draftConfig.autoNextEnabled;
  document.getElementById("cfg-order-seq").classList.toggle("selected", !draftConfig.randomOrder);
  document.getElementById("cfg-order-rand").classList.toggle("selected", draftConfig.randomOrder);

  const speedChips = document.getElementById("cfg-speed-chips");
  speedChips.innerHTML = "";
  SPEED_OPTIONS.forEach((spd) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip" + (draftConfig.speed === spd ? " selected" : "");
    btn.textContent = `${spd}x`;
    btn.addEventListener("click", () => {
      draftConfig.speed = spd;
      renderConfigModal();
    });
    speedChips.appendChild(btn);
  });

  // Mesin suara
  const isOnline = draftConfig.ttsEngine === "online";
  document.getElementById("cfg-engine-online").classList.toggle("selected", isOnline);
  document.getElementById("cfg-engine-browser").classList.toggle("selected", !isOnline);

  const hintEl = document.getElementById("cfg-engine-hint");
  hintEl.textContent = isOnline
    ? "Menggunakan pelafalan Norwegia (Bokmål) asli di semua HP/PC. Otomatis beralih ke suara HP jika offline."
    : "Menggunakan paket suara bawaan perangkat (bisa dipakai tanpa internet jika paket bahasa Norwegia sudah terpasang).";

  const browserWrap = document.getElementById("cfg-browser-voices-wrap");
  browserWrap.classList.toggle("hidden", isOnline);

  if (!isOnline) {
    const hasNorwegian = state.voices.some(isNorwegianVoice);
    const warnEl = document.getElementById("cfg-voice-no-warning");
    if (!hasNorwegian) {
      warnEl.classList.remove("hidden");
      warnEl.textContent =
        "⚠️ Perangkat ini belum memiliki paket suara Norwegia (nb-NO). Gunakan mode 'Norwegia Asli (Online)' di atas, atau unduh bahasa Norwegia di Pengaturan HP → Text-to-Speech → Layanan Suara Google.";
    } else {
      warnEl.classList.add("hidden");
    }

    populateVoiceSelect("cfg-voice-no", isNorwegianVoice, draftConfig.voiceNoURI);
    populateVoiceSelect("cfg-voice-id", isIndonesianVoice, draftConfig.voiceIdURI);
  }
}

function populateVoiceSelect(selectId, matchFn, selectedURI) {
  const sel = document.getElementById(selectId);
  sel.innerHTML = "";

  const autoOpt = document.createElement("option");
  autoOpt.value = "";
  autoOpt.textContent = "Otomatis (Cari bahasa yang cocok)";
  if (!selectedURI) autoOpt.selected = true;
  sel.appendChild(autoOpt);

  const voices = state.voices;
  if (!voices.length) return;

  const matched = voices.filter(matchFn).sort((a, b) => scoreVoice(b) - scoreVoice(a));
  const others = voices.filter((v) => !matched.includes(v));

  const addOptions = (arr, label) => {
    if (!arr.length) return;
    const grp = document.createElement("optgroup");
    grp.label = label;
    arr.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.voiceURI;
      opt.textContent = `${v.name} (${v.lang})`;
      if (v.voiceURI === selectedURI) opt.selected = true;
      grp.appendChild(opt);
    });
    sel.appendChild(grp);
  };

  addOptions(matched, "Bahasa Cocok (Disarankan)");
  addOptions(others, "Suara Lainnya");
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==================== EVENT LISTENERS & INIT ====================
function bindEvents() {
  document.querySelectorAll(".theme-toggle").forEach((btn) => {
    btn.addEventListener("click", toggleTheme);
  });

  document.getElementById("btn-back-bidang").addEventListener("click", () => {
    showScreen("screen-bidang");
  });

  document.getElementById("btn-back-tema").addEventListener("click", () => {
    showScreen("screen-tema");
  });

  document.getElementById("btn-back-jenis").addEventListener("click", () => {
    stopPlayback("Siap! Tekan Mulai");
    showScreen("screen-jenis");
  });

  document.getElementById("tema-search").addEventListener("input", (e) => {
    renderTemaScreen(e.target.value);
  });

  document.getElementById("btn-start").addEventListener("click", startPlayback);

  document.getElementById("btn-next").addEventListener("click", () => {
    if (state.nextResolver) state.nextResolver();
  });

  document.getElementById("btn-stop").addEventListener("click", () => {
    stopPlayback("Dihentikan");
  });

  document.getElementById("btn-config").addEventListener("click", openConfigModal);

  // Modal events
  document.getElementById("cfg-loop-enabled").addEventListener("change", (e) => {
    draftConfig.loopEnabled = e.target.checked;
    document.getElementById("cfg-loop-count-wrap").classList.toggle("hidden", !draftConfig.loopEnabled);
  });

  document.getElementById("cfg-autonext-enabled").addEventListener("change", (e) => {
    draftConfig.autoNextEnabled = e.target.checked;
  });

  document.getElementById("cfg-order-seq").addEventListener("click", () => {
    draftConfig.randomOrder = false;
    renderConfigModal();
  });

  document.getElementById("cfg-order-rand").addEventListener("click", () => {
    draftConfig.randomOrder = true;
    renderConfigModal();
  });

  document.getElementById("cfg-engine-online").addEventListener("click", () => {
    draftConfig.ttsEngine = "online";
    renderConfigModal();
  });

  document.getElementById("cfg-engine-browser").addEventListener("click", () => {
    draftConfig.ttsEngine = "browser";
    renderConfigModal();
  });

  document.getElementById("cfg-voice-no").addEventListener("change", (e) => {
    draftConfig.voiceNoURI = e.target.value;
  });

  document.getElementById("cfg-voice-id").addEventListener("change", (e) => {
    draftConfig.voiceIdURI = e.target.value;
  });

  document.getElementById("btn-test-voice").addEventListener("click", async () => {
    if (draftConfig.ttsEngine === "online") {
      await unlockAudioElement();
    }
    state.sessionId++;
    const testSession = state.sessionId;
    stopAudioAndSpeech();

    await speakText("Hei, hvordan går det med deg i dag?", "no", draftConfig, testSession);
    await interruptibleSleep(600, testSession);
    await speakText("Halo, bagaimana kabarmu hari ini?", "id", draftConfig, testSession);
  });

  document.getElementById("btn-cfg-cancel").addEventListener("click", closeConfigModal);

  document.getElementById("btn-cfg-save").addEventListener("click", () => {
    state.config = { ...draftConfig };
    savePreferences();
    updateConfigStatusText();
    closeConfigModal();
  });

  document.getElementById("modal-config").addEventListener("click", (e) => {
    if (e.target.id === "modal-config") closeConfigModal();
  });
}

async function init() {
  loadSavedPreferences();
  applyTheme();
  bindEvents();

  if ("speechSynthesis" in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }

  let splashSkipped = false;
  const finishSplash = () => {
    if (splashSkipped) return;
    splashSkipped = true;
    renderBidangScreen();
    showScreen("screen-bidang");
  };

  document.getElementById("screen-splash").addEventListener("click", () => {
    if (state.meta) finishSplash();
  });

  await Promise.all([
    loadDatabaseMeta(),
    new Promise((resolve) => setTimeout(resolve, 2500)),
  ]);

  finishSplash();
}

window.addEventListener("DOMContentLoaded", init);
