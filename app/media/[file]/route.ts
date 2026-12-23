import { root } from "@/lib/server";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { Readable } from "node:stream";
import path from "node:path";
const mime: Record<string, string> = {
  mp4: "video/mp4",
  mov: "video/quicktime",
  webm: "video/webm",
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};
export async function GET(
  req: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const type = mime[file.split(".").pop()!];
  if (!/^[a-f0-9-]{36}\.[a-z0-9]+$/.test(file) || !type)
    return new Response(null, { status: 404 });
  const target = path.join(root, "media", file);
  const size = (await stat(target).catch(() => null))?.size;
  if (!size) return new Response(null, { status: 404 });
  const range = req.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/);
  const start = !range
    ? 0
    : range[1]
      ? Number(range[1])
      : Math.max(0, size - Number(range[2]));
  const end =
    range?.[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  if (start > end || start >= size)
    return new Response(null, {
      status: 416,
      headers: { "Content-Range": "bytes */" + size },
    });
  const headers = new Headers({
    "Content-Type": type,
    "Accept-Ranges": "bytes",
    "Content-Length": String(end - start + 1),
    "Cache-Control": "public,max-age=31536000,immutable",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  if (range)
    headers.set("Content-Range", "bytes " + start + "-" + end + "/" + size);
  return new Response(
    req.method === "HEAD"
      ? null
      : (Readable.toWeb(
          createReadStream(target, { start, end }),
        ) as ReadableStream),
    { headers, status: range ? 206 : 200 },
  );
}
