const express = require("express");
const cors = require("cors");
require("dotenv").config();
const connectDB = require("./config/db");
const { createRateLimiter } = require("./middleware/rateLimitMiddleware");

const app = express();
app.set("trust proxy", 1);

// Connect to MongoDB
connectDB();

// Basic security headers
app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  next();
});

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000,http://localhost:5173")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    }
  })
);

app.use(express.json({ limit: "100kb" }));

const authLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 15,
  message: "Too many authentication attempts. Please wait a minute."
});

const apiLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 40,
  message: "Rate limit exceeded. Please wait a minute before retrying."
});

const uploadRoute = require("./routes/uploadRoute");
const authRoute = require("./routes/authRoute");

app.use("/api/auth", authLimiter, authRoute);
app.use("/api", apiLimiter, uploadRoute);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
