import { auth } from "./firebaseConfig.js";
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  GoogleAuthProvider, signInWithPopup, updateProfile, sendPasswordResetEmail,
  setPersistence, browserLocalPersistence, browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const $ = (id) => document.getElementById(id);
const isLogin = Boolean($("loginForm"));
const form = $("loginForm") || $("signupForm");
const message = document.createElement("p");
message.id = "authMessage";
message.setAttribute("role", "status");
message.setAttribute("aria-live", "polite");
message.style.cssText = "margin:12px 0;color:#b91c1c;font-size:14px;line-height:1.5";
form?.insertAdjacentElement("afterend", message);

function showMessage(value, success = false) {
  message.textContent = value;
  message.style.color = success ? "#15803d" : "#b91c1c";
}
function busy(value) {
  ["loginBtn", "signupBtn", "googleLoginBtn", "googleSignupBtn"].forEach(id => {
    const button = $(id);
    if (button) { button.disabled = value; button.setAttribute("aria-busy", String(value)); }
  });
}
function errorText(error) {
  const known = {
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-not-found": "No account exists with this email. Create an account first.",
    "auth/email-already-in-use": "An account already exists. Please log in.",
    "auth/weak-password": "Password must contain at least 6 characters.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/unauthorized-domain": "This website domain is not authorized in Firebase Authentication.",
    "auth/network-request-failed": "Network error. Check your connection and retry."
  };
  return known[error?.code] || error?.message || "Authentication failed. Please try again.";
}
async function complete(user) {
  await user.reload();
  const token = await user.getIdToken(true);
  sessionStorage.setItem("agentx_id_token", token);
  const pendingIdea = localStorage.getItem("agentx_pending_idea");
  window.location.replace(pendingIdea ? "agent-workspace.html" : "overview.html");
}
async function google() {
  busy(true);
  try {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    const result = await signInWithPopup(auth, provider);
    await complete(result.user);
  } catch (error) { showMessage(errorText(error)); }
  finally { busy(false); }
}

form?.addEventListener("submit", async event => {
  event.preventDefault();
  showMessage("");
  busy(true);
  try {
    const email = $("email")?.value.trim();
    const password = $("password")?.value || "";
    if (!email || !password) throw new Error("Enter your email and password.");
    const remember = $("rememberMe");
    await setPersistence(auth, isLogin && remember && !remember.checked
      ? browserSessionPersistence : browserLocalPersistence);

    let credential;
    if (isLogin) {
      credential = await signInWithEmailAndPassword(auth, email, password);
    } else {
      const name = $("fullName")?.value.trim();
      const confirmation = $("confirmPassword")?.value || "";
      if (!name) throw new Error("Enter your full name.");
      if (password.length < 6) throw new Error("Password must contain at least 6 characters.");
      if (password !== confirmation) throw new Error("Passwords do not match.");
      credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
    }
    await complete(credential.user);
  } catch (error) { showMessage(errorText(error)); }
  finally { busy(false); }
});
$("googleLoginBtn")?.addEventListener("click", google);
$("googleSignupBtn")?.addEventListener("click", google);
$("forgotPassword")?.addEventListener("click", async event => {
  event.preventDefault();
  const email = $("email")?.value.trim();
  if (!email) return showMessage("Enter your email address first.");
  try {
    await sendPasswordResetEmail(auth, email);
    showMessage("Password reset email sent. Check your inbox.", true);
  } catch (error) { showMessage(errorText(error)); }
});
