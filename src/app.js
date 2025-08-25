import express from "express";
import cors from "cors";
import supabase from "./db/index.js";
import authRoutes from "./routes/auth.js";
import userRoutes from "./routes/users.js";
import adminRoutes from "./routes/admin.js";
import ownerRoutes from "./routes/stores.js";
import bcrypt from "bcrypt";

const app = express();

app.use(
  cors({
    origin: process.env.CORS_ORIGIN || "http://localhost:5173",
    credentials: true,
  }),
);
app.use(express.json({ limit: "16kb" }));
app.use(express.urlencoded({ extended: true, limit: "16kb" }));

app.use("/auth", authRoutes);
app.use("/user", userRoutes);
app.use("/admin", adminRoutes);
app.use("/owner", ownerRoutes);

app.get("/", (req, res) => res.send("Server is live"));

export default app;
