const mongoose = require("mongoose");

const resumeAnalysisSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    fileName: { type: String, default: "resume.pdf" },
    targetRole: { type: String, default: "" },
    jobDescription: { type: String, default: "" },
    extractedText: { type: String, required: true },
    skills: [
      {
        name: { type: String, required: true },
        score: { type: Number, default: 70 }
      }
    ],
    strengths: [{ type: String }],
    weaknesses: [{ type: String }],
    missingSkills: [{ type: String }],
    recommendations: [{ type: String }],
    atsTips: [{ type: String }],
    bulletImprovements: [
      {
        original: { type: String },
        improved: { type: String },
        reason: { type: String }
      }
    ],
    questions: [{ type: String }],
    readinessScore: { type: Number, default: 70 }
  },
  { timestamps: true }
);

module.exports = mongoose.model("ResumeAnalysis", resumeAnalysisSchema);
