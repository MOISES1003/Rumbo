export function assertDevelopmentSeedEnvironment(
  environment: Record<string, string | undefined>,
) {
  if (
    environment.NODE_ENV === "production" ||
    environment.APP_ENV !== "development"
  ) {
    throw new Error("Database seed is restricted to APP_ENV=development.");
  }
}
