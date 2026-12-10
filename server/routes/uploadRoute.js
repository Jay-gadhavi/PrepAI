require("dotenv").config();
const { analyzeResume, evaluateAnswer, generateQuestions, generateInterviewSummary } = require("../services/groqService");
const cleanResumeText = require("../utils/resumeCleaner");
const validateResume = require("../utils/resumeValidator");
const express = require("express");
const multer = require("multer");
const pdfParse = require("pdf-parse");
const fs = require("fs");
const path = require("path");
const ResumeAnalysis = require("../models/ResumeAnalysis");
const InterviewSession = require("../models/InterviewSession");
const { protect, optionalAuth } = require("../middleware/authMiddleware");

const router = express.Router();
const uploadsDir = path.join(__dirname, "../uploads");

// Ensure uploads directory exists
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + "-" + file.originalname);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf" || file.originalname.toLowerCase().endsWith(".pdf")) {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed."));
    }
  }
});

function cleanupUploadedFile(filePath) {
  if (filePath && fs.existsSync(filePath)) {
    fs.unlink(filePath, (err) => {
      if (err) console.warn("Failed to delete temp upload:", err.message);
    });
  }
}

router.post("/upload", (req, res, next) => {
  upload.single("resume")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.message || "Invalid file upload."
      });
    }
    next();
  });
}, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No PDF file uploaded."
      });
    }

    const dataBuffer = fs.readFileSync(req.file.path);
    let extractedText = "";

    try {
      const pdfData = await pdfParse(dataBuffer);
      extractedText = cleanResumeText(pdfData.text);
    } catch (error) {
      console.log("PDF PARSE ERROR:", error);
      return res.status(400).json({
        success: false,
        message: "Unable to parse PDF text. Please upload a standard PDF file."
      });
    }

    // Validate if the extracted text is actually a candidate resume
    const validation = validateResume(extractedText);
    if (!validation.isValid) {
      return res.status(400).json({
        success: false,
        message: validation.reason
      });
    }

    console.log("\n==========================================");
    console.log(`📄 RESUME TEXT EXTRACTED & VALIDATED (${req.file.originalname}):`);
    console.log("------------------------------------------");
    console.log(extractedText ? extractedText.slice(0, 1000) + (extractedText.length > 1000 ? "\n...[truncated for log]" : "") : "[No text extracted]");
    console.log("==========================================\n");

    res.json({
      success: true,
      fileName: req.file.originalname,
      extractedText
    });
  } catch (error) {
    console.log("UPLOAD ERROR:", error);
    res.status(500).json({
      success: false,
      message: "Upload processing failed."
    });
  } finally {
    cleanupUploadedFile(req.file?.path);
  }
});

router.post("/analyze", optionalAuth, async (req, res) => {
  try {
    const { resumeText, fileName, targetRole, jobDescription } = req.body;
    const limitedResumeText = (resumeText || "").slice(0, 4000);

    console.log("⚡ Triggering Groq AI Resume Analysis...");
    const analysis = await analyzeResume(limitedResumeText, { targetRole, jobDescription });
    console.log("✅ Groq AI Analysis Result:", JSON.stringify(analysis, null, 2));

    const skillScores = (analysis.skills || [])
      .map((s) => (typeof s === "object" && typeof s.score === "number" ? s.score : null))
      .filter((s) => s !== null);
    const readinessScore =
      skillScores.length > 0
        ? Math.round(skillScores.reduce((a, b) => a + b, 0) / skillScores.length)
        : 70;

    // Save Analysis to MongoDB if DB is connected
    let savedRecord = null;
    try {
      savedRecord = await ResumeAnalysis.create({
        userId: req.user ? req.user._id : null,
        fileName: fileName || "resume.pdf",
        targetRole: (targetRole || "").trim(),
        jobDescription: (jobDescription || "").trim(),
        extractedText: limitedResumeText,
        skills: analysis.skills || [],
        strengths: analysis.strengths || [],
        weaknesses: analysis.weaknesses || [],
        missingSkills: analysis.missingSkills || [],
        recommendations: analysis.recommendations || [],
        atsTips: analysis.atsTips || [],
        bulletImprovements: analysis.bulletImprovements || [],
        readinessScore
      });
    } catch (dbErr) {
      console.log("MongoDB Save Note:", dbErr.message);
    }

    res.json({
      success: true,
      analysis,
      analysisId: savedRecord ? savedRecord._id : null
    });
  } catch (error) {
    console.log("ANALYZE ERROR:", error);
    res.status(500).json({
      success: false,
      analysis: null,
      message: "Unable to analyze resume."
    });
  }
});

