import express from "express";
import path from "node:path";
import { authRouter, requireAuth } from "./auth.js";
import { usersRouter } from "./users.js";
import { conversationsRouter } from "./conversations.js";

export const app = express();

app.use(express.json({ limit: "2mb" }));

app.use("/api/auth", authRouter);
app.use("/api/conversations", requireAuth, conversationsRouter);
app.use("/api", requireAuth, usersRouter);

// In production, this server also sends the built React app
app.use(express.static(path.join(import.meta.dirname, "../../client/dist")));

// Error handler (must be last, and must have 4 parameters)
app.use((error, req, res, next) => {
  const status = error.status ?? 500;
  if (status === 500) console.error(error);
  res.status(status).json({
    error: status === 500 ? "Something went wrong" : error.message,
  });
});