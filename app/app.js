// Scheme Saathi — voice-first flow.
// Mic in (Telugu) -> match a scheme -> ask eligibility questions -> speak the answer.
// Grievance mode: speak a complaint -> read it back -> confirm -> save in localStorage.
// No API keys, no backend. Works in Chrome with a mic; text input is the fallback.
const micBtn = document.getElementById("micBtn");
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

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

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

const MIC_LABEL = "🎤 మాట్లాడండి";
const MIC_LISTENING = "🎤 వింటున్నాను…";

// Speak Telugu aloud.
// First: pre-recorded Piper voice (te_IN-maya-medium, free, from GitHub repo
// rhasspy/piper) in app/audio/, keyed by the exact text in voice-map.js.
// Otherwise: the best browser Telugu voice (Google Telugu first, then any
// Microsoft natural te-IN voice, then any te-IN voice). Dynamic text with no
// recording (e.g. grievance read-back) always uses the browser voice.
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

function bestTeVoice() {
  if (!("speechSynthesis" in window)) return null;
  const vs = window.speechSynthesis.getVoices() || [];
  const te = vs.filter((v) => v.lang && v.lang.toLowerCase().startsWith("te"));
  return te.find((v) => /google/i.test(v.name)) || te.find((v) => /microsoft/i.test(v.name)) || te[0] || null;
}
function speakBrowser(textTe, onended, token) {
  if (!("speechSynthesis" in window)) {
    isSpeaking = false;
    onended();
    return;
  }
  const u = new SpeechSynthesisUtterance(textTe);
  u.lang = "te-IN";
  u.rate = 0.95;
  const v = bestTeVoice();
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

function speak(textTe, onended = () => {}) {
  cancelSpeech();
  isSpeaking = true;
  const token = speechToken;
  const file = (typeof VOICE_FILES !== "undefined" && VOICE_FILES[textTe]) || null;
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
      speakBrowser(textTe, onended, token);
    };
    _voiceAudio.play().catch(() => {
      if (finished || token !== speechToken) return;
      finished = true;
      _voiceAudio = null;
      speakBrowser(textTe, onended, token);
    });
    return;
  }
  speakBrowser(textTe, onended, token);
}

function showAnswer(textTe) {
  cancelRecognition();
  answerEl.textContent = textTe;
  speak(textTe, maybeAutoListen);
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

// Yes / No in Roman Telugu, Telugu script, or English. Returns true/false/null.
function parseYesNo(raw) {
  const t = (raw || "").trim().toLowerCase();
  if (t.includes("avunu") || t.includes("అవును") || t === "yes") return true;
  if (t.includes("kadu") || t.includes("kadhu") || t.includes("కాదు") || t === "no") return false;
  return null;
}

// A number spoken as digits ("2") or as a Telugu number word ("rendu", "రెండు").
// Returns the number, or null when no number was heard.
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
function parseCount(raw) {
  const t = (raw || "").trim().toLowerCase();
  const d = t.match(/\d+/);
  if (d) return parseInt(d[0], 10);
  for (const [w, n] of Object.entries(TE_NUMBERS)) {
    if (t.includes(w)) return n;
  }
  return null;
}

// Render the scheme cards on the home screen.
function renderSchemes() {
  schemeListEl.innerHTML = "";
  for (const s of SCHEMES) {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = "<b>" + s.nameTe + "</b><br><span class='amt'>" + s.amountTe + "</span><br>" + s.whoTe;
    div.addEventListener("click", () => startSchemeFlow(s));
    schemeListEl.appendChild(div);
  }
  for (const s of NOT_LAUNCHED) {
    const div = document.createElement("div");
    div.className = "card";
    div.innerHTML = "<b>" + s.nameTe + "</b><br><span class='warn'>" + s.warningTe + "</span>";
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
  const hint = q.hintTe || "(అవును లేదా కాదు అని చెప్పండి)";
  const text = q.askTe + " " + hint;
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
    const retry = "సంఖ్య చెప్పండి — ఒకటి, రెండు, మూడు… లేదా అవును / కాదు అని చెప్పండి.";
    setStatus(retry);
    showAnswer(retry);
    return;
  }
  const yn = parseYesNo(raw);
  if (yn === null) {
    const retry = "అర్థం కాలేదు. అవును లేదా కాదు అని చెప్పండి.";
    setStatus(retry);
    showAnswer(retry);
    return;
  }
  answers[q.key] = yn;
  advance();
}

function advance() {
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
  setStatus("అర్హత పరిశీలన పూర్తయింది.");
  currentScheme = null;
  mode = "idle";
  showAnswer(text);
}

// A fresh question (not an answer to a pending question).
function handleQuestion(raw) {
  const text = (raw || "").trim();
  if (!text) return;
  transcriptEl.textContent = "మీరు: " + text;
  const found = findScheme(text);
  if (!found) {
    const help = "ఆ పథకం గురించి నాకు సమాచారం లేదు. తల్లికి వందనం, అన్నదాత సుఖీభవ, ఎన్‌టీఆర్ భరోసా, దీపం 2.0, స్త్రీ శక్తి — వీటిలో ఏదైనా అడగండి.";
    setStatus("పథకం కనబడలేదు.");
    showAnswer(help);
    return;
  }
  if (found.type === "not-launched") {
    setStatus("ఈ పథకం ఇంకా ప్రారంభం కాలేదు.");
    showAnswer(found.scheme.warningTe);
    return;
  }
  startSchemeFlow(found.scheme);
}

// ---- Grievance filing (voice -> read-back -> confirm -> save) ----

function schemeNameById(id) {
  const s = SCHEMES.find((x) => x.id === id);
  return s ? s.nameTe : "ఇతర పథకం";
}

function populateGrievanceSchemes() {
  for (const s of SCHEMES) {
    const o = document.createElement("option");
    o.value = s.id;
    o.textContent = s.nameTe;
    grievanceSchemeEl.appendChild(o);
  }
  const o = document.createElement("option");
  o.value = "other";
  o.textContent = "మరొక పథకం";
  grievanceSchemeEl.appendChild(o);
}

function startGrievanceRecord() {
  mode = "grievance-record";
  pendingGrievance = null;
  grievanceConfirmRow.style.display = "none";
  const msg = "మీ ఫిర్యాదు చెప్పండి. మైక్రోఫోన్ బటన్‌ను నొక్కి మాట్లాడండి లేదా కింద రాయండి.";
  setGrievanceStatus(msg);
  showAnswer(msg);
}

function captureGrievance(text) {
  const t = (text || "").trim();
  if (!t) {
    setGrievanceStatus("ఫిర్యాదు చెప్పలేదు. మళ్లీ చెప్పండి లేదా రాయండి.");
    return;
  }
  pendingGrievance = { schemeId: grievanceSchemeEl.value, text: t };
  const back = "మీ ఫిర్యాదు: " + t + ". పథకం: " + schemeNameById(pendingGrievance.schemeId) + ". ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.";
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
    });
    renderGrievances();
    const msg = "మీ ఫిర్యాదు భద్రపరచబడింది. ఫిర్యాదు సంఖ్య: " + g.id + ". స్థితి: పెండింగ్‌లో ఉంది.";
    pendingGrievance = null;
    grievanceTextEl.value = "";
    grievanceConfirmRow.style.display = "none";
    mode = "idle";
    setGrievanceStatus(msg);
    showAnswer(msg);
  } else {
    const msg = "సరే, మళ్లీ చెప్పండి. మైక్రోఫోన్ బటన్‌ను నొక్కి ఫిర్యాదు చెప్పండి.";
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
    const retry = "అర్థం కాలేదు. అవును లేదా కాదు అని చెప్పండి.";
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
    grievanceListEl.innerHTML = "<p class='muted'>ఇంకా ఫిర్యాదులు లేవు.</p>";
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
    del.textContent = "తొలగించండి";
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
  micBtn.textContent = listening ? MIC_LISTENING : MIC_LABEL;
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
  if (error === "not-allowed" || error === "service-not-allowed" || error === "security") {
    autoListenEnabled = false;
    setStatus("మైక్రోఫోన్ అనుమతి ఇవ్వలేదు — బటన్ నొక్కి మళ్లీ ప్రయత్నించండి లేదా రాసి అడగండి");
    return;
  }

  const retry = "మైక్రోఫోన్ పనిచేయడం లేదు. మళ్లీ ప్రయత్నించండి.";
  listenFailures += 1;
  if (listenFailures > MAX_AUTO_RETRIES) {
    autoListenEnabled = false;
    setStatus("మళ్లీ వినలేకపోయాం. మైక్రోఫోన్ బటన్ నొక్కండి లేదా రాసి అడగండి.");
    answerEl.textContent = retry;
    speak(retry);
    return;
  }

  setStatus(retry);
  showAnswer(retry);
}

