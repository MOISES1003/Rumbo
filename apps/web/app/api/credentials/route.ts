import { validateAIKey } from "@rumbo/ai";
import { aiProviderSchema, encryptCredential } from "@rumbo/core";
import { db } from "@rumbo/db";
import { z } from "zod";
import { loadAppSettings } from "@/lib/app-settings";
import { getCurrentUser } from "@/lib/current-user";
import { readRequestJson } from "@/lib/request-json";

const newCredentialSchema = z.object({
  provider: aiProviderSchema,
  key: z.string().trim().min(8).max(500),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const credentials = await db.aICredential.findMany({
    where: { userId: user.id },
    select: {
      id: true,
      provider: true,
      last4: true,
      status: true,
      createdAt: true,
    },
  });

  return Response.json({ credentials });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return Response.json({ error: "unauthorized" }, { status: 401 });

  const body = await readRequestJson(request);
  if (!body.ok)
    return Response.json({ error: "invalid-json" }, { status: 400 });

  const parsed = newCredentialSchema.safeParse(body.value);
  if (!parsed.success) {
    return Response.json({ error: "invalid-credential" }, { status: 400 });
  }

  const settings = await loadAppSettings();
  if (!settings.ok) {
    return Response.json({ error: "settings-unavailable" }, { status: 500 });
  }

  const { provider, key } = parsed.data;
  if (!settings.value.enabledAIProviders.includes(provider)) {
    return Response.json({ error: "provider-disabled" }, { status: 403 });
  }

  const credentialCount = await db.aICredential.count({
    where: { userId: user.id },
  });
  if (credentialCount >= settings.value.aiKeysPerUser) {
    return Response.json(
      { error: "credential-limit-reached" },
      { status: 409 },
    );
  }

  const validation = await validateAIKey(provider, key);
  if (!validation.ok) {
    const status = validation.error.code === "invalid-key" ? 422 : 503;
    return Response.json({ error: validation.error.code }, { status });
  }

  const encryptionKey = process.env.ENCRYPTION_KEY;
  if (!encryptionKey) {
    return Response.json(
      { error: "encryption-not-configured" },
      { status: 500 },
    );
  }
  const encrypted = encryptCredential(key, encryptionKey);
  if (!encrypted.ok) {
    return Response.json(
      { error: "encryption-not-configured" },
      { status: 500 },
    );
  }

  const credential = await db.aICredential.create({
    data: {
      userId: user.id,
      provider,
      encryptedKey: encrypted.value.ciphertext,
      iv: encrypted.value.iv,
      authTag: encrypted.value.authTag,
      last4: key.slice(-4),
    },
    select: {
      id: true,
      provider: true,
      last4: true,
    },
  });

  await db.user.update({
    where: { id: user.id },
    data: { aiEnabled: true, updatedAt: new Date() },
  });

  return Response.json({ credential }, { status: 201 });
}
