import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  makeId,
  verifyMutationOrigin,
  type MediaAssetRecord,
} from "@/lib/server-store";

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const store = getStore();
  const contentType = request.headers.get("content-type") ?? "";

  // JSON payload: register a Cloudinary asset uploaded directly by the browser
  if (contentType.includes("application/json")) {
    try {
      const body = (await request.json()) as {
        provider?: string;
        cloudName?: string;
        publicId?: string;
        resourceType?: "image" | "video" | "raw";
        deliveryType?: "authenticated" | "private" | "upload";
        format?: string;
        version?: string | number;
        filename?: string;
        mimeType?: string;
        filesize?: number;
        memoryId?: string | null;
        allowedUserIds?: string[] | null;
      };

      if (body.provider !== "cloudinary" || !body.cloudName || !body.publicId) {
        return NextResponse.json({ error: "Invalid Cloudinary asset metadata" }, { status: 400 });
      }

      const id = makeId("asset");
      const asset: MediaAssetRecord = {
        id,
        owner_id: user.id,
        memory_id: body.memoryId ?? null,
        provider: "cloudinary",
        cloud_name: body.cloudName,
        public_id: body.publicId,
        resource_type: body.resourceType ?? "image",
        delivery_type: body.deliveryType ?? "authenticated",
        format: body.format,
        version: body.version,
        filename_download: body.filename || `${id}.${body.format || "bin"}`,
        mime_type: body.mimeType || "application/octet-stream",
        filesize: typeof body.filesize === "number" ? body.filesize : 0,
        caption: null,
        likes: [],
        allowed_user_ids: Array.isArray(body.allowedUserIds) ? body.allowedUserIds : null,
        created_at: new Date().toISOString(),
      };
      store.mediaAssets.set(id, asset);

      return NextResponse.json(
        {
          id: asset.id,
          filename_download: asset.filename_download,
          title: asset.filename_download,
          type: asset.mime_type,
          filesize: asset.filesize,
          provider: asset.provider,
        },
        { status: 201 }
      );
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
  }

  // Multipart form upload: fallback local storage when Cloudinary is not connected
  try {
    const formData = await request.formData();
    const files = formData.getAll("file");
    const createdFiles: Array<{
      id: string;
      filename_download: string;
      title: string;
      type: string;
      filesize: number;
      provider: string;
    }> = [];

    for (const entry of files) {
      if (entry instanceof Blob) {
        const id = makeId("asset");
        const buf = Buffer.from(await entry.arrayBuffer());
        const filename = entry instanceof File && entry.name ? entry.name : `${id}.bin`;
        const asset: MediaAssetRecord = {
          id,
          owner_id: user.id,
          memory_id: null,
          provider: "local",
          filename_download: filename,
          mime_type: entry.type || "application/octet-stream",
          filesize: entry.size,
          caption: null,
          likes: [],
          allowed_user_ids: null,
          local_base64: buf.toString("base64"),
          created_at: new Date().toISOString(),
        };
        store.mediaAssets.set(id, asset);
        createdFiles.push({
          id: asset.id,
          filename_download: asset.filename_download,
          title: asset.filename_download,
          type: asset.mime_type,
          filesize: asset.filesize,
          provider: asset.provider,
        });
      }
    }

    if (createdFiles.length === 0) {
      return NextResponse.json({ error: "No files uploaded" }, { status: 400 });
    }

    return NextResponse.json(
      createdFiles.length === 1 ? createdFiles[0] : createdFiles,
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: "Failed to process upload" }, { status: 400 });
  }
}
