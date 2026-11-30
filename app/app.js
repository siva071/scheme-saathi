// Scheme Saathi — voice-first flow, in English and Telugu.
// Mic in -> match a scheme -> ask eligibility questions -> speak the answer.
// Grievance mode: speak a complaint -> read it back -> confirm -> save in localStorage.
// Language: English (default) or Telugu, picked with the toggle at the top;
// the choice is saved in localStorage. Voice, recognition language, parsing
// and all UI text follow the selected language. Facts are identical in both.
// Input comes from the mic first: the built-in browser mic, or Wispr Flow
// dictation (Wispr Flow types into the text box — see startWisprMode).
// No API keys, no backend. Works in Chrome with a mic; text input is the fallback.
const micBtn = document.getElementById("micBtn");
const micLabelEl = document.getElementById("micLabelText");
const statusEl = document.getElementById("status");
const transcriptEl = document.getElementById("transcript");
const answerEl = document.getElementById("answer");
const textInput = document.getElementById("textInput");
const askBtn = document.getElementById("askBtn");
const demoBtn = document.getElementById("demoBtn");
const demoBtn2 = document.getElementById("demoBtn2");
const schemeListEl = document.getElementById("schemeList");
const grievanceSchemeEl = document.getElementById("grievanceScheme");
const grievanceTextEl = document.getElementById("grievanceText");
const grievanceMicBtn = document.getElementById("grievanceMicBtn");
const grievanceReadBtn = document.getElementById("grievanceReadBtn");
const grievanceConfirmRow = document.getElementById("grievanceConfirmRow");
const grievanceConfirmYes = document.getElementById("grievanceConfirmYes");
const grievanceConfirmNo = document.getElementById("grievanceConfirmNo");
const grievanceStatusEl = document.getElementById("grievanceStatus");
const grievanceListEl = document.getElementById("grievanceList");
const langTeBtn = document.getElementById("langTeBtn");
const langEnBtn = document.getElementById("langEnBtn");
const wisprBtn = document.getElementById("wisprBtn");
const wisprHintEl = document.getElementById("wisprHint");
const pageTitleEl = document.getElementById("pageTitle");
const pageSubEl = document.getElementById("pageSub");
const schemesHeadingEl = document.getElementById("schemesHeading");
const grievanceHeadingEl = document.getElementById("grievanceHeading");
const grievanceIntroEl = document.getElementById("grievanceIntro");
const grievanceLabelEl = document.getElementById("grievanceLabel");
const grievanceListHeadingEl = document.getElementById("grievanceListHeading");
const pageFooterEl = document.getElementById("pageFooter");

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

// ---- Language ----
// "en" (default) or "te". Saved in localStorage, restored on the next visit.
const LANG_KEY = "scheme-saathi-lang-v1";
let lang = "en";
try {
  const savedLang = window.localStorage && window.localStorage.getItem(LANG_KEY);
  if (savedLang === "en" || savedLang === "te") lang = savedLang;
} catch (e) {
  // Storage unavailable — English default still works.
}

