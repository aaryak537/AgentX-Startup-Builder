import { auth } from "../firebase/firebaseConfig.js";

const root = document.getElementById("agentx-chatbot");
if (root) {
  root.innerHTML = `
    <button id="chat-toggle" type="button" aria-label="Open AgentX assistant">🤖</button>
    <section id="chat-window" role="dialog" aria-label="AgentX AI Assistant" aria-modal="false">
      <header class="chat-header"><span>🚀 AgentX AI Assistant</span><button id="close-chat" type="button" aria-label="Close chat">×</button></header>
      <div id="messages" aria-live="polite"><div class="bot-message">Hello! Ask me anything about your startup. 🚀</div></div>
      <form class="chat-input" id="chat-form">
        <input id="chat-message" autocomplete="off" maxlength="6000" placeholder="Ask about your startup..." aria-label="Your message" required>
        <button id="send-chat" type="submit" aria-label="Send message">➤</button>
        <button id="voice-chat" type="button" aria-label="Use voice input">🎤</button>
      </form>
    </section>`;
}
const toggle = document.getElementById("chat-toggle");
const panel = document.getElementById("chat-window");
const messages = document.getElementById("messages");
const form = document.getElementById("chat-form");
const input = document.getElementById("chat-message");
const send = document.getElementById("send-chat");

function addMessage(value, kind) {
  const bubble = document.createElement("div");
  bubble.className = kind;
  bubble.textContent = String(value ?? "");
  messages.appendChild(bubble);
  messages.scrollTop = messages.scrollHeight;
}
toggle?.addEventListener("click", () => {
  panel.style.display = "flex";
  input?.focus();
});
document.getElementById("close-chat")?.addEventListener("click", () => {
  panel.style.display = "none";
});

form?.addEventListener("submit", async event => {
  event.preventDefault();
  const message = input.value.trim();
  if (!message || send.disabled) return;
  if (!auth.currentUser) {
    addMessage("Please log in to use your personal startup assistant.", "bot-message");
    return;
  }
  addMessage(message, "user-message");
  input.value = "";
  send.disabled = true;
  const pending = document.createElement("div");
  pending.className = "bot-message";
  pending.textContent = "Thinking…";
  messages.appendChild(pending);
  try {
    const token = await auth.currentUser.getIdToken();
    let startup = {};
    try { startup = JSON.parse(localStorage.getItem("agentx_startup") || "{}"); } catch (_) {}
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
      body: JSON.stringify({ message, startup, lang: "English" })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "The assistant could not respond.");
    pending.textContent = data.reply || "I couldn't create a response. Please try again.";
    if ("speechSynthesis" in window && data.reply) {
      const speech = new SpeechSynthesisUtterance(data.reply);
      speech.lang = "en-US";
      window.speechSynthesis.speak(speech);
    }
  } catch (error) {
    pending.textContent = error.message || "Connection error. Please try again.";
  } finally {
    send.disabled = false;
    input.focus();
    messages.scrollTop = messages.scrollHeight;
  }
});

document.getElementById("voice-chat")?.addEventListener("click", () => {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) {
    addMessage("Voice input is not supported by this browser. You can type your message instead.", "bot-message");
    return;
  }
  const recognition = new Recognition();
  recognition.lang = "en-US";
  recognition.onresult = event => { input.value = event.results[0][0].transcript; input.focus(); };
  recognition.onerror = () => addMessage("Voice input was unavailable. Please type your message.", "bot-message");
  recognition.start();
});
