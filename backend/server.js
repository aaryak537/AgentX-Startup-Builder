require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const FRONTEND_DIR = path.join(__dirname, "..");
const PORT = Number(process.env.PORT || 3000);

app.disable("x-powered-by");
app.use(cors({
    origin: process.env.CORS_ORIGIN
        ? process.env.CORS_ORIGIN.split(",").map(value => value.trim())
        : false,
    credentials: true
}));
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// API routes must be registered after the body parsers.
app.use("/api/auth", require("./routes/auth"));
app.use("/api/startup", require("./routes/startup"));
app.use("/api/agents", require("./routes/agents"));
app.use("/api/export", require("./routes/export"));
app.use("/api/code", require("./routes/code"));
app.use("/api", require("./routes/chatbotRoutes"));

// Serve the existing root-level frontend.
app.use(express.static(FRONTEND_DIR));

app.get("/api/health", (req, res) => {
    res.json({
        success: true,
        status: "running",
        service: "AgentX Backend",
        aiConfigured: Boolean(process.env.OPENROUTER_API_KEY),
        firebaseAdminConfigured: Boolean(
            process.env.FIREBASE_SERVICE_ACCOUNT_JSON ||
            process.env.GOOGLE_APPLICATION_CREDENTIALS
        ),
        time: new Date().toISOString()
    });
});

app.get("/", (req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

app.use((req, res) => {
    res.status(404).json({ success: false, message: "Route not found." });
});

app.use((err, req, res, next) => {
    console.error("[AgentX]", err);
    res.status(err.status || 500).json({
        success: false,
        message: err.status && err.status < 500
            ? err.message
            : "An unexpected server error occurred.",
        ...(process.env.NODE_ENV !== "production" ? { detail: err.message } : {})
    });
});

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`AgentX API listening on port ${PORT}`);
    });
}

module.exports = app;
