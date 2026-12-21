export function isProductionEnvironment(): boolean {
  return process.env.NODE_ENV === "production";
}

export function resolvePaymentMode(dbMode?: string | null): "test" | "live" {
  if (isProductionEnvironment()) {
    return "live";
  }
  return dbMode === "live" ? "live" : "test";
}
