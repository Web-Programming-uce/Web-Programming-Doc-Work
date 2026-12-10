const defaults = { preferredLanguage: "ES", audioRetentionDays: 7, weeklyReportOptIn: false };

export function mockProfile(token: string | null | undefined, preferences = defaults) {
  if (token !== "Bearer demo-admin" && token !== "Bearer demo-learner") return null;
  const admin = token === "Bearer demo-admin";
  return {
    id: admin ? "demo-admin" : "demo-learner",
    email: admin ? "admin@example.test" : "learner@example.test",
    displayName: admin ? "Demo Admin" : "Demo Learner",
    roles: [admin ? "ADMIN" : "USER"],
    entitlement: admin ? "DEMO_PREMIUM" : "FREE",
    preferences,
  };
}
