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


const builtIn = ["mac", "windows", "mac-app", "windows-app", "aax", "ios", "android"];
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
    const len = data.readUInt16LE(pos + 28);
    const entry = data.toString("utf8", pos + 46, pos + 46 + len);
    const offset = data.readUInt32LE(pos + 42);
    if (offset + 30 > end || data.readUInt32LE(offset) !== 0x04034b50 ||
        data.readUInt16LE(pos + 8) & 1 || /(^\/|^[a-z]:|\\|\0|(^|\/)\.\.(\/|$))/i.test(entry) ||
        !data.subarray(pos + 46, pos + 46 + len).equals(data.subarray(offset + 30, offset + 30 + data.readUInt16LE(offset + 26))))
      return false;
    if (!/(^|\/)(__MACOSX\/|\._)/.test(entry) && data.readUInt32LE(pos + 24) > 0) {
      const mac = /\.(pkg|dmg)$/i.test(entry);
      const win = /\.(exe|msi)$/i.test(entry);
      const aax = /\.aaxplugin(\/Contents\/MacOS\/[^/]+)?$/i.test(entry);
      const vst = /\.vst3(\/Contents\/[^/]+\/[^/]+)?$/i.test(entry);
      if (key === "ios" ? /\.ipa$/i.test(entry) :
          key === "android" ? /\.apk$/i.test(entry) :
          key === "windows" ? win || vst :
          key.startsWith("mac") ? mac : key.startsWith("windows") ? win :
          key === "aax" ? mac || win || aax :
          mac || win || aax || vst || /\.(apk|aab|ipa|deb|rpm|appimage|msix)$/i.test(entry))
        payload = true;
    }
    pos += 46 + len + data.readUInt16LE(pos + 30) + data.readUInt16LE(pos + 32);
  }
  return pos === end && payload;
}

function receive(field: string, mb: number) {
  const parser = multer({ limits: { fileSize: mb * 1024 * 1024, files: 1, fields: 3, fieldSize: 500 } }).single(field);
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
type DownloadGroup = "plugin" | "desktop" | "mobile";
const validGroups: DownloadGroup[] = ["plugin", "desktop", "mobile"];
function defaultGroup(platform: string): DownloadGroup {
  if (platform === "ios" || platform === "android") return "mobile";
  return platform === "mac-app" || platform === "windows-app" ? "desktop" : "plugin";
}
const prefix = "installer-group:";
async function getGroups(): Promise<Record<string, DownloadGroup>> {
  const rows = await prisma.focusContent.findMany({ where: { id: { startsWith: prefix } }, select: { id: true, value: true } });
  const groups: Record<string, DownloadGroup> = {};
  for (const row of rows) {
    const group = validGroups.find(g => g === row.value);
    if (group) groups[row.id.slice(prefix.length)] = group;
  }
  return groups;
}
function setGroup(platform: string, value: DownloadGroup) {
  const id = prefix + platform;
  return prisma.focusContent.upsert({ where: { id }, create: { id, value }, update: { value } });
}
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
  const [copy, poster, items, groupMap] = await Promise.all([
    prisma.focusContent.findUnique({ where: { id: "copy" } }),
    prisma.focusContent.findUnique({ where: { id: "poster" }, select: { id: true } }),
    prisma.focusInstaller.findMany({
      where: { visible: true }, select: { platform: true, label: true }, orderBy: { platform: "asc" },
    }),
    getGroups(),
  ]);
  res.json({ copy: copy ? JSON.parse(copy.value) : {}, poster: !!poster, items: items.map(item => ({ ...item, group: groupMap[item.platform] || defaultGroup(item.platform) })) });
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
  const [items, groupMap] = await Promise.all([
    prisma.focusInstaller.findMany({ select: meta, orderBy: { platform: "asc" } }), getGroups(),
  ]);
  res.json(items.map(item => ({ ...item, group: groupMap[item.platform] || defaultGroup(item.platform) })));
}));
focusTime.post("/label/:platform", authRequired, adminOnly, asyncHandler(async (req, res) => {
  const label = labelOf(req.body?.label);
  if (!label || !supported(req.params.platform)) return res.status(400).json({ message: "Revisá el nombre." });
  const category = req.body?.category;
  if (category !== undefined && !validGroups.includes(category)) return res.status(400).json({ message: "Elegí una categoría válida." });
  const rename = prisma.focusInstaller.update({ where: { platform: req.params.platform }, data: { label }, select: meta });
  if (category) await prisma.$transaction([rename, setGroup(req.params.platform, category)]);
  else await rename;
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
    const category = req.body?.category;
    if (category !== undefined && !validGroups.includes(category)) return res.status(400).json({ message: "Elegí una categoría válida." });
    if (!req.file || !supported(platform) || (!label && platform.startsWith("extra-")))
      return res.status(400).json({ message: "Elegí un archivo y escribí un nombre." });
    if (!validZip(platform, req.file.originalname, req.file.buffer))
      return res.status(400).json({ message: "Usá un ZIP sin contraseña con el instalador correcto. Mac admite .pkg o .dmg y Windows .exe o .msi (también .vst3 para el plugin). Para iPhone usá .ipa y para Android .apk." });
    const archive = new Uint8Array(req.file.buffer);
    const filename = req.file.originalname.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^[.-]+/, "").replace(/\.zip$/i, "").slice(0, 120) + ".zip";
    const data = { archive, filename, ...(label ? { label } : {}) };
    const upload = prisma.focusInstaller.upsert({
      where: { platform },
      create: { platform, ...data, visible: false },
      update: platform === "aax" ? { ...data, visible: false } : data,
      select: meta,
    });
    const item = category ? (await prisma.$transaction([upload, setGroup(platform, category)]))[0] : await upload;
    res.json({ ...item, group: category });
  }),
);
focusTime.delete(
  "/publish/:platform",
  authRequired,
  adminOnly,
  asyncHandler(async (req, res) => {
    const platform = req.params.platform;
    await prisma.$transaction([
      prisma.focusInstaller.deleteMany({ where: { platform } }),
      prisma.focusContent.deleteMany({ where: { id: prefix + platform } }),
    ]);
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
    res.set("Access-Control-Expose-Headers", "Content-Disposition")
      .attachment(file.filename || "FocusTime-" + platform + ".zip")
      .send(Buffer.from(file.archive));
  }),
);