// Every UI string in both languages. Spoken Telugu strings are byte-identical
// to the keys in voice-map.js (te map), so the pre-recorded MP3s keep playing.
const T = {
  pageTitle: { te: "పథక సాథీ", en: "Scheme Saathi" },
  pageSub: { te: "తెలుగులో అడిగితే చాలు. ఆంధ్రప్రదేశ్ పథకాల గురించి మాట్లాడి అడగండి.", en: "Just ask in English. Ask about Andhra Pradesh schemes by speaking." },
  micLabel: { te: "మాట్లాడండి", en: "Speak" },
  micListening: { te: "వింటున్నాను.", en: "Listening." },
  statusInitial: { te: "మైక్రోఫోన్ బటన్‌ను నొక్కి తెలుగులో అడగండి. ఉదాహరణ: \"నాకు తల్లికి వందనం వస్తుందా?\"", en: "Press the microphone button and ask in English. Example: \"Am I eligible for Talliki Vandanam?\"" },
  textPlaceholder: { te: "లేదా ఇక్కడ రాయండి. ఉదాహరణ: తల్లికి వందనం", en: "Or type here. Example: Talliki Vandanam" },
  askBtn: { te: "అడగండి", en: "Ask" },
  demoTalliki: { te: "ప్రదర్శన: తల్లికి వందనం", en: "Demo: Talliki Vandanam" },
  demoAnnadata: { te: "ప్రదర్శన: అన్నదాత సుఖీభవ", en: "Demo: Annadata Sukhibhava" },
  schemesHeading: { te: "పథకాలు", en: "Schemes" },
  grievanceHeading: { te: "ఫిర్యాదు నమోదు", en: "File a grievance" },
  grievanceIntro: { te: "పథకం గురించి ఫిర్యాదు ఉంటే, మాట్లాడి చెప్పండి. మీ ఫిర్యాదును చదివి వినిపిస్తాం; మీరు నిర్ధారించిన తర్వాత భద్రపరుస్తాం.", en: "If you have a complaint about a scheme, tell us by speaking. We will read it back to you, and save it after you confirm." },
  grievanceLabel: { te: "ఏ పథకం గురించి?", en: "Which scheme is it about?" },
  grievanceMicBtn: { te: "ఫిర్యాదు చెప్పండి", en: "Tell your complaint" },
  grievanceTextPlaceholder: { te: "లేదా ఫిర్యాదును ఇక్కడ రాయండి.", en: "Or type your complaint here." },
  grievanceReadBtn: { te: "వినిపించండి", en: "Read it back" },
  grievanceConfirmYes: { te: "అవును, భద్రపరచండి", en: "Yes, save it" },
  grievanceConfirmNo: { te: "కాదు, మళ్లీ చెప్పండి", en: "No, say it again" },
  grievanceListHeading: { te: "నా ఫిర్యాదులు", en: "My grievances" },
  grievanceOther: { te: "మరొక పథకం", en: "Another scheme" },
  grievanceEmpty: { te: "ఇంకా ఫిర్యాదులు లేవు.", en: "No grievances yet." },
  grievanceDelete: { te: "తొలగించండి", en: "Delete" },
  grievanceStatusPending: { te: "పెండింగ్‌లో ఉంది", en: "Pending" },
  pageFooter: { te: "పథక సాథీ అనేది ఆంధ్రప్రదేశ్ పథకాల కోసం తెలుగు స్వర సహాయకుడు. మొత్తాలను 2026 నవంబరు నాటి అధికారిక ఆంధ్రప్రదేశ్ ప్రభుత్వ ఆధారాలతో సరిపోల్చాం. ప్రారంభం కాని పథకాల ద్వారా డబ్బులు వస్తాయని చెప్పదు.", en: "Scheme Saathi is a voice assistant for Andhra Pradesh schemes, in Telugu and English. Amounts verified against official Andhra Pradesh government sources as of November 2026. It never promises money from schemes that have not launched." },
  youPrefix: { te: "మీరు: ", en: "You: " },
  listening: { te: "వింటున్నాను. తెలుగులో మాట్లాడండి.", en: "Listening. Please speak in English." },
  noSpeechRecognition: { te: "మీ బ్రౌజర్‌లో స్వర గుర్తింపు సౌకర్యం లేదు. కింద రాసి అడగండి.", en: "Your browser does not support voice recognition. Please type below." },
  micDenied: { te: "మైక్రోఫోన్ అనుమతి ఇవ్వలేదు. బటన్ నొక్కి మళ్లీ ప్రయత్నించండి లేదా రాసి అడగండి.", en: "Microphone permission was not given. Press the button and try again, or type your question." },
  micFailed: { te: "మైక్రోఫోన్ పనిచేయడం లేదు. మళ్లీ ప్రయత్నించండి.", en: "The microphone is not working. Please try again." },
  micFailedAgain: { te: "మళ్లీ వినలేకపోయాం. మైక్రోఫోన్ బటన్ నొక్కండి లేదా రాసి అడగండి.", en: "We could not hear you again. Press the microphone button or type your question." },
  finishDone: { te: "అర్హత పరిశీలన పూర్తయింది.", en: "Eligibility check complete." },
  schemeNotFound: { te: "పథకం కనబడలేదు.", en: "Scheme not found." },
  notLaunched: { te: "ఈ పథకం ఇంకా ప్రారంభం కాలేదు.", en: "This scheme has not launched yet." },
  demoTallikiText: { te: "ప్రదర్శన: నాకు తల్లికి వందనం వస్తుందా?", en: "Demo: Am I eligible for Talliki Vandanam?" },
  demoAnnadataText: { te: "ప్రదర్శన: నాకు అన్నదాత సుఖీభవ వస్తుందా?", en: "Demo: Am I eligible for Annadata Sukhibhava?" },
  retryCount: { te: "సంఖ్య చెప్పండి: ఒకటి, రెండు, మూడు. లేదా అవును / కాదు అని చెప్పండి.", en: "Say a number: one, two, three. Or say yes / no." },
  greeting: { te: "నమస్తే! మీకు ఏ పథకం గురించి తెలుసుకోవాలి? చెప్పండి.", en: "Hello! Which scheme would you like to know about? Please tell me." },
  tapToStart: { te: "ప్రారంభించడానికి మైక్రోఫోన్ బటన్‌ను ఒకసారి నొక్కండి", en: "Tap the microphone button once to start" },
  retryYesNo: { te: "అర్థం కాలేదు. అవును లేదా కాదు అని చెప్పండి.", en: "I did not understand. Say yes or no." },
  helpUnknown: { te: "ఆ పథకం గురించి నాకు సమాచారం లేదు. తల్లికి వందనం, అన్నదాత సుఖీభవ, ఎన్‌టీఆర్ భరోసా, దీపం 2.0, స్త్రీ శక్తి. వీటిలో ఏదైనా అడగండి.", en: "I do not have information about that scheme. Ask about Talliki Vandanam, Annadata Sukhibhava, NTR Bharosa, Deepam 2.0, Stree Shakti. Ask about any of these." },
  grvAsk: { te: "మీ ఫిర్యాదు చెప్పండి. మైక్రోఫోన్ బటన్‌ను నొక్కి మాట్లాడండి లేదా కింద రాయండి.", en: "Please tell me your complaint. Press the microphone button and speak, or type it below." },
  grvEmpty: { te: "ఫిర్యాదు చెప్పలేదు. మళ్లీ చెప్పండి లేదా రాయండి.", en: "You did not say the complaint. Please say it again or type it." },
  grvAgain: { te: "సరే, మళ్లీ చెప్పండి. మైక్రోఫోన్ బటన్‌ను నొక్కి ఫిర్యాదు చెప్పండి.", en: "Okay, please say it again. Press the microphone button and tell me your complaint." },
  grvTypeFirst: { te: "ముందుగా ఫిర్యాదు రాయండి లేదా మైక్రోఫోన్‌లో చెప్పండి.", en: "First write the complaint or speak it into the microphone." },
  wisprBtn: { te: "విస్పర్ ఫ్లోతో చెప్పండి", en: "Dictate with Wispr Flow" },
  wisprHint: { te: "విస్పర్ ఫ్లో తెరిచి, దాని డిక్టేషన్ హాట్‌కీ నొక్కి మాట్లాడండి — మీ మాటలు ఈ పెట్టెలో వస్తాయి. తర్వాత అడగండి నొక్కండి.", en: "Open Wispr Flow, press its dictation hotkey and speak — your words will appear in this box. Then press Ask." },
};
function t(key) {
  return (T[key] && T[key][lang]) || (T[key] && T[key].te) || "";
}

