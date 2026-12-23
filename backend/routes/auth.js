const express = require("express");
const { getAdmin } = require("../../firebase/firebaseAdmin");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();

function firebaseUnavailable(res) {
    return res.status(503).json({
        success: false,
        message: "Firebase Admin is not configured. Set FIREBASE_SERVICE_ACCOUNT_JSON or GOOGLE_APPLICATION_CREDENTIALS on the server."
    });
}

router.post("/verify", async (req, res) => {
    try {
        const { idToken } = req.body || {};
        if (typeof idToken !== "string" || !idToken.trim()) {
            return res.status(400).json({ success: false, message: "ID token is required." });
        }
        const admin = getAdmin();
        if (!admin) return firebaseUnavailable(res);
        const decodedToken = await admin.auth().verifyIdToken(idToken);
        return res.json({
            success: true,
            uid: decodedToken.uid,
            email: decodedToken.email || null,
            name: decodedToken.name || "",
            message: "User verified successfully."
        });
    } catch (error) {
        console.error("[AgentX Auth] Token verification failed:", error.message);
        return res.status(401).json({ success: false, message: "Invalid or expired Firebase ID token." });
    }
});

router.get("/user/:uid", requireAuth, async (req, res) => {
    if (req.params.uid !== req.user.uid) {
        return res.status(403).json({ success: false, message: "You can only view your own account." });
    }
    try {
        const admin = getAdmin();
        if (!admin) return firebaseUnavailable(res);
        const user = await admin.auth().getUser(req.params.uid);
        return res.json({
            success: true,
            user: {
                uid: user.uid,
                email: user.email || null,
                displayName: user.displayName || "",
                emailVerified: user.emailVerified,
                disabled: user.disabled
            }
        });
    } catch (error) {
        console.error("[AgentX Auth] User lookup failed:", error.message);
        return res.status(404).json({ success: false, message: "User not found." });
    }
});

router.get("/", (req, res) => {
    res.json({ success: true, message: "Authentication API running." });
});

module.exports = router;
