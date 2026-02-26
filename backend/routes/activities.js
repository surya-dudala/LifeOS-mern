const express = require("express");
const Activity = require("../models/Activity");
const auth = require("../middleware/auth");

const router = express.Router();

router.use(auth);

router.get("/", async (req, res) => {
  try {
    const userId = req.userId;
    const {
      page = 1,
      limit = 10,
      search = "",
      category,
      dateFrom,
      dateTo,
      sort = "recent",
    } = req.query;

    const pageNum = Number(page) || 1;
    const pageSize = Math.min(Number(limit) || 10, 50);

    const filter = { userId };

    if (search) {
      filter.title = { $regex: search, $options: "i" };
    }

    if (category && category !== "all") {
      filter.category = category;
    }

    if (dateFrom || dateTo) {
      filter.startedAt = {};
      if (dateFrom) {
        filter.startedAt.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        filter.startedAt.$lte = new Date(dateTo);
      }
    }

    const sortOption =
      sort === "durationAsc"
        ? { durationMinutes: 1 }
        : sort === "durationDesc"
        ? { durationMinutes: -1 }
        : { startedAt: -1 };

    const [items, total] = await Promise.all([
      Activity.find(filter)
        .sort(sortOption)
        .skip((pageNum - 1) * pageSize)
        .limit(pageSize),
      Activity.countDocuments(filter),
    ]);

    res.json({
      items,
      total,
      page: pageNum,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    });
  } catch (err) {
    console.error("List activities error", err);
    res.status(500).json({ message: "Failed to load activities" });
  }
});

router.get("/stats", async (req, res) => {
  try {
    const userId = req.userId;
    const activities = await Activity.find({ userId }).lean();
    
    const totalSessions = activities.length;
    const totalMinutes = activities.reduce((sum, a) => sum + (a.durationMinutes || 0), 0);
    const avgSessionMinutes = totalSessions ? Math.round(totalMinutes / totalSessions) : 0;
    
    let longestSession = 0;
    let shortestSession = Infinity;
    
    let under30 = 0;
    let between30And60 = 0;
    let over60 = 0;

    for (const a of activities) {
      const m = a.durationMinutes || 0;
      if (m > longestSession) longestSession = m;
      if (m < shortestSession && m > 0) shortestSession = m;
      
      if (m < 30) under30++;
      else if (m <= 60) between30And60++;
      else over60++;
    }
    
    if (shortestSession === Infinity) shortestSession = 0;

    res.json({
      totalSessions,
      totalMinutes,
      avgSessionMinutes,
      longestSession,
      shortestSession,
      distribution: {
        under30,
        between30And60,
        over60
      }
    });
  } catch (err) {
    console.error("Activity stats error", err);
    res.status(500).json({ message: "Failed to load activity stats" });
  }
});

router.post("/", async (req, res) => {
  try {
    const userId = req.userId;
    const { title, category, durationMinutes, startedAt, endedAt, notes } =
      req.body;

    if (!title || !durationMinutes || !startedAt || !endedAt) {
      return res
        .status(400)
        .json({ message: "Title, duration, start and end time are required" });
    }

    const activity = await Activity.create({
      userId,
      title,
      category,
      durationMinutes,
      startedAt,
      endedAt,
      notes,
    });

    res.status(201).json(activity);
  } catch (err) {
    console.error("Create activity error", err);
    res.status(500).json({ message: "Failed to create activity" });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;
    const updates = req.body;

    const activity = await Activity.findOneAndUpdate(
      { _id: id, userId },
      updates,
      { new: true }
    );

    if (!activity) {
      return res.status(404).json({ message: "Activity not found" });
    }

    res.json(activity);
  } catch (err) {
    console.error("Update activity error", err);
    res.status(500).json({ message: "Failed to update activity" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const userId = req.userId;
    const { id } = req.params;

    const deleted = await Activity.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return res.status(404).json({ message: "Activity not found" });
    }

    res.json({ success: true });
  } catch (err) {
    console.error("Delete activity error", err);
    res.status(500).json({ message: "Failed to delete activity" });
  }
});

module.exports = router;

