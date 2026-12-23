// One-time local import. Without --apply this never connects to either service.
import { readFile, lstat } from "node:fs/promises";
import { createReadStream } from "node:fs";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { parseEnv } from "node:util";
import { schema } from "../lib/schema.ts";

const stages = ["published", "draft"];
const collection = "graftmotion_polo";
const args = process.argv.slice(2);
const files = new Map();
const clouds = new Set();

class MigrationError extends Error {}

async function readSettings() {
  let settings = {};
  try {
    settings = parseEnv(await readFile(".env.migration.local", "utf8"));
  } catch (error) {
    if (error.code !== "ENOENT")
      throw new MigrationError("Cannot read .env.migration.local.");
  }
  const config = { ...settings, ...process.env };
  let credentials;
  try {
    const json =
      config.FIREBASE_SERVICE_ACCOUNT ||
      (await readFile(config.FIREBASE_SERVICE_ACCOUNT_FILE, "utf8"));
    credentials = JSON.parse(json.replace(/^\uFEFF/, ""));
  } catch {
    throw new MigrationError(
      "Firebase service account JSON is missing or invalid.",
    );
  }
  return { credentials, config };
}

function mapMedia(value, visit) {
  if (Array.isArray(value)) return value.map((v) => mapMedia(v, visit));
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, mapMedia(v, visit)]),
    );
  if (typeof value !== "string") return value;
  if (value.startsWith("https://res.cloudinary.com/"))
    clouds.add(new URL(value).pathname.split("/")[1]);
  if (!value.startsWith("/media/")) return value;
  if (
    !/^\/media\/[0-9a-f-]{36}\.(mp4|webm|mov|png|jpg|gif|webp|avif)$/.test(
      value,
    )
  )
    throw new MigrationError(
      "Unexpected local media path. Review the item before migrating.",
    );
  return visit(value);
}

async function main() {
  if (args.length && (args.length !== 3 || args[0] !== "--apply"))
    throw new MigrationError(
      "Use npm run migrate or npm run migrate -- --apply FIREBASE_PROJECT_ID CLOUD_NAME",
    );
  const docs = {};
  for (const stage of stages) {
    const doc = schema.parse(
      JSON.parse(await readFile(`.storage/${stage}.json`, "utf8")),
    );
    docs[stage] = mapMedia(doc, (key) => {
      files.set(key, resolve(".storage", key.slice(1)));
      return key;
    });
    console.log(stage, doc.sections.projects.items.length, "projects");
  }
  for (const file of files.values()) {
    const info = await lstat(file);
    if (!info.isFile() || !info.size || info.isSymbolicLink())
      throw new MigrationError("Invalid media file");
    console.log(file.split(".").at(-1), info.size, "bytes");
  }
  console.log("Existing Cloudinary accounts:", [...clouds].join(", "));
  if (!args.length) {
    console.log("Dry run complete. Nothing was uploaded or written.");
    return;
  }
  const [, project, cloud] = args;
  const { credentials, config } = await readSettings();
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    config;
  if (
    !credentials?.private_key ||
    !credentials.client_email ||
    credentials.project_id !== project
  )
    throw new MigrationError(
      "Missing Firebase service account or incorrect project ID.",
    );
  if (
    !CLOUDINARY_API_KEY ||
    !CLOUDINARY_API_SECRET ||
    CLOUDINARY_CLOUD_NAME !== cloud ||
    !clouds.has(cloud)
  )
    throw new MigrationError(
      "Missing Cloudinary credentials or incorrect cloud name.",
    );

  const { initializeApp, cert, deleteApp } = await import("firebase-admin/app");
  const { getFirestore, FieldValue } = await import("firebase-admin/firestore");
  const { v2: media } = await import("cloudinary");
  const app = initializeApp({ credential: cert(credentials) });
  try {
    const db = getFirestore(app);
    const target = db.collection(collection);
    const refs = stages.map((stage) => target.doc(stage));
    const existing = await db.getAll(...refs);
    if (existing.some((d) => d.exists))
      throw new MigrationError(
        "A target document exists. Import cancelled before uploading.",
      );
    media.config({
      cloud_name: cloud,
      api_key: CLOUDINARY_API_KEY,
      api_secret: CLOUDINARY_API_SECRET,
      secure: true,
    });
    const urls = new Map();
    for (const [key, file] of files) {
      const hash = createHash("sha256");
      for await (const chunk of createReadStream(file)) hash.update(chunk);
      const result = await media.uploader.upload(file, {
        resource_type: /\.(mp4|webm|mov)$/.test(file) ? "video" : "image",
        public_id: "graftmotion-polo/import/" + hash.digest("hex"),
        overwrite: false,
      });
      if (
        !result.secure_url?.startsWith(
          "https://res.cloudinary.com/" + cloud + "/",
        )
      )
        throw new MigrationError(
          "Upload URL could not be verified. No content was written.",
        );
      urls.set(key, result.secure_url);
    }
    const batch = db.batch();
    const expected = stages.map((stage, index) => {
      const json = JSON.stringify(
        schema.parse(mapMedia(docs[stage], (key) => urls.get(key))),
      );
      if (Buffer.byteLength(json) > 950000)
        throw new MigrationError("Document exceeds the portfolio size limit.");
      batch.create(refs[index], {
        json,
        updatedAt: FieldValue.serverTimestamp(),
      });
      return json;
    });
    await batch.commit();
    const saved = await db.getAll(...refs);
    if (!saved.every((doc, index) => doc.get("json") === expected[index]))
      throw new MigrationError(
        "Import committed but verification failed. Review Firestore before proceeding.",
      );
    console.log("Verified both documents in", collection);
  } finally {
    await deleteApp(app);
  }
}

main().catch((error) => {
  console.error(
    error instanceof MigrationError
      ? error.message
      : "Migration failed. Check input files, permissions and account configuration.",
  );
  process.exitCode = 1;
});
