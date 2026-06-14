const bcrypt = require("bcryptjs");
const express = require("express");
const { z } = require("zod");
const { pool } = require("../db/pool");
const { requireAuth } = require("../middleware/auth");
const { signToken } = require("../utils/tokens");

const router = express.Router();

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(100)
});

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1)
});

router.post("/register", async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const existing = await pool.query("SELECT id FROM users WHERE email = $1", [input.email.toLowerCase()]);

    if (existing.rowCount) {
      return res.status(409).json({ error: "An account with this email already exists." });
    }

    const passwordHash = await bcrypt.hash(input.password, 12);
    const result = await pool.query(
      "INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at",
      [input.name, input.email.toLowerCase(), passwordHash]
    );
    const user = result.rows[0];

    return res.status(201).json({ user, token: signToken(user) });
  } catch (error) {
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await pool.query(
      "SELECT id, name, email, password_hash, created_at FROM users WHERE email = $1",
      [input.email.toLowerCase()]
    );

    if (!result.rowCount) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const user = result.rows[0];
    const passwordOk = await bcrypt.compare(input.password, user.password_hash);

    if (!passwordOk) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    delete user.password_hash;
    return res.json({ user, token: signToken(user) });
  } catch (error) {
    return next(error);
  }
});

router.get("/me", requireAuth, (req, res) => {
  return res.json({ user: req.user });
});

module.exports = router;
