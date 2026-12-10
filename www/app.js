const state = {
  theme: localStorage.getItem("cf_theme") || "dark",
  mode: "lecturer",
  scenario: "General Daily Life",
  replyMode: "both",
  micLang: "en-US",
  speechRate: parseFloat(localStorage.getItem("cf_rate") || "1.0"),
  autoSpeak: localStorage.getItem("cf_autospeak") !== "false",
  apiKey: localStorage.getItem("cf_apikey") || "",
  saved: JSON.parse(localStorage.getItem("cf_saved") || "[]"),
  history: []
};

const el = {
  html: document.documentElement,
  themeToggle: document.getElementById("themeToggle"),
  settingsBtn: document.getElementById("settingsBtn"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  settingsModal: document.getElementById("settingsModal"),
  apiKeyInput: document.getElementById("apiKeyInput"),
  speechRateSelect: document.getElementById("speechRateSelect"),
  autoSpeakCheck: document.getElementById("autoSpeakCheck"),
  scenarioSelect: document.getElementById("scenarioSelect"),
  replyModeSelect: document.getElementById("replyModeSelect"),
  chatMessages: document.getElementById("chatMessages"),
  userInput: document.getElementById("userInput"),
  sendBtn: document.getElementById("sendBtn"),
  micBtn: document.getElementById("micBtn"),
  micLangBtn: document.getElementById("micLangBtn"),
  stopSpeechBtn: document.getElementById("stopSpeechBtn"),
  savedList: document.getElementById("savedList"),
  savedCount: document.getElementById("savedCount"),
  clearSavedBtn: document.getElementById("clearSavedBtn")
};

function applyTheme(theme) {
  state.theme = theme;
  el.html.setAttribute("data-theme", theme);
  localStorage.setItem("cf_theme", theme);
}

applyTheme(state.theme);
el.apiKeyInput.value = state.apiKey;
el.speechRateSelect.value = String(state.speechRate);
el.autoSpeakCheck.checked = state.autoSpeak;

el.themeToggle.addEventListener("click", () => {
  applyTheme(state.theme === "dark" ? "light" : "dark");
});

el.settingsBtn.addEventListener("click", () => el.settingsModal.classList.remove("hidden"));
el.closeSettingsBtn.addEventListener("click", () => el.settingsModal.classList.add("hidden"));

el.saveSettingsBtn.addEventListener("click", () => {
  state.apiKey = el.apiKeyInput.value.trim();
  state.speechRate = parseFloat(el.speechRateSelect.value);
  state.autoSpeak = el.autoSpeakCheck.checked;
  localStorage.setItem("cf_apikey", state.apiKey);
  localStorage.setItem("cf_rate", String(state.speechRate));
  localStorage.setItem("cf_autospeak", String(state.autoSpeak));
  el.settingsModal.classList.add("hidden");
});

document.querySelectorAll(".seg-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".seg-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.mode = btn.dataset.mode;
  });
});

el.scenarioSelect.addEventListener("change", e => { state.scenario = e.target.value; });
el.replyModeSelect.addEventListener("change", e => { state.replyMode = e.target.value; });

document.querySelectorAll(".tab-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach(b => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    btn.classList.add("active");
    document.getElementById(btn.dataset.tab).classList.add("active");
    if (btn.dataset.tab === "savedTab") renderSaved();
  });
});

el.micLangBtn.addEventListener("click", () => {
  if (state.micLang === "en-US") {
    state.micLang = "si-LK";
    el.micLangBtn.dataset.lang = "si-LK";
    el.micLangBtn.textContent = "🇱🇰 Sinhala (si-LK)";
  } else {
    state.micLang = "en-US";
    el.micLangBtn.dataset.lang = "en-US";
    el.micLangBtn.textContent = "🇺🇸 English (en-US)";
  }
});

