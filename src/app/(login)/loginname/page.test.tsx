import { getActiveIdentityProviders, getBrandingSettings, getDefaultOrg, getLoginSettings } from "@/lib/server/zitadel";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next-intl/server", () => ({ getTranslations: vi.fn() }));
vi.mock("@/lib/server/service-url", () => ({
  getServiceConfig: () => ({ serviceConfig: { baseUrl: "https://login.example" } }),
}));
vi.mock("@/lib/server/cookies", () => ({ getAllSessionCookieIds: async () => [] }));
vi.mock("@/lib/server/zitadel", () => ({
  getDefaultOrg: vi.fn(async () => ({ id: "default" })),
  getLoginSettings: vi.fn(),
  getActiveIdentityProviders: vi.fn(async () => ({ identityProviders: [] })),
  getBrandingSettings: vi.fn(),
}));
vi.mock("@/components/dynamic-theme", () => ({ DynamicTheme: vi.fn() }));
vi.mock("@/components/translated", () => ({ Translated: vi.fn() }));
vi.mock("@/components/username-form", () => ({ UsernameForm: vi.fn() }));
vi.mock("@/components/sign-in-with-idp", () => ({ SignInWithIdp: vi.fn() }));

describe("login form settings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    { organization: "selected", expected: "selected" },
    { organization: undefined, expected: "default" },
  ])("loads all settings for the $expected organization in parallel", async ({ organization, expected }) => {
    const serviceConfig = { baseUrl: "https://login.example" };
    const policy = Promise.withResolvers<undefined>();
    vi.mocked(getLoginSettings).mockReturnValueOnce(policy.promise);
    const page = Page({ searchParams: Promise.resolve({ organization }) });

    try {
      await vi.waitFor(() => expect(getLoginSettings).toHaveBeenCalledWith({ serviceConfig, organization: expected }));
      expect(getDefaultOrg).toHaveBeenCalledTimes(organization ? 0 : 1);
      expect(getActiveIdentityProviders).toHaveBeenCalledWith({ serviceConfig, orgId: expected });
      expect(getBrandingSettings).toHaveBeenCalledWith({ serviceConfig, organization: expected });
    } finally {
      policy.resolve(undefined);
      await page;
    }
  });
});
