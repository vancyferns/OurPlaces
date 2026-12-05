import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  canAccessAsset,
  decryptSecret,
  signCloudinaryDeliveryUrl,
} from "@/lib/server-store";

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

  // Cloudinary-hosted asset: sign delivery URL using owner's encrypted api_secret
  if (asset.provider === "cloudinary" && asset.cloud_name && asset.public_id) {
    const ownerConfig = store.storageConfigs.get(asset.owner_id);
    const sp = request.nextUrl.searchParams;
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

  // Local fallback asset
  if (asset.local_base64) {
    const bytes = Buffer.from(asset.local_base64, "base64");
    return new NextResponse(bytes, {
      status: 200,
      headers: {
        "Content-Type": asset.mime_type || "application/octet-stream",
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return NextResponse.json({ error: "Asset content unavailable" }, { status: 404 });
}
