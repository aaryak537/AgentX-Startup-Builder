const express = require("express");
const runDocker = require("../sandbox/runner");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
router.use(requireAuth);

router.post("/run", async (req, res, next) => {
    try {
        const { code, language = "javascript" } = req.body || {};
        if (typeof code !== "string" || !code.trim()) {
            return res.status(400).json({ success: false, logs: "Code is required." });
        }
        if (!["javascript", "js"].includes(String(language).toLowerCase())) {
            return res.status(400).json({ success: false, logs: "Only JavaScript is currently supported." });
        }
        if (code.length > 100000) {
            return res.status(413).json({ success: false, logs: "Code exceeds the 100 KB limit." });
        }
        const result = await runDocker(code);
        res.status(result.success ? 200 : 422).json(result);
    } catch (error) { next(error); }
});

module.exports = router;
