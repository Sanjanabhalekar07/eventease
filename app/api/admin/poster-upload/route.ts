import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/session";

const MAX_FILE_SIZE = 5 * 1024 * 1024;
const acceptedTypes = new Map([
  ["image/jpeg", { extension: "jpg", signature: (bytes: Buffer) => bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff }],
  ["image/png", { extension: "png", signature: (bytes: Buffer) => bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) }],
  ["image/webp", { extension: "webp", signature: (bytes: Buffer) => bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP" }],
  ["image/gif", { extension: "gif", signature: (bytes: Buffer) => ["GIF87a", "GIF89a"].includes(bytes.toString("ascii", 0, 6)) }],
]);

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "Sign in to upload an event poster." }, { status: 401 });
  if (user.role !== "admin") return Response.json({ error: "Only organizers can upload event posters." }, { status: 403 });
  const contentLength = Number(request.headers.get("content-length"));
  if (Number.isFinite(contentLength) && contentLength > MAX_FILE_SIZE + 64 * 1024) return Response.json({ error: "Poster images must be 5 MB or smaller." }, { status: 413 });

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return Response.json({ error: "Choose a valid image file." }, { status: 400 });
  }
  if (!(file instanceof File)) return Response.json({ error: "Choose an image file to upload." }, { status: 400 });
  if (file.size < 1 || file.size > MAX_FILE_SIZE) return Response.json({ error: "Poster images must be 5 MB or smaller." }, { status: 413 });
  const type = acceptedTypes.get(file.type);
  if (!type) return Response.json({ error: "Use a JPEG, PNG, WebP, or GIF image." }, { status: 415 });

  const bytes = Buffer.from(await file.arrayBuffer());
  if (!type.signature(bytes)) return Response.json({ error: "The selected file does not match its image type." }, { status: 415 });
  const filename = `${randomUUID()}.${type.extension}`;
  const uploadDirectory = path.join(process.cwd(), "public", "uploads");
  await mkdir(uploadDirectory, { recursive: true });
  await writeFile(path.join(uploadDirectory, filename), bytes, { flag: "wx" });
  return Response.json({ url: `/uploads/${filename}` }, { headers: { "Cache-Control": "private, no-store" } });
}
