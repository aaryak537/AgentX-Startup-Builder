const express = require("express");
const chatbot = require("../chatbot/chatbotAgent");
const memory = require("../chatbot/memory");
const detectLanguage = require("../chatbot/language");

const router = express.Router();

router.post("/chat", async (req, res, next) => {
    try {
        const { message, startup, userId = "guest", lang = "English" } = req.body || {};
        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({ success: false, message: "Message is required." });
        }
        if (message.length > 6000) {
            return res.status(413).json({ success: false, message: "Message is too long." });
        }
        if (startup !== undefined && (startup === null || typeof startup !== "object" || Array.isArray(startup))) {
            return res.status(400).json({ success: false, message: "Startup context must be an object." });
        }

        const safeUserId = typeof userId === "string" && userId.trim()
            ? userId.trim().slice(0, 128)
            : "guest";
        const response = await chatbot(message.trim(), startup || {}, detectLanguage(lang));
        memory.saveMemory(safeUserId, message.trim(), response);

        return res.json({ success: true, reply: response });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
