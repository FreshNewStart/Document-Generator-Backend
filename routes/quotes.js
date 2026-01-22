import express from "express";
import Quote from "../models/Quote.js";
import { cleanText } from "../ai/textCleaner.js";
import generateQuotePdf from "../utils/generateQuotePdf.js";

const router = express.Router();

// Generates a unique quote number like: Q-20251230-001
function generateQuoteNumber() {
  const date = new Date();
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");

  // Random 3-digit number to ensure uniqueness
  const random = String(Math.floor(Math.random() * 900 + 100));

  return `Q-${yyyy}${mm}${dd}-${random}`;
}

// ----------------------------
// CREATE QUOTE
// ----------------------------
router.post("/", async (req, res) => {
  try {
    const {
      clientName,
      attention,
      email,
      date,
      subject,
      scopeOfWorks,
      remarks,
      durationDays,
      costBreakdown,
      subtotal,
      grandTotalWithGST
    } = req.body;

    // 🧠 AI enhancement (FREE, LOCAL)
    // Now fully handles punctuation, capitalization, and bullet/number formatting
    const enhancedScope = cleanText(scopeOfWorks, "scope");
    const enhancedRemarks = cleanText(remarks, "remarks");

    const quoteNumber = generateQuoteNumber(); // <-- generate unique number

    const quote = new Quote({
      clientName,
      attention,
      email,
      date,
      subject,
      scopeOfWorks: {
        original: scopeOfWorks,
        enhanced: enhancedScope
      },
      remarks: {
        original: remarks,
        enhanced: enhancedRemarks
      },
      durationDays,
      costBreakdown,
      subtotal,
      grandTotalWithGST,
      quoteNumber,
      status: "Not Approved"
    });

    await quote.save();

    res.status(201).json(quote);
  } catch (err) {
    console.error("Quote creation failed:", err);
    res.status(500).json({ error: "Failed to create quote" });
  }
});

// ----------------------------
// GET PENDING QUOTES
// ----------------------------
router.get("/pending", async (req, res) => {
  try {
    const quotes = await Quote.find(
      { status: "Not Approved" },
      {
        clientName: 1,
        quoteNumber: 1,
        subject: 1,
        grandTotalWithGST: 1,
        _id: 0
      }
    ).sort({ createdAt: -1 });

    res.json(quotes);
  } catch (err) {
    console.error("Failed to fetch pending quotes:", err);
    res.status(500).json({ error: "Failed to fetch pending quotes" });
  }
});

// ----------------------------
// APPROVE QUOTE
// ----------------------------
router.patch("/approve/:quoteNumber", async (req, res) => {
  try {
    const { quoteNumber } = req.params;

    const quote = await Quote.findOneAndUpdate(
      { quoteNumber },
      { status: "Approved" },
      { new: true }
    );

    if (!quote) {
      return res.status(404).json({ error: "Quote not found" });
    }

    res.json({
      message: "Quote approved successfully",
      quoteNumber: quote.quoteNumber
    });
  } catch (err) {
    console.error("Quote approval failed:", err);
    res.status(500).json({ error: "Failed to approve quote" });
  }
});

// ----------------------------
// GET QUOTE PDF (view inline)
// ----------------------------
router.get("/:quoteNumber/pdf", async (req, res) => {
  try {
    const { quoteNumber } = req.params;

    const quote = await Quote.findOne({ quoteNumber });
    if (!quote) {
      return res.status(404).json({ error: "Quote not found" });
    }

    const pdf = await generateQuotePdf(quote);

    res.set({
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${quoteNumber}.pdf"`
    });

    res.send(pdf);
  } catch (err) {
    console.error("PDF generation failed:", err);
    res.status(500).json({ error: "Failed to generate PDF" });
  }
});

//Client Prefill
router.get("/clients", async (req, res) => {
  try {
    const clients = await Quote.aggregate([
      {
        $group: {
          _id: "$clientName",
          attentions: { $addToSet: "$attention" }
        }
      },
      {
        $project: {
          _id: 0,
          clientName: "$_id",
          attentions: 1
        }
      },
      {
        $sort: { clientName: 1 }
      }
    ]);

    res.status(200).json(clients);
  } catch (err) {
    console.error("Failed to fetch clients and attentions:", err);
    res.status(500).json({ error: "Failed to fetch clients" });
  }
});

// ----------------------------
// GET UNIQUE CLIENT NAMES [Reserve for later use]
// ----------------------------

router.get("/clients/names", async (req, res) => {
  try {
    // Mongoose's distinct ensures no duplicates
    const clientNames = await Quote.distinct("clientName");
    res.status(200).json(clientNames);
  } catch (err) {
    console.error("Failed to fetch unique client names:", err);
    res.status(500).json({ error: "Failed to fetch client names" });
  }
});

router.get("/clients/:clientName/attentions", async (req, res) => {
  try {
    const { clientName } = req.params;

    if (!clientName) {
      return res.status(400).json({ error: "clientName is required" });
    }

    // distinct guarantees no duplicates
    const attentions = await Quote.distinct("attention", {
      clientName
    });

    res.status(200).json(attentions);
  } catch (err) {
    console.error("Failed to fetch attentions:", err);
    res.status(500).json({ error: "Failed to fetch attentions" });
  }
});

router.get("/clients/:clientName/attentions/:attention/latest-email", async (req, res) => {
  try {
    const { clientName, attention } = req.params;

    if (!clientName || !attention) {
      return res.status(400).json({ error: "clientName and attention are required" });
    }

    // Return the correct fields: email + createdAt
    const record = await Quote.findOne(
      { clientName, attention },
      { email: 1, createdAt: 1, _id: 0 } // ✅ email + createdAt
    ).sort({ createdAt: -1 });

    if (!record) {
      return res.status(404).json({ error: "No email found" });
    }

    res.status(200).json({
      clientName,
      attention,
      email: record.email,        // ✅ matches schema
      date: record.createdAt      // ✅ send createdAt as date
    });
  } catch (err) {
    console.error("Failed to fetch latest email:", err);
    res.status(500).json({ error: "Failed to fetch latest email" });
  }
});



// ----------------------------
// GET LATEST QUOTE FOR A CLIENT [Update to all three - 1. ClientName 2. Attention 3. Email]
// ----------------------------
router.get("/latest/:clientName", async (req, res) => {
  try {
    const { clientName } = req.params;

    // Find the most recent quote for this client
    const latestQuote = await Quote.findOne({ clientName })
      .sort({ createdAt: -1 }) // most recent first
      .select({ clientName: 1, attention: 1, email: 1, date: 1 });

    if (!latestQuote) {
      return res.status(404).json({ error: "No quotes found for this client" });
    }

    res.status(200).json(latestQuote);
  } catch (err) {
    console.error("Failed to fetch latest quote:", err);
    res.status(500).json({ error: "Failed to fetch latest quote" });
  }
});


export default router;
