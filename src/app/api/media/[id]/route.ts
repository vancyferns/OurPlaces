import fs from "fs";
import path from "path";
import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessAsset,
  canDownloadAsset,
  decryptSecret,
  signCloudinaryDeliveryUrl,
} from "@/lib/server-store";

const SEED_IMAGES_DIR = path.resolve(process.cwd(), "src", "assets", "images");

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Authentication required to access media" }, { status: 401 });
  }

  const { id } = await context.params;
  const store = getStore();
  const asset = store.mediaAssets.get(id);

  if (!asset) {
    return NextResponse.json({ error: "Media asset not found" }, { status: 404 });
  }

  if (!canAccessAsset(user.id, asset)) {
    return NextResponse.json(
      { error: "Access denied: you do not have permission to view this asset" },
      { status: 403 }
    );
  }

  const sp = request.nextUrl.searchParams;
  const isDownloadRequest = sp.get("download") === "1";
  const parentMemory = asset.memory_id ? store.memories.get(asset.memory_id) ?? null : null;

  if (isDownloadRequest && !canDownloadAsset(user.id, asset, parentMemory)) {
    return NextResponse.json(
      { error: "Downloads are disabled by the gallery owner." },
      { status: 403 }
    );
  }

  const safeFilename = (asset.filename_download || "keepsly-media").replace(/["\r\n]/g, "");
  const disposition = isDownloadRequest
    ? `attachment; filename="${safeFilename}"`
    : `inline; filename="${safeFilename}"`;

  // Cloudinary-hosted asset: sign delivery URL using owner's encrypted api_secret
  if (asset.provider === "cloudinary" && asset.cloud_name && asset.public_id) {
    const ownerConfig = store.storageConfigs.get(asset.owner_id);
    const w = sp.get("width");
    const h = sp.get("height");
    const fit = sp.get("fit");
    const format = sp.get("format");
    const q = sp.get("quality");

    const transforms: string[] = [];
    if (asset.resource_type === "image") {
      if (w && /^\d+$/.test(w)) transforms.push(`w_${w}`);
      if (h && /^\d+$/.test(h)) transforms.push(`h_${h}`);
      if (fit === "cover") transforms.push("c_fill");
      else if (fit === "contain") transforms.push("c_fit");
      if (q && /^\d+$/.test(q)) transforms.push(`q_${q}`);
      if (format && /^(webp|jpg|png|avif)$/.test(format)) transforms.push(`f_${format}`);
    }
    if (isDownloadRequest) {
      transforms.push("fl_attachment");
    }

    const deliveryType = asset.delivery_type ?? "authenticated";
    if (deliveryType !== "upload" && !ownerConfig) {
      return NextResponse.json(
        { error: "Owner's Cloudinary credentials are no longer connected" },
        { status: 503 }
      );
    }

    const apiSecret = ownerConfig ? decryptSecret(ownerConfig.api_secret_encrypted) : "";
    const signedUrl = signCloudinaryDeliveryUrl({
      cloudName: asset.cloud_name,
      apiSecret,
      publicId: asset.public_id,
      resourceType: asset.resource_type ?? "image",
      deliveryType,
      format: asset.format,
      version: asset.version,
      transformations: transforms.length > 0 ? transforms.join(",") : undefined,
    });

    if (sp.get("json") === "1") {
      return NextResponse.json({ url: signedUrl, provider: "cloudinary" }, { status: 200 });
    }
    return NextResponse.redirect(signedUrl, 302);
  }

  // Confined seeded local image file
  if (asset.local_file) {
    const resolved = path.resolve(SEED_IMAGES_DIR, path.basename(asset.local_file));
    if (resolved.startsWith(SEED_IMAGES_DIR + path.sep) && fs.existsSync(resolved)) {
      const bytes = fs.readFileSync(resolved);
      return new NextResponse(bytes, {
        status: 200,
        headers: {
          "Content-Type": asset.mime_type || "image/jpeg",
          "Content-Disposition": disposition,
          "Cache-Control": "private, max-age=300",
          "X-Content-Type-Options": "nosniff",
        },
      });
    }
  }

  // Local fallback asset
  if (asset.local_base64) {
    const bytes = Buffer.from(asset.local_base64, "base64");
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": asset.mime_type || "application/octet-stream",
        "Content-Disposition": disposition,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return NextResponse.json({ error: "Asset content unavailable" }, { status: 404 });
}
