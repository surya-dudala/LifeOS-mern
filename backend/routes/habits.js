const express = require("express");
const Habit = require("../models/Habit");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

function getDateKey(date) {
  const d = new Date(date);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function calculateStats(completedDates) {
  const set = new Set(completedDates || []);
  if (!set.size) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      completionRateLast30Days: 0,
      todayCompleted: false,
    };
  }

  const today = new Date();
  const todayKey = getDateKey(today);

  let currentStreak = 0;
  let cursor = new Date(today);

  while (set.has(getDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  const sorted = Array.from(set).sort();
  let longestStreak = 1;
  let streak = 1;

  for (let i = 1; i < sorted.length; i += 1) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
    const diffDays = Math.round(
      (curr - prev) / (1000 * 60 * 60 * 24)
    );
    if (diffDays === 1) {
      streak += 1;
    } else {
      longestStreak = Math.max(longestStreak, streak);
      streak = 1;
    }
  }
  longestStreak = Math.max(longestStreak, streak);

  const startOfWindow = new Date(today);
  startOfWindow.setDate(startOfWindow.getDate() - 29);
  let completedInWindow = 0;
  for (let i = 0; i < 30; i += 1) {
    const d = new Date(startOfWindow);
    d.setDate(startOfWindow.getDate() + i);
    if (set.has(getDateKey(d))) {
      completedInWindow += 1;
    }
  }

  const completionRateLast30Days = Math.round(
    (completedInWindow / 30) * 100
  );

  return {
    currentStreak,
    longestStreak,
    completionRateLast30Days,
    todayCompleted: set.has(todayKey),
  };
}

router.get("/", async (req, res) => {
  try {
    const userId = req.userId;
    const habits = await Habit.find({ userId, archived: false })
      .sort({ createdAt: 1 })
      .lean();

    const enriched = habits.map((habit) => ({
      ...habit,
      stats: calculateStats(habit.completedDates),
    }));

    res.json(enriched);
  } catch (err) {
    console.error("List habits error", err);
    res.status(500).json({ message: "Failed to load habits" });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const userId = req.userId;
    const allHabits = await Habit.find({ userId }).lean();
    
    const totalHabits = allHabits.length;
    let activeHabits = 0;
    let pausedHabits = 0;
    let maxStreakOverall = 0;
    let totalCompletionsWindow = 0;
    
    const today = new Date();
    const startOfWindow = new Date(today);
    startOfWindow.setDate(startOfWindow.getDate() - 29);
    
    for (const h of allHabits) {
      if (h.archived) pausedHabits++;
      else activeHabits++;
      
      const set = new Set(h.completedDates || []);
      const sorted = Array.from(set).sort();
      let longestStreak = 1;
      let streak = 1;
      for (let i = 1; i < sorted.length; i += 1) {
        const prev = new Date(sorted[i - 1]);
        const curr = new Date(sorted[i]);
        const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
        if (diffDays === 1) streak += 1;
        else {
          longestStreak = Math.max(longestStreak, streak);
          streak = 1;
        }
      }
      longestStreak = Math.max(longestStreak, streak);
      if (set.size === 0) longestStreak = 0;
      if (longestStreak > maxStreakOverall) maxStreakOverall = longestStreak;
      
      for (let i = 0; i < 30; i += 1) {
        const d = new Date(startOfWindow);
        d.setDate(startOfWindow.getDate() + i);
        if (set.has(getDateKey(d))) {
          totalCompletionsWindow += 1;
        }
      }
    }
    
    const maxPossibleCompletions = activeHabits > 0 ? activeHabits * 30 : 0;
    const overallCompletionRate = maxPossibleCompletions 
      ? Math.round((totalCompletionsWindow / maxPossibleCompletions) * 100) 
      : 0;

    res.json({
      totalHabits,
      activeHabits,
      pausedHabits,
      maxStreakOverall,
      overallCompletionRate
    });
  } catch (err) {
    console.error("Habit stats error", err);
    res.status(500).json({ message: "Failed to load habit stats" });
  }
});

router.post("/", async (req, res) => {
  try {
    const userId = req.userId;
    const { name, color } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Name is required" });
    }

    const habit = await Habit.create({
      userId,
      name,
      color,
    });

    res.status(201).json({
      ...habit.toObject(),
      stats: calculateStats(habit.completedDates),
    });
  } catch (err) {
    console.error("Create habit error", err);
    res.status(500).json({ message: "Failed to create habit" });
  }
});

router.post("/:id/complete", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const { date } = req.body || {};
    const dateKey = getDateKey(date || new Date());

    const habit = await Habit.findOne({ _id: id, userId });
    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    if (!habit.completedDates.includes(dateKey)) {
      habit.completedDates.push(dateKey);
    }

    await habit.save();

    res.json({
      ...habit.toObject(),
      stats: calculateStats(habit.completedDates),
    });
  } catch (err) {
    console.error("Complete habit error", err);
    res.status(500).json({ message: "Failed to mark habit complete" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const { name, color, archived } = req.body;

    const habit = await Habit.findOneAndUpdate(
      { _id: id, userId },
      { $set: { name, color, archived } },
      { new: true }
    );

    if (!habit) {
      return res.status(404).json({ message: "Habit not found" });
    }

    res.json({
      ...habit.toObject(),
      stats: calculateStats(habit.completedDates),
    });
  } catch (err) {
    console.error("Update habit error", err);
    res.status(500).json({ message: "Failed to update habit" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const deleted = await Habit.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return res.status(404).json({ message: "Habit not found" });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("Delete habit error", err);
    res.status(500).json({ message: "Failed to delete habit" });
  }
});

module.exports = router;

