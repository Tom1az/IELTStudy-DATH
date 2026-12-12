import fs from "node:fs";
import path from "node:path";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// A throwaway folder, set before the app (and its static file route) loads
const dir = vi.hoisted(() => {
  const d = `${process.env.TMPDIR ?? "/tmp"}/ieltstudy-uploads-${process.pid}`;
  process.env.LOCAL_UPLOAD_DIR = d;
  for (const key of ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_STORAGE_BUCKET"])
    delete process.env[key];
  return d;
});

import app from "../../app.ts";
import {
  authHeader,
  createTestCourse,
  createTestLesson,
  createTestUser,
  resetDb,
} from "../../test/db.ts";

beforeEach(async () => {
  await resetDb();
});
afterAll(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("uploads without Supabase (local development)", () => {
  it("takes the file at the signed URL, then serves it to the passage, with seeking", async () => {
    const { user: instructor } = await createTestUser({ role: "instructor" });
    const ticket = await request(app)
      .post("/api/v1/uploads")
      .set("Authorization", authHeader(instructor.userId))
      .send({ fileName: "Part 1.mp3", contentType: "audio/mpeg" });
    expect(ticket.status).toBe(201);
    const { uploadUrl, path: mediaPath } = ticket.body.upload;
    expect(mediaPath).toMatch(new RegExp(`^local/${instructor.userId}/[0-9a-f-]+-part-1\\.mp3$`));
    expect(uploadUrl).toMatch(/^\/api\/v1\/uploads\/local\?token=/);

    const bytes = Buffer.from("ID3 fake audio bytes for the test");
    const put = await request(app).put(uploadUrl).set("Content-Type", "audio/mpeg").send(bytes);
    expect(put.status).toBe(200);
    expect(fs.existsSync(path.join(dir, mediaPath.slice("local/".length)))).toBe(true);

    // A passage using it gets a URL it can play, and seeking (a Range request) works
    const course = await createTestCourse({ instructorId: instructor.userId });
    const lesson = await createTestLesson({ courseId: course.courseId });
    const created = await request(app)
      .post("/api/v1/passages")
      .set("Authorization", authHeader(instructor.userId))
      .send({
        lessonId: lesson.lessonId,
        type: "listening_audio",
        title: "Part 1",
        content: null,
        mediaPath,
      });
    expect(created.status).toBe(201);
    const mediaUrl: string = created.body.passage.mediaUrl;
    expect(mediaUrl).toMatch(/^\/api\/v1\/uploads\/files\//);
    const whole = await request(app).get(mediaUrl);
    expect(whole.status).toBe(200);
    expect(whole.headers["content-type"]).toMatch(/audio\/mpeg/);
    const part = await request(app).get(mediaUrl).set("Range", "bytes=0-2");
    expect(part.status).toBe(206);
    expect(part.headers["content-range"]).toBe(`bytes 0-2/${bytes.length}`);
  });

  it("refuses a forged or tampered upload link", async () => {
    const forged = await request(app)
      .put("/api/v1/uploads/local?token=abc.def")
      .send(Buffer.from("x"));
    expect(forged.status).toBe(403);

    const { user: instructor } = await createTestUser({ role: "instructor" });
    const ticket = await request(app)
      .post("/api/v1/uploads")
      .set("Authorization", authHeader(instructor.userId))
      .send({ fileName: "a.mp3", contentType: "audio/mpeg" });
    const [payload, signature] = new URL(ticket.body.upload.uploadUrl, "http://x").searchParams
      .get("token")!
      .split(".");
    const other = Buffer.from(
      JSON.stringify({ p: "local/../../escape.mp3", e: 9999999999 }),
    ).toString("base64url");
    const tampered = await request(app)
      .put(`/api/v1/uploads/local?token=${other}.${signature}`)
      .send(Buffer.from("x"));
    expect(tampered.status).toBe(403);
    expect(payload).toBeTruthy();
  });
});
