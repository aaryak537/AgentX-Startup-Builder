const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { generateStartup } = require("../agents/orchestrator");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
const databaseDir = path.join(__dirname, "../database");
const databaseFile = path.join(databaseDir, "startups.json");
router.use(requireAuth);

function readStartups() {
    if (!fs.existsSync(databaseDir)) fs.mkdirSync(databaseDir, { recursive: true });
    if (!fs.existsSync(databaseFile)) fs.writeFileSync(databaseFile, "[]", "utf8");
    const value = JSON.parse(fs.readFileSync(databaseFile, "utf8"));
    if (!Array.isArray(value)) throw new Error("Startup database is invalid.");
    return value;
}

function writeStartups(value) {
    const temporary = databaseFile + ".tmp";
    fs.writeFileSync(temporary, JSON.stringify(value, null, 2), "utf8");
    fs.renameSync(temporary, databaseFile);
}

router.post("/generate", async (req, res, next) => {
    try {
        const { startupIdea, category, budget, audience, location, additionalDetails } = req.body || {};
        if (typeof startupIdea !== "string" || startupIdea.trim().length < 10 || startupIdea.length > 5000) {
            return res.status(400).json({ success: false, message: "Startup idea must contain 10–5000 characters." });
        }

        const result = await generateStartup({
            startupIdea: startupIdea.trim(), category, budget, audience, location, additionalDetails
        });

        if (!result.success) {
            return res.status(502).json({
                success: false,
                message: "All AI agents failed. Check OPENROUTER_API_KEY and server logs.",
                generatedAt: result.generatedAt,
                agentsUsed: result.successfulAgents,
                totalAgents: result.totalAgents,
                failedAgents: result.failedAgents,
                data: result.results,
                agentResults: result.agentResults
            });
        }

        const now = new Date().toISOString();
        const startup = {
            id: crypto.randomBytes(12).toString("hex"),
            userId: req.user.uid,
            prompt: startupIdea.trim(),
            createdAt: now,
            updatedAt: now,
            data: result
        };
        const database = readStartups();
        database.push(startup);
        writeStartups(database);

        return res.status(201).json({
            success: true,
            message: "AI startup generated and saved.",
            startupId: startup.id,
            generatedAt: result.generatedAt,
            executionTime: result.executionTime,
            agentsUsed: result.successfulAgents,
            totalAgents: result.totalAgents,
            failedAgents: result.failedAgents,
            data: result.results,
            agentResults: result.agentResults
        });
    } catch (error) { next(error); }
});

router.get("/status", (req, res) => {
    res.json({
        success: true,
        status: "running",
        configured: Boolean(process.env.OPENROUTER_API_KEY),
        agents: 12
    });
});

module.exports = router;
