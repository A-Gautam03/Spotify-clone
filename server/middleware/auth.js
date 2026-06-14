const jwt = require("jsonwebtoken");
const { pool } = require("../db/pool");

async function requireAuth(req, res, next) {
  const header = req.get("authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: "Authentication required." });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const result = await pool.query("SELECT id, name, email, is_admin, created_at FROM users WHERE id = $1", [payload.sub]);

    if (!result.rowCount) {
      return res.status(401).json({ error: "User no longer exists." });
    }

    req.user = result.rows[0];
    return next();
  } catch (error) {
    return res.status(401).json({ error: "Invalid or expired token." });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user?.is_admin) {
    return res.status(403).json({ error: "Admin access required." });
  }

  return next();
}

module.exports = { requireAuth, requireAdmin };
