const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const prisma = require("./config/db");
const AppError = require("./utils/AppError");
const errorHandler = require("./middleware/errorHandler");
const authRoutes = require("./routes/auth.routes");
const categoryRoutes = require("./routes/category.routes");
const videoRoutes = require("./routes/video.routes");
const libraryRoutes = require("./routes/library.routes");
const adminRoutes = require("./routes/admin.routes");

const app = express();

// Trust reverse proxy (needed on Render for accurate rate-limiting IPs)
app.set("trust proxy", 1);

// 1. Security headers & CORS
const allowedOrigins = [
  "http://localhost:5173",
  process.env.CLIENT_URL?.replace(/\/$/, ""),
].filter(Boolean);

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server health checks, Postman, curl (no Origin header)
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes(origin.replace(/\/$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

// 2. Body parser
app.use(express.json({ limit: "1mb" }));

// 3. Basic global rate limiter
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200,
  message: { success: false, message: "Too many requests. Please try again later." },
});
app.use("/api", limiter);

// 4. Health check (confirms server + MySQL connection)
app.get("/api/v1/health", async (req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({
      success: true,
      message: "StudyTube API is running and connected to MySQL",
    });
  } catch (err) {
    console.error("DB_ERROR:", err);
    next(new AppError(`Database connection failed: ${err.message}`, 500));
  }
});

// 5. API routes
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/categories", categoryRoutes);
app.use("/api/v1/videos", videoRoutes);
app.use("/api/v1/library", libraryRoutes);
app.use("/api/v1/admin", adminRoutes);

// 6. 404 handler for unknown routes
app.use((req, res, next) => {
  next(new AppError(`Route not found: ${req.originalUrl}`, 404));
});

// 7. Global error handler (must be last)
app.use(errorHandler);

module.exports = app;