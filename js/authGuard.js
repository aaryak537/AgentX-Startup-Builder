import { auth } from "../firebase/firebaseConfig.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

// Avoid briefly displaying private workspace content before Firebase restores the session.
document.documentElement.style.visibility = "hidden";

onAuthStateChanged(auth, (user) => {
  if (!user) {
    const page = location.pathname.split("/").pop() || "overview.html";
    const allowed = new Set(["overview.html", "dashboard.html", "branding.html", "financial.html", "kit.html"]);
    const returnTo = allowed.has(page) ? page : "overview.html";
    location.replace(`loginPage.html?returnTo=${encodeURIComponent(returnTo)}`);
    return;
  }

  document.documentElement.dataset.authenticated = "true";
  document.documentElement.style.visibility = "visible";
  document.dispatchEvent(new CustomEvent("agentx:authenticated", {
    detail: { uid: user.uid }
  }));
});

const logoutButton = document.getElementById("logoutBtn");
if (logoutButton) {
  logoutButton.addEventListener("click", async (event) => {
    event.preventDefault();
    logoutButton.setAttribute("aria-busy", "true");
    try {
      await signOut(auth);
      location.replace("loginPage.html");
    } catch (error) {
      console.error("AgentX logout failed:", error);
      logoutButton.removeAttribute("aria-busy");
      alert("Unable to log out. Please try again.");
    }
  });
}
