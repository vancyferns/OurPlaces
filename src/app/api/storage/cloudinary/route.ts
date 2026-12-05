import { NextRequest, NextResponse } from "next/server";
import {
  getSessionUser,
  getStore,
  encryptSecret,
  verifyMutationOrigin,
} from "@/lib/server-store";

function maskApiKey(key: string): string {
  if (key.length <= 6) return "••••••";
  return `${key.slice(0, 3)}••••••${key.slice(-3)}`;
}

export async function GET(request: NextRequest) {
  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const config = getStore().storageConfigs.get(user.id);
  if (!config) {
    return NextResponse.json({ configured: false }, { status: 200 });
  }

  return NextResponse.json(
    {
      configured: true,
      provider: config.provider,
      cloudName: config.cloud_name,
      apiKeyMasked: maskApiKey(config.api_key),
      deliveryType: config.delivery_type,
      updatedAt: config.updated_at,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      cloudName?: string;
      apiKey?: string;
      apiSecret?: string;
      deliveryType?: "authenticated" | "upload";
    };

    const cloudName = typeof body.cloudName === "string" ? body.cloudName.trim() : "";
    const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
    const apiSecret = typeof body.apiSecret === "string" ? body.apiSecret.trim() : "";
    const deliveryType = body.deliveryType === "upload" ? "upload" : "authenticated";

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: "Cloud Name, API Key, and API Secret are required." },
        { status: 400 }
      );
    }

    if (!/^[a-zA-Z0-9_-]+$/.test(cloudName)) {
      return NextResponse.json(
        { error: "Invalid Cloudinary Cloud Name format." },
        { status: 400 }
      );
    }

    const store = getStore();
    const updatedAt = new Date().toISOString();
    store.storageConfigs.set(user.id, {
      user_id: user.id,
      provider: "cloudinary",
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret_encrypted: encryptSecret(apiSecret),
      delivery_type: deliveryType,
      updated_at: updatedAt,
    });

    return NextResponse.json(
      {
        configured: true,
        provider: "cloudinary",
        cloudName,
        apiKeyMasked: maskApiKey(apiKey),
        deliveryType,
        updatedAt,
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  if (!verifyMutationOrigin(request)) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
  }

  const user = getSessionUser(request);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  getStore().storageConfigs.delete(user.id);
  return NextResponse.json({ configured: false }, { status: 200 });
}
