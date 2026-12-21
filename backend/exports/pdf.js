const PDFDocument = require("pdfkit");

function toText(value) {
    if (value === null || value === undefined || value === "") return "Not provided.";
    if (typeof value === "string") return value;
    if (typeof value === "number" || typeof value === "boolean") return String(value);
    try { return JSON.stringify(value, null, 2); } catch (_) { return String(value); }
}

function generatePDF(startupData, res) {
    const doc = new PDFDocument({ margin: 48, size: "A4", bufferPages: true });
    const safeName = String(startupData.startupName || startupData.name || "AgentX-Startup")
        .replace(/[^a-z0-9-_]/gi, "-").slice(0, 60);

    res.status(200);
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}-report.pdf"`);
    res.setHeader("Cache-Control", "no-store");
    doc.pipe(res);

    doc.fontSize(24).text("AgentX Startup Report", { align: "center" });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor("#666666")
        .text(`Generated: ${new Date().toLocaleString()}`, { align: "center" });
    doc.fillColor("#111111").moveDown();

    const source = startupData.data?.results || startupData.results || startupData.data || startupData;
    const sections = [
        ["Startup Overview", source.businessPlan || source.overview || startupData.prompt],
        ["Branding", source.branding],
        ["Market & Competitors", source.competitors || source.market],
        ["Financial Plan", source.finance || source.financial],
        ["Website Content", source.website],
        ["Social Media & Marketing", source.socialMedia || source.marketing],
        ["SWOT Analysis", source.swot],
        ["Roadmap", source.roadmap],
        ["Launch Strategy", source.launch],
        ["Legal Checklist", source.legal],
        ["Risk Analysis", source.risk],
        ["Investor Pitch Deck", source.pitchDeck]
    ];

    for (const [heading, content] of sections) {
        doc.fontSize(15).fillColor("#25316D").text(heading);
        doc.moveDown(0.25);
        doc.fontSize(10).fillColor("#222222").text(toText(content), {
            width: 500,
            lineGap: 2
        });
        doc.moveDown();
    }

    doc.end();
}

module.exports = generatePDF;
