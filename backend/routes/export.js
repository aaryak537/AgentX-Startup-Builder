const express = require("express");
const generatePDF = require("../exports/pdf");
const requireAuth = require("../middleware/requireAuth");

const router = express.Router();
router.use(requireAuth);

router.post("/pdf", (req, res, next) => {
    try {
        const startupData = req.body?.startup || req.body?.data || req.body;
        if (!startupData || typeof startupData !== "object" || Array.isArray(startupData)) {
            return res.status(400).json({ success: false, message: "Startup report data is required." });
        }
        generatePDF(startupData, res);
    } catch (error) {
        next(error);
    }
});

module.exports = router;
