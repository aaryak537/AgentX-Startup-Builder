import { auth } from "../firebase/firebaseConfig.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  updateProfile,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const byId = (id) => document.getElementById(id);
const setStatus = (message, isError = false) => {
  const status = byId("authStatus");
  if (!status) return;
  status.textContent = message;
  status.hidden = !message;
  status.setAttribute("role", isError ? "alert" : "status");
  status.style.color = isError ? "#ef4444" : "inherit";
};

const friendlyError = (error) => {
  const messages = {
    "auth/email-already-in-use": "An account already exists with this email.",
    "auth/invalid-email": "Enter a valid email address.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/user-not-found": "No account was found with this email.",
    "auth/wrong-password": "Email or password is incorrect.",
    "auth/weak-password": "Use a password with at least 6 characters.",
    "auth/popup-closed-by-user": "The Google sign-in window was closed.",
    "auth/popup-blocked": "Your browser blocked the sign-in window. Allow pop-ups and try again.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
    "auth/too-many-requests": "Too many attempts. Wait a moment and try again."
  };
  return messages[error?.code] || "Authentication failed. Please try again.";
};

const safeReturnPath = () => {
  const requested = new URLSearchParams(location.search).get("returnTo");
  const allowed = new Set(["overview.html", "dashboard.html", "branding.html", "financial.html", "kit.html"]);
  if (!allowed.has(requested)) {
    return "overview.html";
  }
  return requested;
};

const goToWorkspace = () => location.replace(safeReturnPath());

// If a signed-in user opens the login or signup page, send them to the workspace.
onAuthStateChanged(auth, (user) => {
  if (user && (loginForm || signupForm)) goToWorkspace();
});

const loginForm = byId("loginForm");
if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = byId("email")?.value.trim();
    const password = byId("password")?.value;
    if (!email || !password) return setStatus("Enter your email and password.", true);

    const submit = loginForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    setStatus("Signing you in…");
    try {
      const remember = loginForm.querySelector('input[type="checkbox"]')?.checked ?? true;
      await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
      await signInWithEmailAndPassword(auth, email, password);
      goToWorkspace();
    } catch (error) {
      setStatus(friendlyError(error), true);
      if (submit) submit.disabled = false;
    }
  });
}

const signupForm = byId("signupForm");
if (signupForm) {
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const name = byId("fullName")?.value.trim();
    const email = byId("signupEmail")?.value.trim();
    const password = byId("signupPassword")?.value;
    const confirm = byId("confirmPassword")?.value;
    if (!name || !email || !password || !confirm) return setStatus("Complete every field.", true);
    if (password.length < 6) return setStatus("Password must contain at least 6 characters.", true);
    if (password !== confirm) return setStatus("Passwords do not match.", true);

    const submit = signupForm.querySelector('button[type="submit"]');
    if (submit) submit.disabled = true;
    setStatus("Creating your account…");
    try {
      await setPersistence(auth, browserLocalPersistence);
      const credential = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(credential.user, { displayName: name });
      goToWorkspace();
    } catch (error) {
      setStatus(friendlyError(error), true);
      if (submit) submit.disabled = false;
    }
  });
}

const googleButton = byId("googleSignIn");
if (googleButton) {
  googleButton.addEventListener("click", async () => {
    googleButton.disabled = true;
    setStatus("Connecting to Google…");
    try {
      await signInWithPopup(auth, new GoogleAuthProvider());
      goToWorkspace();
    } catch (error) {
      setStatus(friendlyError(error), true);
      googleButton.disabled = false;
    }
  });
}

const resetLink = byId("forgotPassword");
if (resetLink) {
  resetLink.addEventListener("click", async (event) => {
    event.preventDefault();
    const email = byId("email")?.value.trim();
    if (!email) return setStatus("Enter your email first, then select Forgot Password.", true);
    try {
      await sendPasswordResetEmail(auth, email);
      setStatus("Password reset email sent. Check your inbox.");
    } catch (error) {
      setStatus(friendlyError(error), true);
    }
  });
}

const logoutButton = byId("logoutBtn");
if (logoutButton) {
  logoutButton.addEventListener("click", async (event) => {
    event.preventDefault();
    try {
      await signOut(auth);
      location.replace("loginPage.html");
    } catch (error) {
      setStatus(friendlyError(error), true);
    }
  });
}
