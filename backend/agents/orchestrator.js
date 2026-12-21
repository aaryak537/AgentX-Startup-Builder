const brandingAgent = require("./brandingAgent");
const financeAgent = require("./financeAgent");
const businessAgent = require("./businessAgent");
const websiteAgent = require("./websiteAgent");
const socialAgent = require("./socialAgent");
const competitorAgent = require("./competitor");
const pitchAgent = require("./pitchAgent");
const swotAgent = require("./swotAgent");
const roadmapAgent = require("./roadmap");
const launchAgent = require("./launchAgent");
const legalAgent = require("./legalAgent");
const riskAgent = require("./riskAgent");

const agents = [
    ["branding", "Branding Agent", brandingAgent],
    ["finance", "Finance Agent", financeAgent],
    ["businessPlan", "Business Plan Agent", businessAgent],
    ["website", "Website Agent", websiteAgent],
    ["socialMedia", "Social Media Agent", socialAgent],
    ["competitors", "Competitor Agent", competitorAgent],
    ["pitchDeck", "Pitch Deck Agent", pitchAgent],
    ["swot", "SWOT Agent", swotAgent],
    ["roadmap", "Roadmap Agent", roadmapAgent],
    ["launch", "Launch Agent", launchAgent],
    ["legal", "Legal Agent", legalAgent],
    ["risk", "Risk Agent", riskAgent]
];

function buildContext(input) {
    if (typeof input === "string") return input.trim();
    return [
        `Startup idea: ${input.startupIdea || input.prompt || ""}`,
        input.category ? `Category: ${input.category}` : "",
        input.budget ? `Budget: ${input.budget}` : "",
        input.audience ? `Target audience: ${input.audience}` : "",
        input.location ? `Location: ${input.location}` : "",
        input.additionalDetails ? `Additional details: ${input.additionalDetails}` : ""
    ].filter(Boolean).join("\n");
}

async function runAgent(key, name, handler, context) {
    try {
        const data = await handler(context);
        return { key, success: true, agent: name, data };
    } catch (error) {
        console.error(`[AgentX] ${name} failed:`, error.message);
        return { key, success: false, agent: name, error: error.message };
    }
}

async function generateStartup(input) {
    const startupIdea = buildContext(input);
    if (!startupIdea) throw new Error("A startup idea is required.");

    const startedAt = Date.now();
    const results = [];
    // Limit simultaneous provider requests to avoid exhausting API rate limits.
    const concurrency = Math.max(1, Math.min(6, Number(process.env.AGENT_CONCURRENCY || 4)));

    for (let index = 0; index < agents.length; index += concurrency) {
        const batch = agents.slice(index, index + concurrency);
        const batchResults = await Promise.all(
            batch.map(([key, name, handler]) =>
                runAgent(key, name, handler, startupIdea)
            )
        );
        results.push(...batchResults);
    }

    const data = {};
    for (const result of results) {
        data[result.key] = result.success
            ? result.data
            : { success: false, error: result.error };
    }

    const successfulAgents = results.filter(result => result.success).length;
    return {
        success: successfulAgents > 0,
        startupIdea,
        generatedAt: new Date().toISOString(),
        executionTime: Date.now() - startedAt,
        totalAgents: agents.length,
        successfulAgents,
        failedAgents: agents.length - successfulAgents,
        results: data,
        agentResults: results
    };
}

module.exports = { generateStartup };
