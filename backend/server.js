
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const authMiddleware = require("./middleware/auth");
const activityRoutes = require("./routes/activities");
const analyticsRoutes = require("./routes/analytics");
const habitRoutes = require("./routes/habits");
const goalRoutes = require("./routes/goals");
const notificationRoutes = require("./routes/notifications");
const profileRoutes = require("./routes/profile");
const adminRoutes = require("./routes/admin");
const seedRoutes = require("./routes/seed");

const app = express();
app.use(cors());
app.use(express.json());

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => console.log("MongoDB Connected"))
  .catch((err) => console.log(err));

app.get("/", (req, res) => {
  res.send("LifeOS Backend Running");
});

app.use("/api/auth", authRoutes);
app.use("/api/activities", activityRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/habits", habitRoutes);
app.use("/api/goals", goalRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/seed", seedRoutes);

app.get("/api/me", authMiddleware, (req, res) => {
  res.json({ message: "Authenticated", userId: req.userId });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