// Listen once in Telugu. Automatic starts happen only after the user has
// successfully started recognition from a mic-button click at least once.
function startListening(manual) {
  if (!SpeechRecognition) {
    setStatus("మీ విహారిణిలో స్వర గుర్తింపు సౌకర్యం లేదు. కింద రాసి అడగండి.");
    return;
  }
  if (activeRecognition) return;

  if (manual) cancelSpeech();
  const rec = new SpeechRecognition();
  activeRecognition = rec;
  let receivedResult = false;
  let recognitionError = null;
  rec.lang = "te-IN";
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  setMicListening(true);
  setStatus("వింటున్నాను… తెలుగులో మాట్లాడండి.");
  rec.onstart = () => {
    if (manual) {
      autoListenEnabled = true;
      listenFailures = 0;
    }
  };
  rec.onresult = (event) => {
    const heard = (event.results[0][0].transcript || "").trim();
    if (!heard) return;
    receivedResult = true;
    listenFailures = 0;
    transcriptEl.textContent = "మీరు: " + heard;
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
  startListening(true);
}

micBtn.addEventListener("click", listenOnce);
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
  const t = grievanceTextEl.value.trim();
  if (!t) {
    setGrievanceStatus("ముందుగా ఫిర్యాదు రాయండి లేదా మైక్రోఫోన్‌లో చెప్పండి.");
    return;
  }
  captureGrievance(t);
});
grievanceConfirmYes.addEventListener("click", () => confirmGrievance(true));
grievanceConfirmNo.addEventListener("click", () => confirmGrievance(false));

// Demo without a mic: runs the Talliki Vandanam flow with canned answers.
demoBtn.addEventListener("click", () => {
  transcriptEl.textContent = "ప్రదర్శన: నాకు తల్లికి వందనం వస్తుందా?";
  const s = SCHEMES[0];
  startSchemeFlow(s);
  answers = { children: true, count: 2 };
  questionIndex = s.questions.length;
  finishFlow();
});

// Demo without a mic: runs the Annadata Sukhibhava flow with canned answers.
demoBtn2.addEventListener("click", () => {
  transcriptEl.textContent = "ప్రదర్శన: నాకు అన్నదాత సుఖీభవ వస్తుందా?";
  const s = SCHEMES.find((x) => x.id === "annadata-sukhibhava");
  startSchemeFlow(s);
  answers = { farmer: true, land: true };
  questionIndex = s.questions.length;
  finishFlow();
});

populateGrievanceSchemes();
renderGrievances();
renderSchemes();
