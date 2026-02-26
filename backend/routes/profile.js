const express = require("express");
const bcrypt = require("bcryptjs");
const auth = require("../middleware/auth");
const User = require("../models/User");

const router = express.Router();

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const user = await User.findById(req.userId).lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      preferences: user.preferences || {},
      createdAt: user.createdAt,
    });
  } catch (err) {
    console.error("Get profile error", err);
    res.status(500).json({ message: "Failed to load profile" });
  }
});

router.put("/", async (req, res) => {
  try {
    const { name, preferences } = req.body;
    const updates = {};
    if (typeof name === "string") {
      updates.name = name;
    }
    if (preferences && typeof preferences === "object") {
      updates.preferences = {};
      if (preferences.theme) {
        updates.preferences.theme = preferences.theme;
      }
      if (preferences.layoutDensity) {
        updates.preferences.layoutDensity = preferences.layoutDensity;
      }
    }

    const user = await User.findByIdAndUpdate(
      req.userId,
      { $set: updates },
      { new: true }
    ).lean();

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({
      id: user._id,
      name: user.name,
      email: user.email,
      preferences: user.preferences || {},
      createdAt: user.createdAt,
    });
  } catch (err) {
    console.error("Update profile error", err);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

router.post("/password", async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Current and new password are required" });
    }

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const matches = await user.comparePassword(currentPassword);
    if (!matches) {
      return res.status(401).json({ message: "Current password is incorrect" });
    }

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ success: true });
  } catch (err) {
    console.error("Change password error", err);
    res.status(500).json({ message: "Failed to change password" });
  }
});

module.exports = router;

