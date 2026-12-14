export interface GoogleProviderConfig {
  clientId: string;
  clientSecret: string;
}

export function getGoogleProviderConfig(
  clientId: string | undefined,
  clientSecret: string | undefined,
): GoogleProviderConfig | undefined {
  if (!clientId || !clientSecret) {
    return undefined;
  }

  return { clientId, clientSecret };
}