router.post("/evaluate", optionalAuth, async (req, res) => {
  try {
    const { question, answer, analysisId } = req.body;

    console.log("⚡ Triggering Groq AI Answer Evaluation...");
    const evaluation = await evaluateAnswer(question, answer);
    console.log("✅ Groq Evaluation Result:", JSON.stringify(evaluation, null, 2));

    // Save Interview Session to MongoDB if DB is connected
    let savedSession = null;
    try {
      savedSession = await InterviewSession.create({
        userId: req.user ? req.user._id : null,
        analysisId: analysisId || null,
        question,
        answer,
        score: evaluation.score || 80,
        feedback: evaluation.feedback || []
      });
    } catch (dbErr) {
      console.log("MongoDB Session Save Note:", dbErr.message);
    }

    res.json({
      success: true,
      evaluation,
      sessionId: savedSession ? savedSession._id : null
    });
  } catch (error) {
    console.log("EVALUATE ERROR:", error);
    res.status(500).json({
      success: false,
      evaluation: {
        score: 75,
        feedback: ["Evaluation unavailable. Check server logs."]
      }
    });
  }
});

router.post("/questions", async (req, res) => {
  try {
    const { resumeText, targetRole, mode, difficulty } = req.body;
    const questions = await generateQuestions(resumeText, { targetRole, mode, difficulty });

    res.json({
      success: true,
      questions
    });
  } catch (error) {
    console.log("QUESTIONS ERROR:", error);
    res.status(500).json({
      success: false,
      questions: [],
      message: "Unable to generate questions."
    });
  }
});

// POST /api/interview-summary - Summarize a completed mock interview round
router.post("/interview-summary", optionalAuth, async (req, res) => {
  try {
    const { results } = req.body;
    const summary = await generateInterviewSummary(results);

    res.json({
      success: true,
      summary
    });
  } catch (error) {
    console.log("INTERVIEW SUMMARY ERROR:", error);
    res.status(500).json({
      success: false,
      summary: null,
      message: "Unable to generate interview summary."
    });
  }
});

// GET /api/history - Retrieve authenticated user's past resume analyses and interview sessions
router.get("/history", protect, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Not authenticated",
        analyses: [],
        sessions: []
      });
    }

    const analyses = await ResumeAnalysis.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(10);
    const sessions = await InterviewSession.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(20);

    res.json({
      success: true,
      analyses,
      sessions
    });
  } catch (error) {
    console.log("HISTORY ERROR:", error);
    res.status(500).json({
      success: false,
      analyses: [],
      sessions: []
    });
  }
});

// DELETE /api/history/:id - Delete a saved resume analysis belonging to the authenticated user
router.delete("/history/:id", protect, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: "Not authenticated" });
    }

    const deleted = await ResumeAnalysis.findOneAndDelete({
      _id: req.params.id,
      userId: req.user._id
    });

    if (!deleted) {
      return res.status(404).json({ success: false, message: "Analysis record not found." });
    }

    await InterviewSession.deleteMany({ analysisId: deleted._id, userId: req.user._id });

    res.json({ success: true, message: "Analysis deleted." });
  } catch (error) {
    console.log("DELETE HISTORY ERROR:", error);
    res.status(500).json({ success: false, message: "Unable to delete analysis." });
  }
});

router.get("/test", (req, res) => {
  res.send("Backend API server and MongoDB routes operational.");
});

module.exports = router;