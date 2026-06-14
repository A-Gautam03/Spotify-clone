require("dotenv").config();

const adminRoutes =
require("./routes/admin");
const path = require("path");
const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const { ZodError } = require("zod");

const authRoutes = require("./routes/auth");
const libraryRoutes = require("./routes/library");
const musicRoutes = require("./routes/music");

const app = express();
const port = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true, credentials: true }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));

app.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "vibestream", time: new Date().toISOString() });
});

app.use("/api/auth", authRoutes);
app.use("/api/music", musicRoutes);
app.use("/api/library", libraryRoutes);
app.use(
  "/api/admin",
  adminRoutes
);
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "..", "public", "index.html"));
});

app.use((error, req, res, next) => {
  if (error instanceof ZodError) {
    return res.status(400).json({
      error: "Validation failed.",
      details: error.errors.map((item) => `${item.path.join(".")}: ${item.message}`)
    });
  }

  console.error(error);
  return res.status(500).json({ error: "Something went wrong." });
});

app.listen(port, () => {
  console.log(`VibeStream listening on port ${port}`);
});
