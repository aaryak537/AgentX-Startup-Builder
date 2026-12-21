const express = require("express");
const { generateStartup } = require("../agents/orchestrator");

const router = express.Router();

router.post("/generate", async (req, res, next) => {
    try {
        const { startupIdea, category, budget, audience, location, additionalDetails } = req.body;
        if (typeof startupIdea !== "string" || startupIdea.trim().length < 10) {
            return res.status(400).json({
                success: false,
                message: "Startup idea must contain at least 10 characters."
            });
        }

        const result = await generateStartup({
            startupIdea: startupIdea.trim(),
            category,
            budget,
            audience,
            location,
            additionalDetails
        });

        res.status(result.success ? 200 : 502).json({
            success: result.success,
            generatedAt: result.generatedAt,
            executionTime: result.executionTime,
            agentsUsed: result.successfulAgents,
            totalAgents: result.totalAgents,
            failedAgents: result.failedAgents,
            data: result.results,
            agentResults: result.agentResults
        });
    } catch (error) {
        next(error);
    }
});

router.get("/status", (req, res) => {
    res.json({
        success: true,
        status: "running",
        configured: Boolean(process.env.OPENROUTER_API_KEY)
    });
});

module.exports = router;