// Scheme data in the selected language (facts identical in both).
function sName(s) { return lang === "en" ? (s.nameEn || s.name) : s.nameTe; }
function sAmount(s) { return lang === "en" ? (s.amountEn || s.amount) : s.amountTe; }
function sWho(s) { return lang === "en" ? (s.whoEn || s.who) : s.whoTe; }
function sDocs(s) { return lang === "en" ? (s.documentsEn || s.documents) : s.documentsTe; }
function sApply(s) { return lang === "en" ? (s.applyEn || s.applyTe) : s.applyTe; }
function sWarning(s) { return lang === "en" ? (s.warningEn || s.warningTe) : s.warningTe; }
function qAsk(q) { return lang === "en" ? (q.askEn || q.askTe) : q.askTe; }
function qHint(q) {
  if (lang === "en") return q.hintEn || "(Say yes or no)";
  return q.hintTe || "(అవును లేదా కాదు అని చెప్పండి)";
}

// Modes: "idle" | "scheme" | "grievance-record" | "grievance-confirm"
let mode = "idle";
let currentScheme = null;
let questionIndex = 0;
let answers = {};
let pendingGrievance = null;
let activeRecognition = null;
let autoListenEnabled = false;
let listenFailures = 0;
let speechToken = 0;
let isSpeaking = false;
const MAX_AUTO_RETRIES = 1;

// Speak aloud in the selected language.
// First: pre-recorded Piper voice in app/audio/, keyed by the exact text in
// voice-map.js — te_IN-maya-medium for Telugu, en_US-lessac-medium for
// English (both free, from GitHub repo rhasspy/piper).
// Otherwise: the best browser voice in the selected language (Google first,
// then any Microsoft natural voice, then any voice in that language).
// Dynamic text with no recording (e.g. grievance read-back) always uses
// the browser voice.
let _voiceAudio = null;
function cancelSpeech() {
  speechToken += 1;
  isSpeaking = false;
  if (_voiceAudio) {
    _voiceAudio.onended = null;
    _voiceAudio.onerror = null;
    _voiceAudio.pause();
    _voiceAudio = null;
  }
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
}

