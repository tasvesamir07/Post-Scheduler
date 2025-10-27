const express = require("express");
const cors = require("cors");
const passport = require("passport");
const path = require("path");
const sequelize = require("./config/db");
require("dotenv").config();
require("./config/passport"); // Import passport config
const { startScheduler } = require("./services/postScheduler");

// Import routes
const authRoutes = require("./routes/auth");
const postRoutes = require("./routes/posts");
const adminRoutes = require("./routes/admin");

const app = express();

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(passport.initialize());

// Serve static files from the 'uploads' directory
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// API Routes
app.use("/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/admin", adminRoutes);

// Sync Database and Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  try {
    // { alter: true } is good for development, but use migrations for production
    await sequelize.sync({ alter: true });
    console.log("Database connected!");
    startScheduler(); // Start the cron job
    console.log(`Server running on http://localhost:${PORT}`);
  } catch (error) {
    console.error("Unable to connect to the database:", error);
  }
});
