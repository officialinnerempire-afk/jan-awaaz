/* Awaaz Nagar — voice-first civic complaint filing prototype */
/* No secret keys: uses browser SpeechRecognition + SpeechSynthesis */

const issueTypes = {
  "hi-IN": [
    { id: "road", label: "Sadak / Gaddha", keys: ["sadak", "gaddha", "road", "pothole", "सड़क", "गड्ढा"] },
    { id: "water", label: "Pani supply", keys: ["pani", "water", "supply", "पानी"] },
    { id: "garbage", label: "Kachra / Safai", keys: ["kachra", "safai", "garbage", "cleaning", "कचरा", "सफाई"] },
    { id: "light", label: "Street light", keys: ["light", "batti", "street", "बत्ती"] },
    { id: "drain", label: "Naali / Sewer", keys: ["naali", "sewer", "drain", "nali", "नाली"] }
  ],
  "en-IN": [
    { id: "road", label: "Road / Pothole", keys: ["road", "pothole", "sadak", "gaddha"] },
    { id: "water", label: "Water supply", keys: ["water", "pani", "supply"] },
    { id: "garbage", label: "Garbage / Cleaning", keys: ["garbage", "cleaning", "kachra", "safai"] },
    { id: "light", label: "Street light", keys: ["light", "street", "batti"] },
    { id: "drain", label: "Drain / Sewer", keys: ["drain", "sewer", "naali", "nali"] }
  ]
};

function matchIssue(text) {
  const low = (text || "").toLowerCase();
  for (const it of issueTypes[lang]) {
    if (it.keys.some(k => low.includes(k))) return it;
  }
  return null;
}

const strings = {
  "hi-IN": {
    welcome: "Bina form bhare, bolkar apni civic complaint darj karein.",
    supportOk: "Voice supported. Mic button use karein.",
    supportNo: "Is browser mein voice support nahi hai. Text fallback use karein (Chrome/Edge recommended).",
    readBack: "Aapki complaint: {complaint}. Location: {location}. Issue type: {issue}.",
    success: "Aapki complaint darj ho gayi. Reference number save karein.",
    statusFound: "Status: {status}. Last update: {date}.",
    statusNotFound: "Ye reference number nahi mila. Dobara check karein.",
    consentNeeded: "Submit karne ke liye consent zaroori hai."
  },
  "en-IN": {
    welcome: "Report a civic issue by speaking. No forms, no typing.",
    supportOk: "Voice supported. Use the mic buttons.",
    supportNo: "Voice not supported in this browser. Use text fallback (Chrome/Edge recommended).",
    readBack: "Your complaint: {complaint}. Location: {location}. Issue type: {issue}.",
    success: "Your complaint has been submitted. Save the reference number.",
    statusFound: "Status: {status}. Last update: {date}.",
    statusNotFound: "Reference number not found. Please check again.",
    consentNeeded: "Consent is required to submit."
  }
};

let lang = "hi-IN";
let state = {
  issue: null,
  complaint: "",
  location: "",
  ref: null
};

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
const hasSpeech = !!SpeechRecognition;
const synth = window.speechSynthesis;

function $(id) { return document.getElementById(id); }

function showStep(id) {
  document.querySelectorAll("main .card").forEach(c => c.classList.add("hidden"));
  $(id).classList.remove("hidden");
}

function t(key, vars = {}) {
  let s = strings[lang][key] || key;
  Object.keys(vars).forEach(k => { s = s.replace("{" + k + "}", vars[k]); });
  return s;
}

function speak(text) {
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  synth.cancel();
  synth.speak(u);
}

function listen(targetInput, statusEl, onResult) {
  if (!hasSpeech) {
    statusEl.textContent = strings[lang].supportNo;
    return;
  }
  const rec = new SpeechRecognition();
  rec.lang = lang;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  statusEl.textContent = "Listening...";
  rec.onresult = (e) => {
    const text = e.results[0][0].transcript.trim();
    if (targetInput) targetInput.value = text;
    statusEl.textContent = text ? "Heard: " + text : "No speech detected.";
    if (onResult) onResult(text);
  };
  rec.onerror = (e) => {
    if (e.error === "not-allowed") {
      statusEl.textContent = "Mic permission blocked. Allow microphone in browser site settings, then retry.";
    } else {
      statusEl.textContent = "Error: " + e.error + ". Try again or type.";
    }
  };
  rec.onend = () => {
    if (statusEl.textContent === "Listening...") statusEl.textContent = "No speech detected. Try again.";
  };
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ audio: true })
      .then(() => { try { rec.start(); } catch (err) { statusEl.textContent = "Could not start mic."; } })
      .catch(() => { statusEl.textContent = "Mic permission blocked. Allow microphone in browser site settings, then retry."; });
  } else {
    try { rec.start(); } catch (err) { statusEl.textContent = "Could not start mic."; }
  }
}

function renderIssueGrid() {
  const grid = $("issueGrid");
  grid.innerHTML = "";
  issueTypes[lang].forEach(it => {
    const btn = document.createElement("button");
    btn.className = "issue-btn";
    btn.textContent = it.label;
    btn.dataset.id = it.id;
    btn.addEventListener("click", () => {
      document.querySelectorAll(".issue-btn").forEach(b => b.classList.remove("selected"));
      btn.classList.add("selected");
      state.issue = it.id;
      state.issueLabel = it.label;
      $("issueNext").disabled = false;
    });
    grid.appendChild(btn);
  });
}

