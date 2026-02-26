const express = require("express");
const Activity = require("../models/Activity");
const auth = require("../middleware/auth");

const router = express.Router();
router.use(auth);

router.get("/overview", async (req, res) => {
  try {
    const userId = req.userId;
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const startOfWeek = new Date(startOfToday);
    const weekday = startOfWeek.getDay(); // 0 = Sun
    const diffToMonday = (weekday + 6) % 7;
    startOfWeek.setDate(startOfWeek.getDate() - diffToMonday);

    const startOfLastWeek = new Date(startOfWeek);
    startOfLastWeek.setDate(startOfLastWeek.getDate() - 7);

    const startOf30Days = new Date(startOfToday);
    startOf30Days.setDate(startOf30Days.getDate() - 29);

    const activities = await Activity.find({
      userId,
      startedAt: { $gte: startOf30Days },
    }).lean();

    const dayKey = (d) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
        d.getDate()
      ).padStart(2, "0")}`;

    const durationsByDay = {};
    const categoryTotals = {};
    let thisWeekMinutes = 0;
    let lastWeekMinutes = 0;
    
    // For trends
    let last7DaysMinutes = 0;
    let prev7DaysMinutes = 0;
    let last14DaysMinutes = 0;
    let last30DaysMinutes = 0;

    const startOf7Days = new Date(startOfToday);
    startOf7Days.setDate(startOf7Days.getDate() - 6);
    
    const startOf14Days = new Date(startOfToday);
    startOf14Days.setDate(startOf14Days.getDate() - 13);

    const startOfPrev7Days = new Date(startOf7Days);
    startOfPrev7Days.setDate(startOfPrev7Days.getDate() - 7);

    // Deep focus categories assumption
    const focusCategories = ["Work", "Study"];
    let focusMinutes = 0;
    let nonFocusMinutes = 0;

    for (const a of activities) {
      const started = new Date(a.startedAt);
      const m = a.durationMinutes || 0;
      const key = dayKey(started);
      durationsByDay[key] = (durationsByDay[key] || 0) + m;

      const cat = a.category || "General";
      categoryTotals[cat] = (categoryTotals[cat] || 0) + m;

      if (focusCategories.includes(cat)) {
        focusMinutes += m;
      } else {
        nonFocusMinutes += m;
      }

      if (started >= startOfWeek) {
        thisWeekMinutes += m;
      } else if (started >= startOfLastWeek && started < startOfWeek) {
        lastWeekMinutes += m;
      }

      if (started >= startOf7Days) {
        last7DaysMinutes += m;
      } else if (started >= startOfPrev7Days && started < startOf7Days) {
        prev7DaysMinutes += m;
      }

      if (started >= startOf14Days) {
        last14DaysMinutes += m;
      }
      
      if (started >= startOf30Days) {
        last30DaysMinutes += m;
      }
    }

    const weeklyBars = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const key = dayKey(d);
      weeklyBars.push({
        date: d.toISOString(),
        label: d.toLocaleDateString(undefined, { weekday: "short" }),
        minutes: durationsByDay[key] || 0,
      });
    }

    const monthlyPoints = [];
    const dailyActiveMinutesList = [];
    for (let i = 0; i < 30; i += 1) {
      const d = new Date(startOf30Days);
      d.setDate(startOf30Days.getDate() + i);
      const key = dayKey(d);
      const m = durationsByDay[key] || 0;
      monthlyPoints.push({
        date: d.toISOString(),
        label: d.toLocaleDateString(undefined, { month: "short", day: "numeric" }),
        minutes: m,
      });
      if (m > 0) dailyActiveMinutesList.push(m);
    }

    const categories = Object.entries(categoryTotals)
      .map(([name, minutes]) => ({ name, minutes }))
      .sort((a, b) => b.minutes - a.minutes);

    const totalThisWeekTargetMinutes = 7 * 8 * 60;
    const productivityScore = totalThisWeekTargetMinutes
      ? Math.min(100, Math.round((thisWeekMinutes / totalThisWeekTargetMinutes) * 100))
      : 0;

    let deltaPct = null;
    if (lastWeekMinutes > 0) {
      deltaPct = Math.round(((thisWeekMinutes - lastWeekMinutes) / lastWeekMinutes) * 100);
    }

    let trend7DayPct = null;
    if (prev7DaysMinutes > 0) {
      trend7DayPct = Math.round(((last7DaysMinutes - prev7DaysMinutes) / prev7DaysMinutes) * 100);
    }

    // Best and Worst Days (last 30 days)
    const sortedDays = [...monthlyPoints].sort((a, b) => b.minutes - a.minutes);
    const bestDay = sortedDays[0]?.minutes > 0 ? sortedDays[0] : null;
    // Find worst day that > 0, or just the absolute minimum if we want days with 0 included
    const worstDay = [...monthlyPoints].sort((a, b) => a.minutes - b.minutes)[0];

    // Consistency Score (Lower standard deviation = higher score)
    let consistencyScore = 0;
    if (dailyActiveMinutesList.length > 2) {
      const mean = dailyActiveMinutesList.reduce((a, b) => a + b, 0) / dailyActiveMinutesList.length;
      const variance = dailyActiveMinutesList.reduce((acc, val) => acc + Math.pow(val - mean, 2), 0) / dailyActiveMinutesList.length;
      const stdDev = Math.sqrt(variance);
      // Perfect consistency (stdDev = 0) = 100
      // Wide variance (stdDev > mean) = 0
      consistencyScore = Math.max(0, Math.min(100, Math.round(100 - (stdDev / mean) * 100)));
    }

    const insights = [];
    if (thisWeekMinutes === 0) {
      insights.push("No focused sessions logged this week yet. Start with a 25-minute block.");
    } else {
      if (deltaPct !== null) {
        insights.push(
          `You are ${deltaPct >= 0 ? "up" : "down"} ${Math.abs(deltaPct)}% compared to last week in total focus time.`
        );
      }
      if (categories[0]) {
        insights.push(`Most of your focus time this month went into “${categories[0].name}”.`);
      }
      
      const mostProductiveBar = weeklyBars.slice().sort((a, b) => (b.minutes || 0) - (a.minutes || 0))[0];
      if (mostProductiveBar && mostProductiveBar.minutes > 0) {
        insights.push(`You’re most productive on ${mostProductiveBar.label}s.`);
      }

      if (consistencyScore > 80) {
        insights.push(`Incredible consistency! Your daily routine is very stable (Score: ${consistencyScore}/100).`);
      } else if (consistencyScore > 40) {
        insights.push(`Your consistency is okay (${consistencyScore}/100). Try setting regular daily focus hours.`);
      }

      if (focusMinutes > nonFocusMinutes * 2) {
        insights.push(`Great focus! You're spending significantly more time on deep work than general tasks.`);
      }
    }

    const recentActivities = activities
      .slice()
      .sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt))
      .slice(0, 10)
      .map((a) => ({
        id: a._id,
        title: a.title,
        category: a.category || "General",
        durationMinutes: a.durationMinutes || 0,
        startedAt: a.startedAt,
      }));

    res.json({
      weekly: {
        bars: weeklyBars,
        totalMinutes: thisWeekMinutes,
      },
      monthly: {
        points: monthlyPoints,
      },
      categories,
      productivityScore,
      comparison: {
        thisWeekMinutes,
        lastWeekMinutes,
        deltaPct,
      },
      trends: {
        last7DaysMinutes,
        last14DaysMinutes,
        last30DaysMinutes,
        trend7DayPct
      },
      deepInsights: {
        bestDay,
        worstDay,
        consistencyScore,
        focusMinutes,
        nonFocusMinutes
      },
      insights,
      recentActivities,
    });
  } catch (err) {
    console.error("Analytics overview error", err);
    res.status(500).json({ message: "Failed to load analytics" });
  }
});

// Calendar aggregate endpoint
router.get("/calendar", async (req, res) => {
  try {
    const userId = req.userId;
    // For calendar, fetch all activities
    const activities = await Activity.find({ userId }).lean();
    
    const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    
    const daysData = {};
    for (const a of activities) {
      const dbDate = new Date(a.startedAt);
      const key = dayKey(dbDate);
      if (!daysData[key]) {
        daysData[key] = { totalMinutes: 0, count: 0, categories: {} };
      }
      daysData[key].totalMinutes += a.durationMinutes || 0;
      daysData[key].count += 1;
      const cat = a.category || "General";
      daysData[key].categories[cat] = (daysData[key].categories[cat] || 0) + (a.durationMinutes || 0);
    }
    
    res.json(daysData);
  } catch (err) {
    console.error("Analytics calendar error", err);
    res.status(500).json({ message: "Failed to load calendar analytics" });
  }
});

module.exports = router;
