import { Router } from "express";
import { prisma } from "./db.js";

export const usersRouter = Router();

// The only user fields that are safe to send to the browser
export const publicUser = {
  id: true,
  username: true,
  displayName: true,
  bio: true,
  avatarUrl: true,
  lastSeen: true,
};

export function addOnline(user) {
  const online = Date.now() - user.lastSeen.getTime() < 30_000;
  return { ...user, online };
}

usersRouter.get("/me", async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select: publicUser,
  });
  res.json(addOnline(user));
});

usersRouter.put("/me", async (req, res) => {
  const displayName = String(req.body?.displayName ?? "").trim();
  const bio = String(req.body?.bio ?? "").trim();
  const avatarUrl = String(req.body?.avatarUrl ?? "").trim();

  if (displayName.length < 1 || displayName.length > 30) {
    return res.status(400).json({ error: "Display name must be 1-30 characters" });
  }
  if (bio.length > 200) {
    return res.status(400).json({ error: "Bio can be at most 200 characters" });
  }
  if (avatarUrl && !/^https?:\/\//.test(avatarUrl)) {
    return res.status(400).json({ error: "Avatar must be a web link (https://...)" });
  }

  const user = await prisma.user.update({
    where: { id: req.userId },
    data: { displayName, bio, avatarUrl },
    select: publicUser,
  });
  res.json(addOnline(user));
});

usersRouter.get("/users", async (req, res) => {
  const users = await prisma.user.findMany({
    where: { id: { not: req.userId } },
    select: publicUser,
    orderBy: { username: "asc" },
  });
  res.json(users.map(addOnline));
});