const express = require("express");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { generateStartup } = require("../agents/orchestrator");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
const DATABASE_DIR = path.join(__dirname, "../database");
const DATABASE_FILE = path.join(DATABASE_DIR, "startups.json");

if (!fs.existsSync(DATABASE_DIR)) fs.mkdirSync(DATABASE_DIR, { recursive: true });
if (!fs.existsSync(DATABASE_FILE)) fs.writeFileSync(DATABASE_FILE, "[]", "utf8");

function loadDatabase() {
    const parsed = JSON.parse(fs.readFileSync(DATABASE_FILE, "utf8"));
    if (!Array.isArray(parsed)) throw new Error("Startup database format is invalid.");
    return parsed;
}

function saveDatabase(data) {
    const temporaryFile = `${DATABASE_FILE}.tmp`;
    fs.writeFileSync(temporaryFile, JSON.stringify(data, null, 2), "utf8");
    fs.renameSync(temporaryFile, DATABASE_FILE);
}

function validatePrompt(prompt) {
    if (typeof prompt !== "string") return "Prompt must be text.";
    if (prompt.trim().length < 10) return "Prompt must contain at least 10 characters.";
    if (prompt.trim().length > 5000) return "Prompt cannot exceed 5000 characters.";
    return null;
}

function ownedStartup(database, id, uid) {
    return database.find(item => item.id === id && item.userId === uid);
}

router.use(requireAuth);

router.post("/generate", async (req, res, next) => {
    try {
        const { prompt, startupIdea, category, budget, audience, location, additionalDetails } = req.body || {};
        const idea = prompt || startupIdea;
        const validationError = validatePrompt(idea);
        if (validationError) return res.status(400).json({ success: false, message: validationError });

        const generated = await generateStartup({ startupIdea: idea, category, budget, audience, location, additionalDetails });
        if (!generated.success) {
            return res.status(502).json({
                success: false,
                message: "All startup agents failed. Check AI provider configuration and server logs.",
                generation: generated
            });
        }

        const startup = {
            id: crypto.randomBytes(12).toString("hex"),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            userId: req.user.uid,
            prompt: idea.trim(),
            startupName: generated.results.branding || null,
            data: generated
        };
        const database = loadDatabase();
        database.push(startup);
        saveDatabase(database);
        return res.status(201).json({ success: true, message: "Startup generated and saved.", startup });
    } catch (error) { next(error); }
});

router.get("/all", (req, res, next) => {
    try {
        const startups = loadDatabase()
            .filter(item => item.userId === req.user.uid)
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        res.json({ success: true, total: startups.length, startups });
    } catch (error) { next(error); }
});

router.get("/search/query", (req, res, next) => {
    try {
        const query = String(req.query.q || "").toLowerCase().trim();
        if (!query) return res.status(400).json({ success: false, message: "Search query is required." });
        const startups = loadDatabase().filter(item =>
            item.userId === req.user.uid &&
            ((item.prompt || "").toLowerCase().includes(query) ||
             String(item.startupName || "").toLowerCase().includes(query))
        );
        res.json({ success: true, total: startups.length, startups });
    } catch (error) { next(error); }
});

router.get("/stats/summary", (req, res, next) => {
    try {
        const startups = loadDatabase().filter(item => item.userId === req.user.uid);
        const today = new Date().toDateString();
        res.json({
            success: true,
            stats: {
                totalStartups: startups.length,
                today: startups.filter(item => new Date(item.createdAt).toDateString() === today).length
            }
        });
    } catch (error) { next(error); }
});

router.get("/:id", (req, res, next) => {
    try {
        const startup = ownedStartup(loadDatabase(), req.params.id, req.user.uid);
        if (!startup) return res.status(404).json({ success: false, message: "Startup not found." });
        res.json({ success: true, startup });
    } catch (error) { next(error); }
});

router.put("/update/:id", (req, res, next) => {
    try {
        const database = loadDatabase();
        const index = database.findIndex(item => item.id === req.params.id && item.userId === req.user.uid);
        if (index < 0) return res.status(404).json({ success: false, message: "Startup not found." });
        const { prompt, data } = req.body || {};
        if (prompt !== undefined && (typeof prompt !== "string" || prompt.trim().length < 1 || prompt.length > 5000)) {
            return res.status(400).json({ success: false, message: "Invalid prompt." });
        }
        if (data !== undefined && (!data || typeof data !== "object" || Array.isArray(data))) {
            return res.status(400).json({ success: false, message: "Startup data must be an object." });
        }
        database[index] = {
            ...database[index],
            ...(prompt !== undefined ? { prompt: prompt.trim() } : {}),
            ...(data !== undefined ? { data } : {}),
            updatedAt: new Date().toISOString()
        };
        saveDatabase(database);
        res.json({ success: true, message: "Startup updated.", startup: database[index] });
    } catch (error) { next(error); }
});

router.delete("/delete/:id", (req, res, next) => {
    try {
        const database = loadDatabase();
        const filtered = database.filter(item => !(item.id === req.params.id && item.userId === req.user.uid));
        if (filtered.length === database.length) {
            return res.status(404).json({ success: false, message: "Startup not found." });
        }
        saveDatabase(filtered);
        res.json({ success: true, message: "Startup deleted." });
    } catch (error) { next(error); }
});

module.exports = router;