function speakText(text) {
  if (!("speechSynthesis" in window)) return;
  if (state.replyMode === "text") return;
  window.speechSynthesis.cancel();

  const cleaned = text.replace(/[*#_`]/g, "");
  const utter = new SpeechSynthesisUtterance(cleaned);
  utter.lang = "en-US";
  utter.rate = state.speechRate;
  window.speechSynthesis.speak(utter);
}

el.stopSpeechBtn.addEventListener("click", () => {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
});

function saveItem(content) {
  state.saved.unshift({ content, date: new Date().toLocaleString() });
  localStorage.setItem("cf_saved", JSON.stringify(state.saved));
  updateSavedCount();
}

function updateSavedCount() {
  el.savedCount.textContent = String(state.saved.length);
}

function renderSaved() {
  updateSavedCount();
  if (!state.saved.length) {
    el.savedList.innerHTML = `<p class="hint">No saved phrases yet. Tap "💾 Save" on any tutor message.</p>`;
    return;
  }
  el.savedList.innerHTML = state.saved.map(item => `
    <div class="saved-card">
      <div class="msg-meta">${item.date}</div>
      <div>${item.content.replace(/\n/g, "<br>")}</div>
    </div>
  `).join("");
}

el.clearSavedBtn.addEventListener("click", () => {
  state.saved = [];
  localStorage.setItem("cf_saved", "[]");
  renderSaved();
});

function appendMessage(sender, text, isBot = false) {
  const div = document.createElement("div");
  div.className = `msg ${isBot ? "bot-msg" : "user-msg"}`;

  const showText = !(isBot && state.replyMode === "voice");
  const bodyHtml = showText
    ? `<div class="msg-text">${text.replace(/\n/g, "<br>")}</div>`
    : `<div class="msg-text">🔊 <em>Voice response played (Reply mode: Voice Only)</em></div>`;

  const actionsHtml = isBot ? `
    <div class="msg-actions">
      <button class="mini-btn listen-action">🔊 Listen</button>
      <button class="mini-btn save-action">💾 Save</button>
    </div>` : "";

  div.innerHTML = `<div class="msg-meta">${sender}</div>${bodyHtml}${actionsHtml}`;

  if (isBot) {
    div.querySelector(".listen-action").addEventListener("click", () => {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text.replace(/[*#_`]/g, ""));
      utter.lang = "en-US";
      utter.rate = state.speechRate;
      window.speechSynthesis.speak(utter);
    });
    div.querySelector(".save-action").addEventListener("click", () => {
      saveItem(text);
    });
  }

  el.chatMessages.appendChild(div);
  el.chatMessages.scrollTop = el.chatMessages.scrollHeight;
}

function buildSystemPrompt() {
  return `You are ChatFluent, an encouraging, crystal-clear English speaking lecturer and native conversation partner for a Sinhala-speaking learner who is between beginner and intermediate level.
Current Mode: ${state.mode}
Current Scene/Topic: ${state.scenario}
Rules:
1. If the user asks in Sinhala or asks for an explanation/meaning, explain clearly in simple Sinhala and provide natural English example sentences.
2. If the user speaks/writes in English, respond naturally in fluent, conversational English like a friendly native speaker/lecturer.
3. Never use any artificial daily message limit.
4. At the end of your reply, if the user made any grammar/wording mistakes or could sound more natural, add a short section:
   "Quick Fix: [better English sentence] — [brief Sinhala tip]"
5. Keep responses practical, structured, and easy to read or listen to.`;
}

async function getTutorReply(userText) {
  state.history.push({ role: "user", text: userText });

  if (!state.apiKey) {
    return `You said: "${userText}"\n\nNatural English reply: "That sounds really interesting! Let's practice talking about ${state.scenario} step by step."\n\nසිංහල උපදෙස: ඔබට සැබෑ AI lecturer replies ලබාගන්න Settings (⚙️) තුළ ඔබේ Gemini API Key එක ඇතුළත් කරන්න පුළුවන්. දැනට ඔබට English වලින් තව වාක්‍යයක් කියලා practice කරන්න පුළුවන්!\n\nQuick Fix: Try saying "I want to improve my English speaking skills."`;
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(state.apiKey)}`;
  const contents = state.history.map(item => ({
    role: item.role === "user" ? "user" : "model",
    parts: [{ text: item.text }]
  }));

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: buildSystemPrompt() }] },
      contents
    })
  });

  if (!response.ok) {
    throw new Error(`API error (${response.status})`);
  }

  const data = await response.json();
  const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "No response received.";
  state.history.push({ role: "model", text: reply });
  return reply;
}

async function handleSend() {
  const text = el.userInput.value.trim();
  if (!text) return;
  el.userInput.value = "";
  appendMessage("You", text, false);

  try {
    const reply = await getTutorReply(text);
    appendMessage("ChatFluent", reply, true);
    if (state.autoSpeak) speakText(reply);
  } catch (err) {
    appendMessage("System", `Error: ${err.message}. Check your API key in Settings.`, true);
  }
}

el.sendBtn.addEventListener("click", handleSend);
el.userInput.addEventListener("keydown", e => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend();
  }
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.interimResults = false;

  el.micBtn.addEventListener("click", () => {
    recognition.lang = state.micLang;
    el.micBtn.classList.add("listening");
    el.micBtn.textContent = "🎙️ Listening...";
    recognition.start();
  });

  recognition.onresult = event => {
    const transcript = event.results[0][0].transcript;
    el.userInput.value = transcript;
    handleSend();
  };

  recognition.onerror = () => {
    el.micBtn.classList.remove("listening");
    el.micBtn.textContent = "🎤 Speak";
  };

  recognition.onend = () => {
    el.micBtn.classList.remove("listening");
    el.micBtn.textContent = "🎤 Speak";
  };
} else {
  el.micBtn.addEventListener("click", () => {
    alert("Voice recognition is not supported in this browser view. You can type or use your keyboard mic.");
  });
}

updateSavedCount();
