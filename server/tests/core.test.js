const test = require("node:test");
const assert = require("node:assert/strict");
const cleanResumeText = require("../utils/resumeCleaner");
const validateResume = require("../utils/resumeValidator");
const { createRateLimiter } = require("../middleware/rateLimitMiddleware");
const ResumeAnalysis = require("../models/ResumeAnalysis");
const User = require("../models/User");
const { evaluateAnswer } = require("../services/groqService");

test("cleanResumeText normalizes whitespace, strips control chars, and truncates", () => {
  const dirty = "Hello\x00\tWorld\r\n\n\n\nSkills:   React";
  const cleaned = cleanResumeText(dirty, 50);
  assert.equal(cleaned.includes("\x00"), false);
  assert.equal(cleaned.includes("Skills: React"), true);

  const longText = "a".repeat(120);
  const truncated = cleanResumeText(longText, 50);
  assert.equal(truncated.startsWith("a".repeat(50)), true);
  assert.equal(truncated.includes("[text truncated for efficiency]"), true);
});

test("validateResume rejects empty, short, and non-resume text", () => {
  assert.equal(validateResume("").isValid, false);
  assert.equal(validateResume("Short text").isValid, false);
  assert.equal(
    validateResume("This is a long random essay about cooking pasta and gardening in the backyard during summer weekends.").isValid,
    false
  );
});

test("validateResume accepts genuine resume text", () => {
  const resume =
    "Experience: Software Engineer at Acme Corp. Education: B.Tech Computer Science. Skills: JavaScript, React, Node.js. Projects: Built REST APIs.";
  assert.equal(validateResume(resume).isValid, true);
});

test("createRateLimiter allows within limit and blocks with 429 when exceeded", () => {
  const limiter = createRateLimiter({ windowMs: 60_000, max: 2, message: "Too fast" });
  const req = { ip: "127.0.0.1" };
  let nextCalls = 0;
  let statusCode = null;
  let jsonBody = null;

  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      jsonBody = body;
      return this;
    }
  };

  limiter(req, res, () => nextCalls++);
  limiter(req, res, () => nextCalls++);
  assert.equal(nextCalls, 2);
  assert.equal(statusCode, null);

  limiter(req, res, () => nextCalls++);
  assert.equal(nextCalls, 2);
  assert.equal(statusCode, 429);
  assert.equal(jsonBody.message, "Too fast");
});

test("ResumeAnalysis schema validates structured skills, questions, and ATS fields", async () => {
  const doc = new ResumeAnalysis({
    extractedText: "Sample resume text",
    targetRole: "Frontend Developer Intern",
    skills: [{ name: "React", score: 90 }],
    atsTips: ["Use standard headings"],
    bulletImprovements: [{ original: "Old", improved: "New", reason: "Metrics" }],
    questions: ["Explain React reconciliation."]
  });

  await assert.doesNotReject(() => doc.validate());
});

test("User pre-save hook hashes password cleanly in Mongoose 9", async () => {
  const u = new User({ name: "Test", email: "test@example.com", password: "secret123" });
  await u.schema.s.hooks.execPre("save", u);
  assert.notEqual(u.password, "secret123");
  assert.equal(await u.matchPassword("secret123"), true);
});

test("evaluateAnswer scores empty or gibberish answers as 0%", async () => {
  const res1 = await evaluateAnswer("Explain CSS Grid", "asdbkhvj");
  assert.equal(res1.score, 0);
  assert.equal(res1.verdict, "Unsatisfactory");
  assert.equal(res1.isRelevant, false);

  const res2 = await evaluateAnswer("Explain CSS Grid", "   ");
  assert.equal(res2.score, 0);
});
