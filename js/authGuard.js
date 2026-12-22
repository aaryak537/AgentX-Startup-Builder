import { auth } from "../firebase/firebaseConfig.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

onAuthStateChanged(auth, (user) => {
  if (!user) {
    const returnTo = encodeURIComponent(location.pathname.split("/").pop() || "overview.html");
    location.replace(`loginPage.html?returnTo=${returnTo}`);
    return;
  }
  document.documentElement.dataset.authenticated = "true";
  document.dispatchEvent(new CustomEvent("agentx:authenticated", { detail: { uid: user.uid } }));
});

const logoutButton = document.getElementById("logoutBtn");
if (logoutButton) {
  logoutButton.addEventListener("click", async (event) => {
    event.preventDefault();
    await (await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js")).signOut(auth);
    location.replace("loginPage.html");
  });
}
