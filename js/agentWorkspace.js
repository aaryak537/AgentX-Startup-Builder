import { auth } from "../firebase/firebaseConfig.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const idea = localStorage.getItem("agentx_pending_idea");
const ideaNode = document.getElementById("idea");
const messageNode = document.getElementById("message");
const resultsNode = document.getElementById("results");
const agentLabels = {
  branding:"Branding Agent", finance:"Finance Agent", businessPlan:"Business Plan Agent",
  website:"Website Agent", socialMedia:"Social Media Agent", competitors:"Competitor Agent",
  pitchDeck:"Pitch Deck Agent", swot:"SWOT Agent", roadmap:"Roadmap Agent",
  launch:"Launch Agent", legal:"Legal Agent", risk:"Risk Analysis Agent"
};

function renderResult(label, value, error) {
  const card = document.createElement("article");
  card.className = "agent-run-card";
  const title = document.createElement("h3");
  title.textContent = label;
  const status = document.createElement("div");
  status.className = "agent-run-status" + (error ? " agent-run-error" : "");
  status.textContent = error ? "Needs attention" : "Completed";
  const body = document.createElement("pre");
  body.textContent = error || (typeof value === "string" ? value : JSON.stringify(value, null, 2));
  card.append(title, status, body);
  resultsNode.appendChild(card);
}

async function generate(user) {
  if (!idea || idea.trim().length < 10) {
    messageNode.textContent = "No startup idea was found. Return to the home page and enter your idea.";
    return;
  }
  ideaNode.textContent = "Your idea: " + idea;
  messageNode.textContent = "Your idea is being sent to the 12 specialist agents. This can take a little while.";
  try {
    const token = await user.getIdToken();
    const response = await fetch("/api/agents/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token },
      body: JSON.stringify({ startupIdea: idea })
    });
    const data = await response.json();
    if (!response.ok || !data.success) {
      const failed = data.agentResults || [];
      failed.forEach(item => renderResult(item.agent || item.key, null, item.error || "Agent did not complete."));
      throw new Error(data.message || "The AI agents could not complete this request.");
    }
    const result = data.data || {};
    localStorage.setItem("agentx_ai_startup", JSON.stringify({ idea, generatedAt: data.generatedAt, executionTime: data.executionTime, agentsUsed: data.agentsUsed, totalAgents: data.totalAgents, data: result }));
    Object.entries(agentLabels).forEach(([key, label]) => {
      if (result[key] && result[key].success === false) renderResult(label, null, result[key].error || "Agent failed.");
      else renderResult(label, result[key] ?? "No output returned.", false);
    });
    localStorage.removeItem("agentx_pending_idea");
    messageNode.textContent = data.agentsUsed + " of " + data.totalAgents + " agents completed successfully. Outputs are AI-generated; market and financial claims still require independent verification.";
  } catch (error) {
    messageNode.textContent = error.message || "Unable to reach the AgentX backend. Check your server and AI provider configuration.";
  }
}

onAuthStateChanged(auth, user => {
  if (!user) {
    if (idea) localStorage.setItem("agentx_pending_idea", idea);
    window.location.replace("loginPage.html");
    return;
  }
  if (!window.agentXGenerationStarted) {
    window.agentXGenerationStarted = true;
    generate(user);
  }
});
