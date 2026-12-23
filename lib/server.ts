import "server-only";
import { cookies } from "next/headers";
import {
  createHmac,
  timingSafeEqual,
  createHash,
  randomUUID,
} from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { Content, defaults, schema } from "./content";
import { cache } from "react";

export const root = path.resolve(".storage");
const secret = () => process.env.SESSION_SECRET;
const pass = () => process.env.ADMIN_PASSWORD;
export function ready() {
  return (pass()?.length || 0) >= 12 && (secret()?.length || 0) >= 24;
}
const sign = (val: string) =>
  createHmac("sha256", secret()!)
    .update(val + ":" + pass())
    .digest("hex");
const hash = (value: string) => createHash("sha256").update(value).digest();
export const check = (value: string) =>
  ready() && timingSafeEqual(hash(value), hash(pass()!));
export async function loggedIn() {
  if (!ready()) return false;
  const [stamp, signature] = (
    (await cookies()).get("gm-session")?.value || ""
  ).split(".");
  return Boolean(
    signature &&
    Number(stamp) > Date.now() &&
    timingSafeEqual(hash(signature), hash(sign(stamp))),
  );
}
export async function session(on: boolean, secure: boolean) {
  const expires = String(Date.now() + 8 * 3600000);
  (await cookies()).set("gm-session", on ? expires + "." + sign(expires) : "", {
    path: "/",
    httpOnly: true,
    sameSite: "strict",
    secure,
    maxAge: on ? 28800 : 0,
  });
}
const creds = process.env.FIREBASE_SERVICE_ACCOUNT;
export async function collection() {
  const { getApps, initializeApp, cert } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");
  const app =
    getApps()[0] || initializeApp({ credential: cert(JSON.parse(creds!)) });
  return getFirestore(app).collection("graftmotion_polo");
}
type Stage = "draft" | "published";
async function load(stage: Stage): Promise<Content | null> {
  let json: string | undefined;
  if (creds) json = (await (await collection()).doc(stage).get()).data()?.json;
  else
    try {
      json = await readFile(path.join(root, stage + ".json"), "utf8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
  return json ? schema.parse(JSON.parse(json)) : null;
}
export const content = cache(
  async (draft = false): Promise<Content> =>
    (draft && (await load("draft"))) || (await load("published")) || defaults,
);
export async function save(data: Content, publish: boolean) {
  const json = JSON.stringify(data);
  if (Buffer.byteLength(json) > 950000) throw Error("Content too large");
  const stages: Stage[] = publish ? ["draft", "published"] : ["draft"];
  if (creds) {
    const col = await collection(),
      batch = col.firestore.batch();
    for (const stage of stages)
      batch.set(col.doc(stage), { json, updatedAt: new Date() });
    await batch.commit();
  } else {
    if (process.env.VERCEL) throw Error("Missing persistent storage");
    await mkdir(root, { recursive: true });
    for (const stage of stages) {
      const tmp = path.join(root, randomUUID() + ".tmp");
      await writeFile(tmp, json);
      await rename(tmp, path.join(root, stage + ".json"));
    }
  }
}