function bestVoice() {
  if (!("speechSynthesis" in window)) return null;
  const vs = window.speechSynthesis.getVoices() || [];
  const prefix = lang === "en" ? "en" : "te";
  const list = vs.filter((v) => v.lang && v.lang.toLowerCase().startsWith(prefix));
  return list.find((v) => /google/i.test(v.name)) || list.find((v) => /microsoft/i.test(v.name)) || list[0] || null;
}
function speakBrowser(text, onended, token) {
  if (!("speechSynthesis" in window)) {
    isSpeaking = false;
    onended();
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang === "en" ? "en-IN" : "te-IN";
  u.rate = 0.95;
  const v = bestVoice();
  if (v) u.voice = v;
  let finished = false;
  const finish = () => {
    if (finished || token !== speechToken) return;
    finished = true;
    isSpeaking = false;
    onended();
  };
  u.onend = finish;
  u.onerror = finish;
  window.speechSynthesis.speak(u);
}

function speak(text, onended = () => {}) {
  cancelSpeech();
  isSpeaking = true;
  const token = speechToken;
  const map = (typeof VOICE_FILES !== "undefined" && VOICE_FILES[lang]) || null;
  const file = (map && map[text]) || null;
  if (file) {
    _voiceAudio = new Audio(file);
    let finished = false;
    const finish = () => {
      if (finished || token !== speechToken) return;
      finished = true;
      isSpeaking = false;
      _voiceAudio = null;
      onended();
    };
    _voiceAudio.onended = finish;
    _voiceAudio.onerror = () => {
      if (finished || token !== speechToken) return;
      finished = true;
      _voiceAudio = null;
      speakBrowser(text, onended, token);
    };
    _voiceAudio.play().catch(() => {
      if (finished || token !== speechToken) return;
      finished = true;
      _voiceAudio = null;
      speakBrowser(text, onended, token);
    });
    return;
  }
  speakBrowser(text, onended, token);
}

function showAnswer(text) {
  cancelRecognition();
  answerEl.textContent = text;
  speak(text, maybeAutoListen);
}

function setStatus(text) {
  statusEl.textContent = text;
}

function setGrievanceStatus(text) {
  grievanceStatusEl.textContent = text;
}

function escapeHtml(s) {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Yes / No in Telugu script, Roman Telugu, or English. Returns true/false/null.
// English words are matched as whole words, so "no" inside another word
// (e.g. "know") never counts as "no".
function parseYesNo(raw) {
  const t = (raw || "").trim().toLowerCase();
  if (t.includes("avunu") || t.includes("అవును")) return true;
  if (t.includes("kadu") || t.includes("kadhu") || t.includes("కాదు")) return false;
  const words = t.split(/[^a-z]+/).filter(Boolean);
  if (words.includes("yes") || words.includes("yeah") || words.includes("yep")) return true;
  if (words.includes("no") || words.includes("nope")) return false;
  return null;
}

// A number spoken as digits ("2"), a Telugu number word ("rendu", "రెండు")
// or an English number word ("two"). Returns the number, or null.
const TE_NUMBERS = {
  okati: 1, "ఒకటి": 1, okaru: 1,
  rendu: 2, "రెండు": 2,
  moodu: 3, "మూడు": 3,
  naalugu: 4, "నాలుగు": 4,
  aidu: 5, "ఐదు": 5,
  aaru: 6, "ఆరు": 6,
  edu: 7, "ఏడు": 7,
  enimidi: 8, "ఎనిమిది": 8,
  tommidi: 9, "తొమ్మిది": 9,
  padi: 10, "పది": 10,
};
const EN_NUMBERS = {
  one: 1, two: 2, three: 3, four: 4, five: 5,
  six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
};
function parseCount(raw) {
  const t = (raw || "").trim().toLowerCase();
  const d = t.match(/\d+/);
  if (d) return parseInt(d[0], 10);
  for (const [w, n] of Object.entries(TE_NUMBERS)) {
    if (t.includes(w)) return n;
  }
  const words = t.split(/[^a-z]+/).filter(Boolean);
  for (const [w, n] of Object.entries(EN_NUMBERS)) {
    if (words.includes(w)) return n;
  }
  return null;
}

// Render the scheme cards on the home screen.
function renderSchemes() {
  schemeListEl.innerHTML = "";
  for (const s of SCHEMES) {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = "<b>" + sName(s) + "</b><br><span class='amt'>" + sAmount(s) + "</span><br>" + sWho(s);
    div.addEventListener("click", () => startSchemeFlow(s));
    schemeListEl.appendChild(div);
  }
  for (const s of NOT_LAUNCHED) {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = "<b>" + sName(s) + "</b><br><span class='warn'>" + sWarning(s) + "</span>";
    schemeListEl.appendChild(div);
  }
}

// Start the eligibility flow for one scheme: ask its questions one by one.
function startSchemeFlow(scheme) {
  currentScheme = scheme;
  questionIndex = 0;
  answers = {};
  mode = "scheme";
  if (!scheme.questions || scheme.questions.length === 0) {
    finishFlow();
    return;
  }
  askNextQuestion();
}

function askNextQuestion() {
  const q = currentScheme.questions[questionIndex];
  const text = qAsk(q) + " " + qHint(q);
  setStatus(text);
  showAnswer(text);
}

// The user answered a question (by voice or by typing).
function handleAnswer(raw) {
  const q = currentScheme.questions[questionIndex];
  if (q.key === "count") {
    const n = parseCount(raw);
    if (n !== null) {
      answers.count = n;
      advance();
      return;
    }
    const yn = parseYesNo(raw);
    if (yn === true) {
      answers.count = 1;
      advance();
      return;
    }
    if (yn === false) {
      answers.count = 0;
      advance();
      return;
    }
    const retry = t("retryCount");
    setStatus(retry);
    showAnswer(retry);
    return;
  }
  // Answering the "children" question with a number ("two children")
  // counts as yes + that count, instead of a confusing retry.
  if (q.key === "children") {
    const n = parseCount(raw);
    if (n !== null) {
      answers.children = n > 0;
      answers.count = n;
      const countIdx = currentScheme.questions.findIndex((x) => x.key === "count");
      questionIndex = countIdx >= 0 ? countIdx : questionIndex;
      advance();
      return;
    }
  }
  const yn = parseYesNo(raw);
  if (yn === null) {
    const retry = t("retryYesNo");
    setStatus(retry);
    showAnswer(retry);
    return;
  }
  answers[q.key] = yn;
  advance();
}

function advance() {
  // A "no" to a required question, or zero children, ends the check now.
  // Asking the next question after a "no" could flip a "not eligible"
  // into "eligible" (e.g. children = no, then count = 2).
  const failed = Object.values(answers).some((v) => v === false || (typeof v === "number" && v <= 0));
  if (failed) {
    questionIndex = currentScheme.questions.length;
    finishFlow();
    return;
  }
  questionIndex += 1;
  if (questionIndex < currentScheme.questions.length) {
    askNextQuestion();
  } else {
    finishFlow();
  }
}

function isEligible() {
  return Object.values(answers).every((v) => (typeof v === "number" ? v > 0 : v === true));
}

function finishFlow() {
  const s = currentScheme;
  const ok = isEligible();
  let text;
  if (lang === "en") {
    if (ok) {
      if (s.id === "talliki-vandanam" && typeof answers.count === "number") {
        const total = answers.count * 15000;
        const childWord = answers.count === 1 ? "child" : "children";
        text = "You are eligible for " + sName(s) + ". For " + answers.count + " " + childWord + ", the total amount is ₹" + total.toLocaleString("en-IN") + ". ";
      } else {
        text = "You are eligible for " + sName(s) + ". " + sAmount(s) + ". ";
      }
    } else {
      text = "You are currently not eligible for " + sName(s) + ". Reason: not all eligibility conditions are met. ";
    }
    text += "Documents: " + sDocs(s).join(", ") + ". " + sApply(s);
  } else {
    if (ok) {
      if (s.id === "talliki-vandanam" && typeof answers.count === "number") {
        const total = answers.count * 15000;
        text = "మీకు " + s.nameTe + " వస్తుంది. " + answers.count + " మంది పిల్లలకు మొత్తం ₹" + total.toLocaleString("en-IN") + " వస్తుంది. ";
      } else {
        text = "మీకు " + s.nameTe + " వస్తుంది. " + s.amountTe + ". ";
      }
    } else {
      text = "మీకు ప్రస్తుతం " + s.nameTe + " రావడం లేదు. కారణం: అర్హత నిబంధనలన్నీ సరిపోలలేదు. ";
    }
    text += "పత్రాలు: " + s.documentsTe.join(", ") + ". " + s.applyTe;
  }
  setStatus(t("finishDone"));
  currentScheme = null;
  mode = "idle";
  showAnswer(text);
}

// A fresh question (not an answer to a pending question).
function handleQuestion(raw) {
  const text = (raw || "").trim();
  if (!text) return;
  transcriptEl.textContent = t("youPrefix") + text;
  const found = findScheme(text);
  if (!found) {
    const help = t("helpUnknown");
    setStatus(t("schemeNotFound"));
    showAnswer(help);
    return;
  }
  if (found.type === "not-launched") {
    setStatus(t("notLaunched"));
    showAnswer(sWarning(found.scheme));
    return;
  }
  startSchemeFlow(found.scheme);
}

// ---- Grievance filing (voice -> read-back -> confirm -> save) ----

function schemeNameById(id) {
  const s = SCHEMES.find((x) => x.id === id);
  return s ? sName(s) : t("grievanceOther");
}

function populateGrievanceSchemes() {
  const cur = grievanceSchemeEl.value;
  grievanceSchemeEl.innerHTML = "";
  for (const s of SCHEMES) {
    const o = document.createElement("option");
    o.value = s.id;
    o.textContent = sName(s);
    grievanceSchemeEl.appendChild(o);
  }
  const o = document.createElement("option");
  o.value = "other";
  o.textContent = t("grievanceOther");
  grievanceSchemeEl.appendChild(o);
  if (cur) grievanceSchemeEl.value = cur;
}

function startGrievanceRecord() {
  mode = "grievance-record";
  pendingGrievance = null;
  grievanceConfirmRow.style.display = "none";
  const msg = t("grvAsk");
  setGrievanceStatus(msg);
  showAnswer(msg);
}

function captureGrievance(text) {
  const t0 = (text || "").trim();
  if (!t0) {
    setGrievanceStatus(t("grvEmpty"));
    return;
  }
  pendingGrievance = { schemeId: grievanceSchemeEl.value, text: t0 };
  const back = lang === "en"
    ? "Your grievance: " + t0 + ". Scheme: " + schemeNameById(pendingGrievance.schemeId) + ". Is this correct? Say yes or no."
    : "మీ ఫిర్యాదు: " + t0 + ". పథకం: " + schemeNameById(pendingGrievance.schemeId) + ". ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.";
  setGrievanceStatus(back);
  grievanceConfirmRow.style.display = "flex";
  mode = "grievance-confirm";
  showAnswer(back);
}

function confirmGrievance(yes) {
  if (!pendingGrievance) return;
  if (yes) {
    const g = addGrievance({
      schemeId: pendingGrievance.schemeId,
      scheme: schemeNameById(pendingGrievance.schemeId),
      text: pendingGrievance.text,
      status: t("grievanceStatusPending"),
    });
    renderGrievances();
    const msg = lang === "en"
      ? "Your grievance has been saved. Grievance number: " + g.id + ". Status: Pending."
      : "మీ ఫిర్యాదు భద్రపరచబడింది. ఫిర్యాదు సంఖ్య: " + g.id + ". స్థితి: పెండింగ్‌లో ఉంది.";
    pendingGrievance = null;
    grievanceTextEl.value = "";
    grievanceConfirmRow.style.display = "none";
    mode = "idle";
    setGrievanceStatus(msg);
    showAnswer(msg);
  } else {
    const msg = t("grvAgain");
    setGrievanceStatus(msg);
    mode = "grievance-record";
    grievanceConfirmRow.style.display = "none";
    pendingGrievance = null;
    showAnswer(msg);
    return;
  }
}

function handleGrievanceConfirm(raw) {
  const yn = parseYesNo(raw);
  if (yn === null) {
    const retry = t("retryYesNo");
    setGrievanceStatus(retry);
    showAnswer(retry);
    return;
  }
  confirmGrievance(yn);
}

function renderGrievances() {
  const list = loadGrievances();
  grievanceListEl.innerHTML = "";
  if (list.length === 0) {
    grievanceListEl.innerHTML = "<p class='muted'>" + t("grievanceEmpty") + "</p>";
    return;
  }
  for (const g of list) {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML =
      "<b>" + escapeHtml(g.id) + "</b> · " + escapeHtml(g.date) + " · <span class='amt'>" + escapeHtml(g.status) + "</span><br>" +
      escapeHtml(g.scheme) + "<br>" + escapeHtml(g.text);
    const del = document.createElement("button");
    del.className = "small danger";
    del.textContent = t("grievanceDelete");
    del.addEventListener("click", () => {
      deleteGrievance(g.id);
      renderGrievances();
    });
    div.appendChild(document.createElement("br"));
    div.appendChild(del);
    grievanceListEl.appendChild(div);
  }
}

// Route what was heard (or typed) by the current mode.
function routeHeard(heard) {
  if (mode === "scheme") handleAnswer(heard);
  else if (mode === "grievance-record") captureGrievance(heard);
  else if (mode === "grievance-confirm") handleGrievanceConfirm(heard);
  else handleQuestion(heard);
}

function setMicListening(listening) {
  micBtn.classList.toggle("listening", listening);
  // The label lives in its own span so the SVG mic icon in the button survives.
  const label = listening ? t("micListening") : t("micLabel");
  if (micLabelEl) micLabelEl.textContent = label;
  else micBtn.textContent = label;
}

function maybeAutoListen() {
  if (autoListenEnabled && !activeRecognition && !isSpeaking) startListening(false);
}

function cancelRecognition() {
  if (!activeRecognition) return;
  const rec = activeRecognition;
  activeRecognition = null;
  rec.onresult = null;
  rec.onerror = null;
  rec.onend = null;
  try {
    rec.abort();
  } catch (error) {
    // Recognition may already have ended.
  }
  setMicListening(false);
}

function handleListenFailure(error) {
  if (autoStartPending) {
    // The on-load auto-start was blocked (mic permission not granted yet).
    // Never pretend to be listening: show the tap-to-start prompt instead.
    autoStartPending = false;
    autoListenEnabled = false;
    setStatus(t("tapToStart"));
    micBtn.classList.add("attention");
    return;
  }

  if (error === "not-allowed" || error === "service-not-allowed" || error === "security") {
    autoListenEnabled = false;
    setStatus(t("micDenied"));
    return;
  }

  const retry = t("micFailed");
  listenFailures += 1;
  if (listenFailures > MAX_AUTO_RETRIES) {
    autoListenEnabled = false;
    setStatus(t("micFailedAgain"));
    answerEl.textContent = retry;
    speak(retry);
    return;
  }

  setStatus(retry);
  showAnswer(retry);
}

// Listen once in the selected language. Automatic starts happen after the
// user has successfully started recognition from a mic-button click
// at least once — or after a successful on-load auto-start (see tryAutoStart).
function startListening(manual, autoStart = false) {
  if (!SpeechRecognition) {
    setStatus(t("noSpeechRecognition"));
    return;
  }
  if (activeRecognition) return;

  if (manual) {
    cancelSpeech();
    autoStartPending = false;
    micBtn.classList.remove("attention");
  }
  const rec = new SpeechRecognition();
  activeRecognition = rec;
  let receivedResult = false;
  let recognitionError = null;
  rec.lang = lang === "en" ? "en-IN" : "te-IN";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  setMicListening(true);
  setStatus(t("listening"));
  rec.onstart = () => {
    if (manual || autoStart) {
      autoListenEnabled = true;
      listenFailures = 0;
      autoStartPending = false;
    }
  };
  rec.onresult = (event) => {
    const heard = (event.results[0][0].transcript || "").trim();
    if (!heard) return;
    receivedResult = true;
    listenFailures = 0;
    transcriptEl.textContent = t("youPrefix") + heard;
    setMicListening(false);
    routeHeard(heard);
  };
  rec.onerror = (event) => {
    recognitionError = event.error || "unknown";
  };
  rec.onend = () => {
    if (activeRecognition === rec) activeRecognition = null;
    setMicListening(false);
    if (!receivedResult) handleListenFailure(recognitionError || "no-speech");
    else maybeAutoListen();
  };
  try {
    rec.start();
  } catch (error) {
    if (activeRecognition === rec) activeRecognition = null;
    setMicListening(false);
    handleListenFailure(error.name === "NotAllowedError" ? "not-allowed" : "start-failed");
  }
}

function listenOnce() {
  wisprMode = false;
  if (wisprHintEl) wisprHintEl.textContent = "";
  startListening(true);
}

// ---- Wispr Flow dictation mode ----
// Wispr Flow has no public web API a page can call (its official API is
// closed to new developers, and the unofficial SDKs need the user's Wispr
// login password — never put that in a public site). Wispr Flow is a
// system-wide dictation app: it types what you speak into whichever text
// box has focus. So this mode focuses the question box and shows the
// steps: open Wispr Flow, press its dictation hotkey, speak, and the
// words land in the box. Pressing Ask (or Enter) routes the dictated
// text through the same answer flow as the mic. Nothing is faked:
// without Wispr Flow installed, this is just the type-here box.
let wisprMode = false;

function startWisprMode() {
  cancelSpeech();
  cancelRecognition();
  autoListenEnabled = false;
  wisprMode = true;
  if (wisprHintEl) wisprHintEl.textContent = t("wisprHint");
  setStatus(t("wisprHint"));
  if (textInput) textInput.focus();
}

// ---- Auto-start on open ----
// On load the app greets the user and asks which scheme they want to know
// about, then tries to start listening by itself — no tap. If the browser
// blocks the mic (permission not granted yet), the greeting's end triggers
// the tap-to-start prompt instead of a fake "listening" state (see
// handleListenFailure); one tap on the mic button then starts hands-free
// mode. Runs once per page load.
let autoStartDone = false;
let autoStartPending = false;

function tryAutoStart() {
  if (autoStartDone) return;
  autoStartDone = true;
  autoStartPending = true;
  startListening(false, true);
}

function greetOnLoad() {
  const text = t("greeting");
  setStatus(text);
  answerEl.textContent = text;
  speak(text, tryAutoStart);
}

// ---- Language toggle ----
function applyLang() {
  if (document.documentElement) document.documentElement.lang = lang;
  document.title = t("pageTitle");
  if (pageTitleEl) pageTitleEl.textContent = t("pageTitle");
  if (pageSubEl) pageSubEl.textContent = t("pageSub");
  if (schemesHeadingEl) schemesHeadingEl.textContent = t("schemesHeading");
  if (grievanceHeadingEl) grievanceHeadingEl.textContent = t("grievanceHeading");
  if (grievanceIntroEl) grievanceIntroEl.textContent = t("grievanceIntro");
  if (grievanceLabelEl) grievanceLabelEl.textContent = t("grievanceLabel");
  if (grievanceListHeadingEl) grievanceListHeadingEl.textContent = t("grievanceListHeading");
  if (pageFooterEl) pageFooterEl.textContent = t("pageFooter");
  if (textInput) textInput.placeholder = t("textPlaceholder");
  if (askBtn) askBtn.textContent = t("askBtn");
  if (demoBtn) demoBtn.textContent = t("demoTalliki");
  if (demoBtn2) demoBtn2.textContent = t("demoAnnadata");
  if (grievanceMicBtn) grievanceMicBtn.textContent = t("grievanceMicBtn");
  if (grievanceTextEl) grievanceTextEl.placeholder = t("grievanceTextPlaceholder");
  if (grievanceReadBtn) grievanceReadBtn.textContent = t("grievanceReadBtn");
  if (grievanceConfirmYes) grievanceConfirmYes.textContent = t("grievanceConfirmYes");
  if (grievanceConfirmNo) grievanceConfirmNo.textContent = t("grievanceConfirmNo");
  if (wisprBtn) wisprBtn.textContent = t("wisprBtn");
  if (wisprHintEl) wisprHintEl.textContent = wisprMode ? t("wisprHint") : "";
  if (langTeBtn) langTeBtn.classList.toggle("active", lang === "te");
  if (langEnBtn) langEnBtn.classList.toggle("active", lang === "en");
  setMicListening(false);
  // If the answer box still shows the on-load greeting (either language),
  // refresh it in the new language instead of leaving stale text on screen.
  // Do not re-speak it; the greeting was already spoken on load.
  if (mode === "idle" && answerEl && (answerEl.textContent === T.greeting.te || answerEl.textContent === T.greeting.en)) {
    answerEl.textContent = t("greeting");
    setStatus(t("greeting"));
  } else if (mode === "idle") {
    setStatus(t("statusInitial"));
  }
}

function setLang(newLang) {
  if (newLang !== "te" && newLang !== "en") return;
  if (newLang === lang) return;
  cancelSpeech();
  cancelRecognition();
  lang = newLang;
  try {
    if (window.localStorage) window.localStorage.setItem(LANG_KEY, lang);
  } catch (e) {
    // Storage unavailable — the switch still works for this visit.
  }
  applyLang();
  populateGrievanceSchemes();
  renderGrievances();
  renderSchemes();
}

micBtn.addEventListener("click", listenOnce);
if (wisprBtn) wisprBtn.addEventListener("click", startWisprMode);
if (langTeBtn) langTeBtn.addEventListener("click", () => setLang("te"));
if (langEnBtn) langEnBtn.addEventListener("click", () => setLang("en"));
askBtn.addEventListener("click", () => {
  cancelRecognition();
  const v = textInput.value;
  textInput.value = "";
  routeHeard(v);
});
textInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") askBtn.click();
});

