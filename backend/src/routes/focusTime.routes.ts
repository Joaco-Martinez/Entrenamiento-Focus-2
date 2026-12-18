import { randomUUID } from "node:crypto";
import { Router } from "express";
import multer from "multer";
import { prisma } from "../prisma/client";
import {
  authRequired,
  AuthedRequest,
} from "../common/middlewares/authRequired";
import { adminOnly } from "../common/middlewares/adminOnly";
import { asyncHandler } from "../common/utils/asyncHandler";


const builtIn = ["mac", "windows", "mac-app", "windows-app", "aax"];
function supported(key: string) {
  return builtIn.includes(key) || /^extra-[a-f0-9-]{36}$/.test(key);
}

// Read the directory without extracting any files on the server.
function validZip(key: string, name: string, data: Buffer) {
  if (!/\.zip$/i.test(name) || data.length < 22 || data.readUInt32LE(0) !== 0x04034b50)
    return false;
  const end = data.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (end < 0 || end + 22 > data.length || end + 22 + data.readUInt16LE(end + 20) !== data.length)
    return false;
  const count = data.readUInt16LE(end + 10);
  let pos = data.readUInt32LE(end + 16);
  if (pos + data.readUInt32LE(end + 12) !== end || count > 5000) return false;
  let payload = false;
  for (let i = 0; i < count; i++) {
    if (pos + 46 > end || data.readUInt32LE(pos) !== 0x02014b50) return false;
    const nameLength = data.readUInt16LE(pos + 28);
    const extraLength = data.readUInt16LE(pos + 30);
    const commentLength = data.readUInt16LE(pos + 32);
    const entryEnd = pos + 46 + nameLength + extraLength + commentLength;
    const entry = data.toString("utf8", pos + 46, pos + 46 + nameLength);
    const offset = data.readUInt32LE(pos + 42);
    if (entryEnd > end || offset + 30 > end || data.readUInt32LE(offset) !== 0x04034b50 ||
        data.readUInt16LE(pos + 8) & 1 ||
        /(^\/|^[a-z]:|\\|\0|(^|\/)\.\.(\/|$))/i.test(entry))
      return false;
    const localNameLength = data.readUInt16LE(offset + 26);
    const localExtraLength = data.readUInt16LE(offset + 28);
    if (offset + 30 + localNameLength + localExtraLength > end ||
        !data.subarray(pos + 46, pos + 46 + nameLength).equals(data.subarray(offset + 30, offset + 30 + localNameLength)))
      return false;
    const hasPayload = data.readUInt32LE(pos + 24) > 0 && !entry.endsWith("/");
    if (hasPayload && !/(^|\/)(__MACOSX\/|\._)/.test(entry)) {
      const lower = entry.toLowerCase();
      const macPlugin = /\.(vst3|component)(\/|$)/.test(lower);
      const macApp = /\.app\//.test(lower);
      const windowsPlugin = /\.vst3(\/|$)/.test(lower) || /\.dll$/.test(lower);
      const macInstaller = /\.(pkg|dmg)$/.test(lower);
      const windowsInstaller = /\.(exe|msi)$/.test(lower);
      const aaxPlugin = /\.aaxplugin(\/|$)/.test(lower);
      const accepted = key === "mac"
        ? macPlugin || macInstaller
        : key === "mac-app"
          ? macApp || macInstaller
          : key === "windows"
            ? windowsPlugin
            : key === "windows-app"
              ? windowsInstaller
              : key === "aax"
                ? aaxPlugin || macInstaller || windowsInstaller
                : true;
      if (accepted) payload = true;
    }
    pos = entryEnd;
  }
  return pos === end && payload;
}

function receive(field: string, mb: number) {
  const parser = multer({ limits: { fileSize: mb * 1024 * 1024, files: 1, fields: 1, fieldSize: 500 } }).single(field);
  const handler: import("express").RequestHandler = (req, res, next) => {
    parser(req, res, (error) => {
      if (error) {
        res.status(400).json({ message: "Revisá el archivo. Máximo " + mb + " MB." });
        return;
      }
      next();
    });
  };
  return handler;
}

const fields = ["badge", "catalog", "tagline", "description", "credits", "catalogButton", "claimButton", "alt"];
const meta = { platform: true, label: true, filename: true, visible: true } as const;
function labelOf(value: unknown) {
  return typeof value === "string" && value.trim().length <= 90 ? value.trim() : "";
}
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


