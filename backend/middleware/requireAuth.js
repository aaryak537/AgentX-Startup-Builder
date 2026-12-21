const { getAdmin } = require("../../firebase/firebaseAdmin");

async function requireAuth(req, res, next) {
    try {
        const header = req.headers.authorization || "";
        const match = header.match(/^Bearer\s+(.+)$/i);
        if (!match) {
            return res.status(401).json({ success: false, message: "A Firebase ID token is required." });
        }
        const admin = getAdmin();
        if (!admin) {
            return res.status(503).json({
                success: false,
                message: "Firebase Admin is not configured on the server."
            });
        }
        req.user = await admin.auth().verifyIdToken(match[1]);
        return next();
    } catch (error) {
        console.error("[AgentX Auth] Request authentication failed:", error.message);
        return res.status(401).json({ success: false, message: "Invalid or expired authentication token." });
    }
}

module.exports = requireAuth;
