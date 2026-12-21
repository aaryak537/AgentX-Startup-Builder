const runDocker = require("../sandbox/runner");
const analyzeError = require("./errorAnalyzer");
const fixCode = require("./codeFixer");

async function retryAgent(code, language = "javascript", maxRetries = 3) {
    if (language.toLowerCase() !== "javascript" && language.toLowerCase() !== "js") {
        throw new Error("The current sandbox supports JavaScript only.");
    }
    let currentCode = code;
    const attemptsAllowed = Math.max(1, Math.min(3, Number(maxRetries) || 3));

    for (let attempt = 1; attempt <= attemptsAllowed; attempt += 1) {
        const result = await runDocker(currentCode);
        if (result.success) {
            return {
                success: true,
                message: "Code executed successfully.",
                code: currentCode,
                output: result.output,
                attempts: attempt
            };
        }
        if (attempt === attemptsAllowed) {
            return {
                success: false,
                message: "Maximum retry limit reached.",
                code: currentCode,
                logs: result.logs,
                attempts: attempt
            };
        }

        const analysis = await analyzeError(result.logs, currentCode, language);
        const proposedFix = await fixCode(currentCode, analysis, language);
        if (typeof proposedFix !== "string" || !proposedFix.trim()) {
            throw new Error("AI code fixer returned an empty result.");
        }
        currentCode = proposedFix
            .replace(/^```(?:javascript|js)?\s*/i, "")
            .replace(/\s*```$/, "")
            .trim();
    }
}

module.exports = retryAgent;
