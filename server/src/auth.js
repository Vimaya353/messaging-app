import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "./db.js";

export const authRouter = Router();

function makeToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

function readCredentials(body) {
  const username = String(body?.username ?? "").trim().toLowerCase();
  const password = String(body?.password ?? "");
  return { username, password };
}

authRouter.post("/register", async (req, res) => {
  const { username, password } = readCredentials(req.body);

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return res.status(400).json({ error: "Username: 3-20 letters, numbers or _" });
  }
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: "Password must be 8-72 characters" });
  }

  const passwordHash = await bcrypt.hash(password, 10);

  try {
    const user = await prisma.user.create({
      data: { username, passwordHash, displayName: username },
    });
    res.status(201).json({ token: makeToken(user.id) });
  } catch (error) {
    // P2002 is Prisma's code for "this value must be unique"
    if (error.code === "P2002") {
      return res.status(409).json({ error: "Username is already taken" });
    }
    throw error;
  }
});

authRouter.post("/login", async (req, res) => {
  const { username, password } = readCredentials(req.body);
  const user = await prisma.user.findUnique({ where: { username } });
  const ok = user && (await bcrypt.compare(password, user.passwordHash));

  if (!ok) {
    return res.status(401).json({ error: "Wrong username or password" });
  }
  res.json({ token: makeToken(user.id) });
});

// Middleware: only let logged-in users through
export async function requireAuth(req, res, next) {
  const token = (req.headers.authorization ?? "").replace("Bearer ", "");
  let userId;

  try {
    userId = jwt.verify(token, process.env.JWT_SECRET).userId;
  } catch {
    return res.status(401).json({ error: "Please log in" });
  }

  // Remember when we last heard from this user (for the "online" dot)
  const { count } = await prisma.user.updateMany({
    where: { id: userId },
    data: { lastSeen: new Date() },
  });
  if (count === 0) {
    return res.status(401).json({ error: "Please log in" });
  }

  req.userId = userId;
  next();
}