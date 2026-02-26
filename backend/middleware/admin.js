const User = require("../models/User");

async function admin(req, res, next) {
  try {
    const user = await User.findById(req.userId).lean();
    if (!user || user.role !== "admin") {
      return res.status(403).json({ message: "Admin access required" });
    }
    return next();
  } catch (err) {
    return res.status(500).json({ message: "Failed to verify admin" });
  }
}

module.exports = admin;

