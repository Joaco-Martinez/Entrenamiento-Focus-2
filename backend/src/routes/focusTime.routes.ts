import { createHash } from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { prisma } from "../prisma/client";
import {
  authRequired,
  AuthedRequest,
} from "../common/middlewares/authRequired";
import { adminOnly } from "../common/middlewares/adminOnly";
import { asyncHandler } from "../common/utils/asyncHandler";

const files = new Map([
  ["mac", "31aed23bfdaeeddb77c3d7b8a791ea8078162ca77396a29ebecd7f7ef8116506"],
  [
    "windows",
    "d7b3e5c5acf2f439c83115c1475f25ff2780737d0c9a82b3269c050dc21521b9",
  ],
]);
const upload = multer({
  limits: { fileSize: 16 * 1024 * 1024, files: 1, fields: 0 },
});
export const focusTime = Router();
focusTime.use((_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

focusTime.get(
  "/platforms",
  asyncHandler(async (_, res) => {
    const rows = await prisma.focusInstaller.findMany({
      where: { visible: true },
      select: { platform: true },
    });
    res.json(rows.map((row) => row.platform));
  }),
);

focusTime.get(
  "/manage",
  authRequired,
  adminOnly,
  asyncHandler(async (_, res) => {
    res.json(
      await prisma.focusInstaller.findMany({
        select: { platform: true, visible: true },
      }),
    );
  }),
);
focusTime.post(
  "/visibility/:platform",
  authRequired,
  adminOnly,
  asyncHandler(async (req, res) => {
    if (
      typeof req.body?.visible !== "boolean" ||
      !files.has(req.params.platform)
    )
      return res.sendStatus(400);
    await prisma.focusInstaller.update({
      where: { platform: req.params.platform },
      data: { visible: req.body.visible },
      select: { platform: true },
    });
    res.json({ ok: true });
  }),
);

focusTime.post(
  "/publish/:platform",
  authRequired,
  adminOnly,
  upload.single("zip"),
  asyncHandler(async (req, res) => {
    const platform = req.params.platform;
    if (
      !req.file ||
      !files.has(platform) ||
      createHash("sha256").update(req.file.buffer).digest("hex") !==
        files.get(platform)
    )
      return res.status(400).json({
        message: "Elegí el ZIP original de Focus Time 0.4.0 para este sistema.",
      });
    const archive = new Uint8Array(req.file.buffer);
    await prisma.focusInstaller.upsert({
      where: { platform },
      create: { platform, archive },
      update: { archive },
      select: { platform: true },
    });
    res.json({ ok: true });
  }),
);

focusTime.delete(
  "/publish/:platform",
  authRequired,
  adminOnly,
  asyncHandler(async (req, res) => {
    await prisma.focusInstaller.deleteMany({
      where: { platform: req.params.platform },
    });
    res.json({ ok: true });
  }),
);

focusTime.get(
  "/mine",
  authRequired,
  asyncHandler(async (req: AuthedRequest, res) => {
    const claim = await prisma.focusClaim.findUnique({
      where: { userId: req.user!.sub },
    });
    res.json({ owned: !!claim });
  }),
);

focusTime.post(
  "/claim",
  authRequired,
  asyncHandler(async (req: AuthedRequest, res) => {
    if (!(await prisma.focusInstaller.count({ where: { visible: true } })))
      return res
        .status(409)
        .json({ message: "Descarga temporalmente suspendida." });
    const userId = req.user!.sub;
    await prisma.focusClaim.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
    res.json({ owned: true });
  }),
);

focusTime.get(
  "/download/:platform",
  authRequired,
  asyncHandler(async (req: AuthedRequest, res) => {
    const platform = req.params.platform;
    const claim = await prisma.focusClaim.findUnique({
      where: { userId: req.user!.sub },
    });
    if (!claim) return res.sendStatus(403);
    const file = await prisma.focusInstaller.findUnique({
      where: { platform },
    });
    if (!file?.visible || !files.has(platform)) return res.sendStatus(404);
    res
      .attachment(
        "FocusTime-0.4.0-" +
          (platform === "mac" ? "Mac-Universal" : "Windows-x64") +
          ".zip",
      )
      .send(Buffer.from(file.archive));
  }),
);
