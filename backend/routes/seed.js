const express = require("express");
const Activity = require("../models/Activity");
const Habit = require("../models/Habit");
const Goal = require("../models/Goal");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

router.post("/generate", async (req, res) => {
  try {
    const userId = req.userId;

    // Optional: check if data already exists to prevent double-seeding unless forced.
    const { force } = req.body;
    
    if (!force) {
      const existingActivities = await Activity.countDocuments({ userId });
      if (existingActivities > 0) {
        return res.status(200).json({ message: "Data already exists. Use force=true to override.", skipped: true });
      }
    }

    // Clean existing dummy data if forced (or just clean all data for this user for a fresh start)
    if (force) {
      await Activity.deleteMany({ userId });
      await Habit.deleteMany({ userId });
      await Goal.deleteMany({ userId });
    }

    const now = new Date();
    
    // --- 1. SEED GOALS ---
    const goalsToCreate = [
      {
        userId,
        title: "Launch MVP",
        description: "Complete and deploy the first version",
        category: "Work",
        targetDate: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000), // 14 days in future
        status: "in-progress",
      },
      {
        userId,
        title: "Run 100km total",
        description: "Monthly goal for distance",
        category: "Health",
        targetDate: new Date(now.getTime() + 5 * 24 * 60 * 60 * 1000),
        status: "in-progress",
      },
      {
        userId,
        title: "Read 3 books",
        description: "Focus on non-fiction",
        category: "Study",
        targetDate: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000), // 2 days overdue
        status: "in-progress",
      },
      {
        userId,
        title: "Organize Garage",
        description: "Throw away old boxes",
        category: "Chores",
        targetDate: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
        status: "completed",
      }
    ];
    await Goal.insertMany(goalsToCreate);

    // --- 2. SEED HABITS ---
    const habitsToCreate = [
      { userId, title: "Read 20 mins", category: "Study", frequency: "daily" },
      { userId, title: "Exercise", category: "Health", frequency: "daily" },
      { userId, title: "Drink Water", category: "Health", frequency: "daily" },
      { userId, title: "Meditate", category: "Health", frequency: "weekly" },
    ];
    const insertedHabits = await Habit.insertMany(habitsToCreate);

    // Generate habit logs and activities for the last 60 days
    const activitiesToCreate = [];
    const habitUpdates = [];

    const categories = ["Work", "Study", "Health", "Chores", "General"];
    const workTitles = ["Deep Work", "Meetings", "Email triage", "Coding", "Design"];
    const studyTitles = ["Read book", "Online Course", "Research", "Documentation"];

    for (let i = 60; i >= 0; i--) {
      const currentDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const isWeekend = currentDay.getDay() === 0 || currentDay.getDay() === 6;

      // --- Habit Logs ---
      for (const habit of insertedHabits) {
        // Random chance to complete a habit (e.g. 70% chance on weekdays, 40% on weekends)
        const chance = isWeekend ? 0.4 : 0.7;
        if (Math.random() < chance) {
          const logDateStr = currentDay.toISOString().split("T")[0];
          // We will build an update query for each habit
          habitUpdates.push({
            updateOne: {
              filter: { _id: habit._id },
              update: { $push: { logs: { date: logDateStr, completed: true } } }
            }
          });
        }
      }

      // --- Activities ---
      // Generate 1 to 4 activities per day (fewer on weekends)
      const numActivities = isWeekend ? Math.floor(Math.random() * 2) + 1 : Math.floor(Math.random() * 3) + 2;
      
      for (let j = 0; j < numActivities; j++) {
        // Pick a random time during the day (between 9 AM and 8 PM)
        const hour = 9 + Math.floor(Math.random() * 11);
        const minute = Math.floor(Math.random() * 60);
        const startedAt = new Date(currentDay.getFullYear(), currentDay.getMonth(), currentDay.getDate(), hour, minute);
        
        // Random duration between 15 and 120 minutes
        const durationMinutes = 15 + Math.floor(Math.random() * 105);
        
        // End time
        const completedAt = new Date(startedAt.getTime() + durationMinutes * 60000);

        // Pick category and title
        let category = categories[Math.floor(Math.random() * categories.length)];
        let title = "Session";
        if (category === "Work") title = workTitles[Math.floor(Math.random() * workTitles.length)];
        else if (category === "Study") title = studyTitles[Math.floor(Math.random() * studyTitles.length)];
        else title = `${category} Session`;

        activitiesToCreate.push({
          userId,
          title,
          category,
          durationMinutes,
          startedAt,
          completedAt,
        });
      }
    }

    // Insert activities
    if (activitiesToCreate.length > 0) {
      await Activity.insertMany(activitiesToCreate);
    }

    // Update habits with their logs
    if (habitUpdates.length > 0) {
      await Habit.bulkWrite(habitUpdates);
    }

    res.json({
      message: "Successfully seeded demo data!",
      stats: {
        activities: activitiesToCreate.length,
        habits: habitsToCreate.length,
        goals: goalsToCreate.length
      }
    });

  } catch (err) {
    console.error("Seed error:", err);
    res.status(500).json({ message: "Failed to seed demo data" });
  }
});

module.exports = router;
