const axios = require("axios");
const MODELS = require("./models");

const BASE_URL = "https://openrouter.ai/api/v1/chat/completions";

async function askAI(prompt, model = MODELS.DEFAULT_MODEL, options = {}) {
    const apiKey = process.env.OPENROUTER_API_KEY;

    if (!apiKey) {
        const error = new Error("OPENROUTER_API_KEY is not configured.");
        error.code = "AI_NOT_CONFIGURED";
        throw error;
    }
    if (typeof prompt !== "string" || !prompt.trim()) {
        throw new Error("AI prompt must be a non-empty string.");
    }

    const response = await axios.post(
        BASE_URL,
        {
            model,
            messages: [
                {
                    role: "system",
                    content: "You are AgentX AI, an expert startup-building assistant. Give practical, clearly structured, evidence-conscious advice. Clearly label assumptions and never invent verified market data."
                },
                { role: "user", content: prompt }
            ],
            temperature: options.temperature ?? 0.65,
            max_tokens: options.maxTokens ?? 3000
        },
        {
            timeout: options.timeout ?? 90000,
            headers: {
                Authorization: `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "X-OpenRouter-Title": "AgentX Startup Builder",
                ...(process.env.OPENROUTER_SITE_URL
                    ? { "HTTP-Referer": process.env.OPENROUTER_SITE_URL }
                    : {})
            }
        }
    );

    const content = response.data?.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
        throw new Error("The AI provider returned an empty response.");
    }
    return content.trim();
}

module.exports = askAI;