function updateLang() {
  lang = $("lang").value;
  document.documentElement.lang = lang.startsWith("hi") ? "hi" : "en";
  $("welcomeText").textContent = t("welcome");
  $("supportNote").textContent = hasSpeech ? t("supportOk") : t("supportNo");
  renderIssueGrid();
}

function genRef() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const date = d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate());
  const rand = Math.floor(1000 + Math.random() * 9000);
  return "AWZ-" + date + "-" + rand;
}

function saveComplaint() {
  const record = {
    ref: state.ref,
    issue: state.issue,
    issueLabel: state.issueLabel,
    complaint: state.complaint,
    location: state.location,
    lang: lang,
    status: "Submitted",
    date: new Date().toLocaleString()
  };
  const list = JSON.parse(localStorage.getItem("awaaz_complaints") || "[]");
  list.unshift(record);
  localStorage.setItem("awaaz_complaints", JSON.stringify(list));
}

function findComplaint(ref) {
  const list = JSON.parse(localStorage.getItem("awaaz_complaints") || "[]");
  return list.find(c => c.ref.toLowerCase() === ref.toLowerCase().trim());
}

function buildReview() {
  $("reviewBox").innerHTML = `
    <div><b>Issue type:</b> ${state.issueLabel || "-"}</div>
    <div><b>Complaint:</b> ${state.complaint || "-"}</div>
    <div><b>Location:</b> ${state.location || "-"}</div>
  `;
  $("submitBtn").disabled = !($("consentBox").checked && state.complaint && state.location);
}

// Event wiring
$("lang").addEventListener("change", updateLang);

$("startBtn").addEventListener("click", () => showStep("step-issue"));
$("statusBtn").addEventListener("click", () => showStep("step-status"));
$("statusFromSuccess").addEventListener("click", () => showStep("step-status"));

$("issueBack").addEventListener("click", () => showStep("step-welcome"));
$("issueNext").addEventListener("click", () => showStep("step-complaint"));
$("issueVoiceBtn").addEventListener("click", () => {
  listen(null, $("issueTranscript"), (text) => {
    const match = matchIssue(text);
    if (match) {
      document.querySelectorAll(".issue-btn").forEach(b => b.classList.remove("selected"));
      const btn = document.querySelector(`.issue-btn[data-id="${match.id}"]`);
      if (btn) btn.classList.add("selected");
      state.issue = match.id;
      state.issueLabel = match.label;
      $("issueNext").disabled = false;
      speak((lang === "hi-IN" ? "Issue type selected: " : "Issue type selected: ") + match.label);
    } else if (text) {
      $("issueTranscript").textContent = "Heard: " + text + ". No exact match — please choose below.";
    } else {
      $("issueTranscript").textContent = "No speech detected. Try again or choose below.";
    }
  });
});

$("complaintBack").addEventListener("click", () => showStep("step-issue"));
$("complaintNext").addEventListener("click", () => {
  state.complaint = $("complaintText").value.trim();
  if (!state.complaint) return;
  showStep("step-location");
});
$("complaintVoiceBtn").addEventListener("click", () => {
  listen($("complaintText"), $("complaintStatus"), (text) => {
    $("complaintNext").disabled = !text;
  });
});
$("complaintText").addEventListener("input", () => {
  $("complaintNext").disabled = !$("complaintText").value.trim();
});

$("locationBack").addEventListener("click", () => showStep("step-complaint"));
$("locationNext").addEventListener("click", () => {
  state.location = $("locationText").value.trim();
  if (!state.location) return;
  buildReview();
  showStep("step-review");
});
$("locationVoiceBtn").addEventListener("click", () => {
  listen($("locationText"), $("locationStatus"), (text) => {
    $("locationNext").disabled = !text;
    if (text) speak((lang === "hi-IN" ? "Location: " : "Location: ") + text);
  });
});
$("locationText").addEventListener("input", () => {
  $("locationNext").disabled = !$("locationText").value.trim();
});

$("readBackBtn").addEventListener("click", () => {
  speak(t("readBack", { complaint: state.complaint, location: state.location, issue: state.issueLabel }));
});

$("consentBox").addEventListener("change", buildReview);
$("reviewBack").addEventListener("click", () => showStep("step-location"));
$("submitBtn").addEventListener("click", () => {
  if (!$("consentBox").checked) { alert(t("consentNeeded")); return; }
  state.ref = genRef();
  saveComplaint();
  $("refNumber").textContent = state.ref;
  $("successText").textContent = t("success");
  showStep("step-success");
});

$("newBtn").addEventListener("click", () => {
  state = { issue: null, complaint: "", location: "", ref: null };
  $("complaintText").value = "";
  $("locationText").value = "";
  $("consentBox").checked = false;
  $("issueNext").disabled = true;
  $("complaintNext").disabled = true;
  $("locationNext").disabled = true;
  document.querySelectorAll(".issue-btn").forEach(b => b.classList.remove("selected"));
  showStep("step-welcome");
});

$("statusCheckBtn").addEventListener("click", () => {
  const ref = $("statusInput").value.trim();
  const rec = findComplaint(ref);
  if (rec) {
    $("statusResult").innerHTML = t("statusFound", { status: rec.status, date: rec.date });
  } else {
    $("statusResult").textContent = t("statusNotFound");
  }
});
$("statusVoiceBtn").addEventListener("click", () => {
  listen($("statusInput"), $("statusVoiceStatus"), (text) => {
    if (text) $("statusCheckBtn").click();
  });
});
$("statusBack").addEventListener("click", () => showStep("step-welcome"));

$("errorBack").addEventListener("click", () => showStep("step-welcome"));

// Init
updateLang();