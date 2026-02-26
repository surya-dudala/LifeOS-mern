const express = require("express");
const Notification = require("../models/Notification");
const Activity = require("../models/Activity");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const userId = req.userId;
    const notifications = await Notification.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.json(notifications);
  } catch (err) {
    console.error("List notifications error", err);
    res.status(500).json({ message: "Failed to load notifications" });
  }
});

router.post("/:id/read", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const notif = await Notification.findOneAndUpdate(
      { _id: id, userId },
      { $set: { read: true } },
      { new: true }
    );
    if (!notif) {
      return res.status(404).json({ message: "Notification not found" });
    }
    res.json(notif);
  } catch (err) {
    console.error("Mark notification read error", err);
    res.status(500).json({ message: "Failed to update notification" });
  }
});

router.post("/generate-weekly-summary", async (req, res) => {
  try {
    const userId = req.userId;
    const now = new Date();
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const weekday = startOfWeek.getDay();
    const diffToMonday = (weekday + 6) % 7;
    startOfWeek.setDate(startOfWeek.getDate() - diffToMonday);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 7);

    const activities = await Activity.find({
      userId,
      startedAt: { $gte: startOfWeek, $lt: endOfWeek },
    }).lean();

    const totalMinutes = activities.reduce(
      (sum, a) => sum + (a.durationMinutes || 0),
      0
    );

    const byCategory = {};
    for (const a of activities) {
      const cat = a.category || "General";
      byCategory[cat] = (byCategory[cat] || 0) + (a.durationMinutes || 0);
    }

    const topCategories = Object.entries(byCategory)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([cat, minutes]) => `- ${cat}: ${minutes} min`)
      .join("\n");

    const subject = "Your LifeOS weekly productivity summary";
    const intro = `You logged ${totalMinutes} minutes of focused work this week.`;
    const bodyLines = [
      intro,
      "",
      topCategories ? "Top categories:\n" + topCategories : "",
      "",
      "Open LifeOS to see detailed analytics, habits, and goals.",
    ].join("\n");

    const notification = await Notification.create({
      userId,
      type: "summary",
      title: subject,
      body: bodyLines,
    });

    res.status(201).json(notification);
  } catch (err) {
    console.error("Generate weekly summary error", err);
    res.status(500).json({ message: "Failed to generate weekly summary" });
  }
});

module.exports = router;