grievanceMicBtn.addEventListener("click", () => {
  mode = "grievance-record";
  pendingGrievance = null;
  grievanceConfirmRow.style.display = "none";
  listenOnce();
});
grievanceReadBtn.addEventListener("click", () => {
  const t0 = grievanceTextEl.value.trim();
  if (!t0) {
    setGrievanceStatus(t("grvTypeFirst"));
    return;
  }
  captureGrievance(t0);
});
grievanceConfirmYes.addEventListener("click", () => confirmGrievance(true));
grievanceConfirmNo.addEventListener("click", () => confirmGrievance(false));

// Demo without a mic: runs the Talliki Vandanam flow with canned answers.
demoBtn.addEventListener("click", () => {
  transcriptEl.textContent = t("demoTallikiText");
  const s = SCHEMES[0];
  startSchemeFlow(s);
  answers = { children: true, count: 2 };
  questionIndex = s.questions.length;
  finishFlow();
});

// Demo without a mic: runs the Annadata Sukhibhava flow with canned answers.
demoBtn2.addEventListener("click", () => {
  transcriptEl.textContent = t("demoAnnadataText");
  const s = SCHEMES.find((x) => x.id === "annadata-sukhibhava");
  startSchemeFlow(s);
  answers = { farmer: true, land: true };
  questionIndex = s.questions.length;
  finishFlow();
});

applyLang();
populateGrievanceSchemes();
renderGrievances();
renderSchemes();
greetOnLoad();