focusTime.get("/page", asyncHandler(async (_, res) => {
  const [copy, poster, items, publication] = await Promise.all([
    prisma.focusContent.findUnique({ where: { id: "copy" } }),
    prisma.focusContent.findUnique({ where: { id: "poster" }, select: { id: true } }),
    prisma.focusInstaller.findMany({
      where: { visible: true }, select: { platform: true, label: true }, orderBy: { platform: "asc" },
    }),
    prisma.focusContent.findUnique({ where: { id: "product-publication" } }),
  ]);
  res.json({ copy: copy ? JSON.parse(copy.value) : {}, poster: !!poster, items,
    productVisible: publication ? publication.value === "true" : items.length > 0 });
}));

focusTime.post("/product-visibility", authRequired, adminOnly, asyncHandler(async (req, res) => {
  if (typeof req.body?.visible !== "boolean") return res.status(400).json({ message: "Indicá si el producto debe estar publicado." });
  const value = String(req.body.visible);
  await prisma.focusContent.upsert({ where: { id: "product-publication" }, create: { id: "product-publication", value }, update: { value } });
  res.json({ productVisible: req.body.visible });
}));

focusTime.post("/copy", authRequired, adminOnly, asyncHandler(async (req, res) => {
  const copy: Record<string, string> = {};
  for (const field of fields) {
    const v = req.body?.[field];
    const max = ["description", "catalog", "alt"].includes(field) ? 1500 : 120;
    if (typeof v !== "string" || v.length > max ||
        (!v.trim() && ["catalogButton", "claimButton", "alt"].includes(field)))
      return res.status(400).json({ message: "Revisá los textos y los nombres de los botones." });
    copy[field] = v.trim();
  }
  const value = JSON.stringify(copy);
  await prisma.focusContent.upsert({ where: { id: "copy" }, create: { id: "copy", value }, update: { value } });
  res.json({ ok: true });
}));

focusTime.get("/poster", asyncHandler(async (_, res) => {
  const image = await prisma.focusContent.findUnique({ where: { id: "poster" } });
  res.json({ src: image?.value ?? null });
}));
focusTime.post("/poster", authRequired, adminOnly, receive("image", 3), asyncHandler(async (req, res) => {
  const b = req.file?.buffer;
  if (!b) return res.status(400).json({ message: "Elegí una imagen." });
  const kind = b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a" ? "png"
    : b.subarray(0, 3).toString("hex") === "ffd8ff" ? "jpeg"
    : b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP" ? "webp" : "";
  if (!kind) return res.status(400).json({ message: "Usá PNG, JPG o WebP." });
  const value = "data:image/" + kind + ";base64," + b.toString("base64");
  await prisma.focusContent.upsert({ where: { id: "poster" }, create: { id: "poster", value }, update: { value } });
  res.json({ ok: true });
}));
focusTime.delete("/poster", authRequired, adminOnly, asyncHandler(async (_, res) => {
  await prisma.focusContent.deleteMany({ where: { id: "poster" } });
  res.json({ ok: true });
}));

focusTime.get("/manage", authRequired, adminOnly, asyncHandler(async (_, res) => {
  res.json(await prisma.focusInstaller.findMany({ select: meta, orderBy: { platform: "asc" } }));
}));
focusTime.post("/label/:platform", authRequired, adminOnly, asyncHandler(async (req, res) => {
  const label = labelOf(req.body?.label);
  if (!label || !supported(req.params.platform)) return res.status(400).json({ message: "Revisá el nombre." });
  await prisma.focusInstaller.update({ where: { platform: req.params.platform }, data: { label }, select: meta });
  res.json({ ok: true });
}));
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


focusTime.post("/publish/:platform", authRequired, adminOnly, receive("zip", 32),
  asyncHandler(async (req, res) => {
    const platform = req.params.platform === "new" ? "extra-" + randomUUID() : req.params.platform;
    const label = labelOf(req.body?.label);
    if (!req.file || !supported(platform) || (!label && platform.startsWith("extra-")))
      return res.status(400).json({ message: "Elegí un archivo y escribí un nombre." });
    if (!validZip(platform, req.file.originalname, req.file.buffer))
      return res.status(400).json({ message: "El ZIP no contiene un instalador válido para la plataforma seleccionada. Revisá que esté completo, sin contraseña y que corresponda a esta descarga." });
    const archive = new Uint8Array(req.file.buffer);
    const filename = req.file.originalname.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+/, "").replace(/\.zip$/i, "").slice(0, 120) + ".zip";
    const data = { archive, filename, ...(label ? { label } : {}) };
    const item = await prisma.focusInstaller.upsert({
      where: { platform },
      create: { platform, ...data, visible: false },
      update: { ...data, visible: false },
      select: meta,
    });
    res.json(item);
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
    res.set("Access-Control-Expose-Headers", "Content-Disposition")
      .attachment(file.filename || "FocusTime-" + platform + ".zip")
      .send(Buffer.from(file.archive));
  }),
);
