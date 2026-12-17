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

const mac090 = "0277aae8341bf92e98037998270d0d32d9f380a2edeb76e6a533912d0dca6262";
const windows090 = "e5081346cdae44ee2488e90369cf18cf8316b9655d48ab12265df91027e16b37";
const files = new Map([
  ["mac", "31aed23bfdaeeddb77c3d7b8a791ea8078162ca77396a29ebecd7f7ef8116506"],
  [
    "windows",
    "d7b3e5c5acf2f439c83115c1475f25ff2780737d0c9a82b3269c050dc21521b9",
  ],
]);
// AAX is staged privately, then published separately by the administrator.
// Check the ZIP directory for the release payload without extracting any files.
// This is a format check, not verification of a PACE signature.
function isAaxZip(name: string, data: Buffer) {
  if (!/\.zip$/i.test(name) || data.length < 22 || data.readUInt32LE(0) !== 0x04034b50)
    return false;
  const end = data.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0 || end + 22 > data.length || end + 22 + data.readUInt16LE(end + 20) !== data.length)
    return false;
  const count = data.readUInt16LE(end + 10);
  let pos = data.readUInt32LE(end + 16);
  if (pos + data.readUInt32LE(end + 12) !== end) return false;
  let payload = false;
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || data.readUInt32LE(pos) !== 0x02014b50) return false;
    const len = data.readUInt16LE(pos + 28);
    const entry = data.toString("utf8", pos + 46, pos + 46 + len);
    if (
      !entry.startsWith("__MACOSX/") &&
      data.readUInt32LE(pos + 24) > 0 &&
      (/\.(aaxplugin|pkg|exe|msi|dmg)$/i.test(entry) ||
        /\.aaxplugin\/Contents\/MacOS\/[^/]+$/i.test(entry))
    ) payload = true;
    pos += 46 + len + data.readUInt16LE(pos + 30) + data.readUInt16LE(pos + 32);
  }
  return pos === end && payload;
}
function supported(platform: string) {
  return platform === "aax" || files.has(platform);
}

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
      !supported(req.params.platform)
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
    if (!req.file || !supported(platform)) return res.sendStatus(400);
    const aax = platform === "aax";
    if (aax && !isAaxZip(req.file.originalname, req.file.buffer))
      return res.status(400).json({
        message: "Elegí un ZIP con el instalador o el paquete .aaxplugin.",
      });
    const digest = createHash("sha256").update(req.file.buffer).digest("hex");
    if (
      !aax &&
      digest !== files.get(platform) &&
      !(platform === "windows" && digest === windows090) &&
      !(platform === "mac" && digest === mac090)
    )
      return res.status(400).json({
        message: platform === "windows"
          ? "Elegí el ZIP de Windows VST3 0.9.0 con la guía PDF o el original 0.4.0."
          : "Elegí el ZIP de Mac Universal 0.9.0 con la guía PDF o el original 0.4.0.",
      });
    const archive = new Uint8Array(req.file.buffer);
    await prisma.focusInstaller.upsert({
      where: { platform },
      create: { platform, archive, visible: !aax },
      update: aax ? { archive, visible: false } : { archive },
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
    if (!file?.visible || !supported(platform)) return res.sendStatus(404);
    const version = createHash("sha256").update(Buffer.from(file.archive)).digest("hex") ===
      (platform === "windows" ? windows090 : mac090)
      ? "0.9.0" : "0.4.0";
    res
      .set("Access-Control-Expose-Headers", "Content-Disposition")
      .attachment(
        platform === "aax"
          ? "FocusTime-AAX.zip"
          : `FocusTime-${version}-` +
              (platform === "mac" ? "Mac-Universal" : "Windows-x64") +
              ".zip",
      )
      .send(Buffer.from(file.archive));
  }),
);
