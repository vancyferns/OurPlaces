import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  decryptSecret,
  signCloudinaryUpload,
  verifyMutationOrigin,
} from "@/lib/server-store";

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = getStore().storageConfigs.get(user.id);
  if (!config) {
    return NextResponse.json(
      { configured: false, error: "Cloudinary is not configured for this account" },
      { status: 404 }
    );
  }

  let folder = `ourplaces/${user.id}`;
  try {
    const body = (await request.json()) as { folder?: string };
    if (typeof body?.folder === "string" && /^[a-zA-Z0-9_/-]+$/.test(body.folder)) {
      folder = body.folder;
    }
  } catch {
    // optional body
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const type = config.delivery_type;
  const apiSecret = decryptSecret(config.api_secret_encrypted);

  const paramsToSign: Record<string, string | number> = {
    folder,
    timestamp,
    type,
  };

  const signature = signCloudinaryUpload(paramsToSign, apiSecret);

  return NextResponse.json(
    {
      configured: true,
      cloudName: config.cloud_name,
      apiKey: config.api_key,
      timestamp,
      folder,
      type,
      signature,
    },
    { status: 200 }
  );
}
