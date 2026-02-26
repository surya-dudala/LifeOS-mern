const express = require("express");
const User = require("../models/User");
const Activity = require("../models/Activity");
const auth = require("../middleware/auth");
const admin = require("../middleware/admin");

const router = express.Router();

router.use(auth, admin);

router.get("/users", async (req, res) => {
  try {
    const users = await User.find({})
      .sort({ createdAt: -1 })
      .select("_id name email role createdAt")
      .lean();
    res.json(users);
  } catch (err) {
    console.error("Admin users error", err);
    res.status(500).json({ message: "Failed to load users" });
  }
});

router.post("/users/:id/role", async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;
    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({ message: "Invalid role" });
    }
    const user = await User.findByIdAndUpdate(
      id,
      { $set: { role } },
      { new: true }
    )
      .select("_id name email role createdAt")
      .lean();
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    res.json(user);
  } catch (err) {
    console.error("Admin update role error", err);
    res.status(500).json({ message: "Failed to update role" });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const [userCount, activityCount] = await Promise.all([
      User.countDocuments({}),
      Activity.countDocuments({}),
    ]);

    const agg = await Activity.aggregate([
      {
        $group: {
          _id: null,
          totalMinutes: { $sum: "$durationMinutes" },
        },
      },
    ]);

    const totalMinutes = agg[0]?.totalMinutes || 0;

    res.json({
      users: userCount,
      activities: activityCount,
      totalMinutes,
    });
  } catch (err) {
    console.error("Admin stats error", err);
    res.status(500).json({ message: "Failed to load stats" });
  }
});

module.exports = router;

