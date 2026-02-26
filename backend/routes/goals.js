const express = require("express");
const Goal = require("../models/Goal");
const Activity = require("../models/Activity");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

function getPeriod(type) {
  const now = new Date();
  if (type === "monthly") {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    return { start, end };
  }
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekday = start.getDay();
  const diffToMonday = (weekday + 6) % 7;
  start.setDate(start.getDate() - diffToMonday);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return { start, end };
}

router.get("/", async (req, res) => {
  try {
    const userId = req.userId;

    const goals = await Goal.find({ userId, archived: false })
      .sort({ createdAt: 1 })
      .lean();

    if (!goals.length) {
      return res.json([]);
    }

    const orConditions = goals.map((g) => ({ category: g.category || "General" }));
    const { start, end } = getPeriod("weekly");
    const { start: monthStart, end: monthEnd } = getPeriod("monthly");

    const allActivities = await Activity.find({
      userId,
      startedAt: { $gte: monthStart, $lt: monthEnd },
      $or: orConditions,
    }).lean();

    const bucket = {};
    for (const a of allActivities) {
      const cat = a.category || "General";
      if (!bucket[cat]) {
        bucket[cat] = { weeklyMinutes: 0, monthlyMinutes: 0 };
      }
      const started = new Date(a.startedAt);
      const minutes = a.durationMinutes || 0;
      if (started >= start && started < end) {
        bucket[cat].weeklyMinutes += minutes;
      }
      bucket[cat].monthlyMinutes += minutes;
    }

    const enriched = goals.map((g) => {
      const stats = bucket[g.category || "General"] || {
        weeklyMinutes: 0,
        monthlyMinutes: 0,
      };
      const actualMinutes =
        g.type === "weekly" ? stats.weeklyMinutes : stats.monthlyMinutes;
      const progressPct = g.targetMinutes
        ? Math.min(100, Math.round((actualMinutes / g.targetMinutes) * 100))
        : 0;
      return {
        ...g,
        stats: {
          actualMinutes,
          progressPct,
        },
      };
    });

    res.json(enriched);
  } catch (err) {
    console.error("List goals error", err);
    res.status(500).json({ message: "Failed to load goals" });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const userId = req.userId;
    const goals = await Goal.find({ userId, archived: false }).lean();
    
    if (!goals.length) {
      return res.json({ total: 0, completed: 0, inProgress: 0, successRate: 0, categoryStats: {} });
    }

    const { start: weeklyStart, end: weeklyEnd } = getPeriod("weekly");
    const { start: monthlyStart, end: monthlyEnd } = getPeriod("monthly");
    const orConditions = goals.map((g) => ({ category: g.category || "General" }));

    const allActivities = await Activity.find({
      userId,
      startedAt: { $gte: monthlyStart, $lt: monthlyEnd },
      $or: orConditions,
    }).lean();

    const bucket = {};
    for (const a of allActivities) {
      const cat = a.category || "General";
      if (!bucket[cat]) {
        bucket[cat] = { weeklyMinutes: 0, monthlyMinutes: 0 };
      }
      const started = new Date(a.startedAt);
      const minutes = a.durationMinutes || 0;
      if (started >= weeklyStart && started < weeklyEnd) {
        bucket[cat].weeklyMinutes += minutes;
      }
      bucket[cat].monthlyMinutes += minutes;
    }

    let completedCount = 0;
    let inProgressCount = 0;

    const categoryStats = {};

    for (const g of goals) {
      const cat = g.category || "General";
      const stats = bucket[cat] || { weeklyMinutes: 0, monthlyMinutes: 0 };
      const actualMinutes = g.type === "weekly" ? stats.weeklyMinutes : stats.monthlyMinutes;
      const progressPct = g.targetMinutes ? Math.min(100, Math.round((actualMinutes / g.targetMinutes) * 100)) : 0;
      
      if (progressPct >= 100) completedCount++;
      else inProgressCount++;

      if (!categoryStats[cat]) categoryStats[cat] = { target: 0, actual: 0 };
      categoryStats[cat].target += g.targetMinutes || 0;
      categoryStats[cat].actual += actualMinutes;
    }

    const successRate = Math.round((completedCount / goals.length) * 100);

    res.json({
      total: goals.length,
      completed: completedCount,
      inProgress: inProgressCount,
      successRate,
      categoryStats
    });
  } catch (err) {
    console.error("Goals stats error", err);
    res.status(500).json({ message: "Failed to load goals stats" });
  }
});

router.post("/", async (req, res) => {
  try {
    const userId = req.userId;
    const { title, type, category, targetMinutes, notes } = req.body;

    if (!title || !type || !targetMinutes) {
      return res
        .status(400)
        .json({ message: "Title, type and target minutes are required" });
    }

    const goal = await Goal.create({
      userId,
      title,
      type,
      category,
      targetMinutes,
      notes,
    });

    res.status(201).json(goal);
  } catch (err) {
    console.error("Create goal error", err);
    res.status(500).json({ message: "Failed to create goal" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const { title, type, category, targetMinutes, notes, archived } = req.body;

    const goal = await Goal.findOneAndUpdate(
      { _id: id, userId },
      { $set: { title, type, category, targetMinutes, notes, archived } },
      { new: true }
    );

    if (!goal) {
      return res.status(404).json({ message: "Goal not found" });
    }

    res.json(goal);
  } catch (err) {
    console.error("Update goal error", err);
    res.status(500).json({ message: "Failed to update goal" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const deleted = await Goal.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return res.status(404).json({ message: "Goal not found" });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("Delete goal error", err);
    res.status(500).json({ message: "Failed to delete goal" });
  }
});

module.exports = router;

