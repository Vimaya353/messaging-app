import { Router } from "express";
import { prisma } from "./db.js";
import { publicUser, addOnline } from "./users.js";

export const conversationsRouter = Router();

const withMembers = { members: { include: { user: { select: publicUser } } } };
const withSender = { sender: { select: { id: true, displayName: true } } };
const MAX_ID = 2147483647;
const isId = (n) => Number.isInteger(n) && n > 0 && n <= MAX_ID;

function formatConversation(conversation) {
  return {
    id: conversation.id,
    name: conversation.name,
    isGroup: conversation.isGroup,
    members: conversation.members.map((m) => addOnline(m.user)),
  };
}

// List my conversations
conversationsRouter.get("/", async (req, res) => {
  const conversations = await prisma.conversation.findMany({
    where: { members: { some: { userId: req.userId } } },
    include: withMembers,
    orderBy: { id: "desc" },
  });
  res.json(conversations.map(formatConversation));
});

// Start a direct chat or a group chat
conversationsRouter.post("/", async (req, res) => {
  const isGroup = req.body?.isGroup === true;
  const name = String(req.body?.name ?? "").trim();
  const userIds = Array.isArray(req.body?.userIds) ? req.body.userIds : [];
  const others = [...new Set(userIds)].filter((id) => isId(id) && id !== req.userId);

  if (others.length === 0) {
    return res.status(400).json({ error: "Pick at least one other user" });
  }
  if (!isGroup && others.length !== 1) {
    return res.status(400).json({ error: "A direct chat has exactly one other user" });
  }
  if (isGroup && (name.length < 1 || name.length > 30)) {
    return res.status(400).json({ error: "Group name must be 1-30 characters" });
  }

  const found = await prisma.user.count({ where: { id: { in: others } } });
  if (found !== others.length) {
    return res.status(404).json({ error: "User not found" });
  }

  const members = {
    create: [req.userId, ...others].map((userId) => ({ userId })),
  };
  let conversation;

  if (isGroup) {
    conversation = await prisma.conversation.create({
      data: { isGroup: true, name, members },
      include: withMembers,
    });
  } else {
    // The same two people always get the same key, so no duplicate chats
    const directKey = [req.userId, others[0]].sort((a, b) => a - b).join("-");
    conversation = await prisma.conversation.upsert({
      where: { directKey },
      update: {},
      create: { directKey, members },
      include: withMembers,
    });
  }

  res.status(201).json(formatConversation(conversation));
});

// Every /:id route below first checks that you belong to the conversation
conversationsRouter.param("id", async (req, res, next, value) => {
  const conversationId = Number(value);
  const member =
    isId(conversationId) &&
    (await prisma.member.findUnique({
      where: {
        userId_conversationId: { userId: req.userId, conversationId },
      },
    }));

  if (!member) {
    return res.status(404).json({ error: "Conversation not found" });
  }
  req.conversationId = conversationId;
  next();
});

conversationsRouter.get("/:id/messages", async (req, res) => {
  const after = Number(req.query.after);
  const hasAfter = isId(after);

  const messages = await prisma.message.findMany({
    where: {
      conversationId: req.conversationId,
      ...(hasAfter && { id: { gt: after } }),
    },
    include: withSender,
    // First load: newest 50. Later: only what is new.
    orderBy: { id: hasAfter ? "asc" : "desc" },
    take: 50,
  });

  res.json(hasAfter ? messages : messages.reverse());
});

conversationsRouter.post("/:id/messages", async (req, res) => {
  const text = String(req.body?.text ?? "").trim();
  const imageData = req.body?.imageData || null;

  if (!text && !imageData) {
    return res.status(400).json({ error: "Message is empty" });
  }
  if (text.length > 1000) {
    return res.status(400).json({ error: "Message is too long" });
  }
  if (
    imageData &&
    (typeof imageData !== "string" ||
      imageData.length > 1_400_000 ||
      !/^data:image\/(png|jpeg|gif|webp);base64,/.test(imageData))
  ) {
    return res.status(400).json({ error: "Image must be PNG, JPG, GIF or WEBP under 1 MB" });
  }

  const message = await prisma.message.create({
    data: {
      text,
      imageData,
      senderId: req.userId,
      conversationId: req.conversationId,
    },
    include: withSender,
  });
  res.status(201).json(message);
});