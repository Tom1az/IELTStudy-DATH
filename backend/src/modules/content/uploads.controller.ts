// POST /uploads: a signed URL so the browser uploads a file straight to Supabase Storage.
import type { Request, Response } from "express";
import { createUploadTicket } from "./storage.service.ts";
import { saveLocalUpload } from "./local-storage.ts";

// Step 1 of an upload: hand out a signed URL. The client then PUTs the file straight to Supabase
// Storage (it never passes through this API) and sends `path` as a passage's `mediaPath`.
// `contentType` is only validated here: the client sends it again as the PUT's Content-Type.
const createUpload = async (req: Request, res: Response) => {
  const { fileName }: { fileName: string; contentType: string } = req.value!.body;

  const upload = await createUploadTicket(req.user!.userId, fileName);

  return res.status(201).json({
    upload,
    message: "Upload URL created",
  });
};

// Local development only: the file itself, PUT to the URL createUpload returned
const receiveLocalUpload = async (req: Request, res: Response) => {
  const token = typeof req.query.token === "string" ? req.query.token : "";
  const path = await saveLocalUpload(token, req);
  return res.status(200).json({ path, message: "File uploaded" });
};

export default {
  createUpload,
  receiveLocalUpload,
};
