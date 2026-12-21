import { getSessionCookieById } from "@/lib/server/cookies";
import { loadMostRecentSession } from "@/lib/server/session";
import { checkUserVerification } from "@/lib/server/verify-helper";
import {
  getActiveIdentityProviders,
  getBrandingSettings,
  getLoginSettings,
  getSession,
  getUserByID,
  listAuthenticationMethodTypes,
} from "@/lib/server/zitadel";
import { create } from "@zitadel/client";
import { SessionSchema } from "@zitadel/proto/zitadel/session/v2/session_pb";
import { GetSessionResponseSchema } from "@zitadel/proto/zitadel/session/v2/session_service_pb";
import { GetActiveIdentityProvidersResponseSchema } from "@zitadel/proto/zitadel/settings/v2/settings_service_pb";
import {
  GetUserByIDResponseSchema,
  ListAuthenticationMethodTypesResponseSchema,
} from "@zitadel/proto/zitadel/user/v2/user_service_pb";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(url);
  },
}));
vi.mock("next-intl/server", () => ({ getTranslations: vi.fn() }));
vi.mock("@/lib/server/service-url", () => ({
  getServiceConfig: () => ({ serviceConfig: { baseUrl: "https://login.example" } }),
}));
vi.mock("@/lib/server/session", () => ({ loadMostRecentSession: vi.fn() }));
vi.mock("@/lib/server/cookies", () => ({ getSessionCookieById: vi.fn() }));
vi.mock("@/lib/server/verify-helper", () => ({ checkUserVerification: vi.fn() }));
vi.mock("@/lib/server/zitadel", () => ({
  getLoginSettings: vi.fn(),
  getBrandingSettings: vi.fn(),
  getUserByID: vi.fn(),
  getActiveIdentityProviders: vi.fn(),
  getSession: vi.fn(),
  listAuthenticationMethodTypes: vi.fn(),
}));
vi.mock("@/components/alert", () => ({ Alert: vi.fn() }));
vi.mock("@/components/back-button", () => ({ BackButton: vi.fn() }));
vi.mock("@/components/choose-authenticator-to-setup", () => ({ ChooseAuthenticatorToSetup: vi.fn() }));
vi.mock("@/components/dynamic-theme", () => ({ DynamicTheme: vi.fn() }));
vi.mock("@/components/translated", () => ({ Translated: vi.fn() }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: vi.fn() }));
vi.mock("@/components/sign-in-with-idp", () => ({ SignInWithIdp: vi.fn() }));

const serviceConfig = { baseUrl: "https://login.example" };
const session = create(SessionSchema, {
  id: "session",
  factors: { user: { id: "user", loginName: "local", organizationId: "org" } },
});

describe("authenticator setup", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadMostRecentSession).mockResolvedValue(session);
    vi.mocked(getUserByID).mockResolvedValue(create(GetUserByIDResponseSchema));
    vi.mocked(listAuthenticationMethodTypes).mockResolvedValue(create(ListAuthenticationMethodTypesResponseSchema));
    vi.mocked(getActiveIdentityProviders).mockResolvedValue(create(GetActiveIdentityProvidersResponseSchema));
    vi.mocked(checkUserVerification).mockResolvedValue(true);
  });

  it("starts independent reads together using only the resolved session's scope", async () => {
    const methods = Promise.withResolvers<Awaited<ReturnType<typeof listAuthenticationMethodTypes>>>();
    vi.mocked(listAuthenticationMethodTypes).mockReturnValueOnce(methods.promise);
    const page = Page({ searchParams: Promise.resolve({ loginName: "local" }) });
    await vi.waitFor(() => expect(listAuthenticationMethodTypes).toHaveBeenCalledWith({ serviceConfig, userId: "user" }));
    expect(getUserByID).toHaveBeenCalledWith({ serviceConfig, userId: "user" });
    expect(getBrandingSettings).toHaveBeenCalledWith({ serviceConfig, organization: "org" });
    expect(getLoginSettings).toHaveBeenCalledWith({ serviceConfig, organization: "org" });
    expect(checkUserVerification).not.toHaveBeenCalled();
    expect(getActiveIdentityProviders).not.toHaveBeenCalled();
    methods.resolve(create(ListAuthenticationMethodTypesResponseSchema));
    await page;
    expect(checkUserVerification).toHaveBeenCalledWith("user");
    expect(getActiveIdentityProviders).toHaveBeenCalledWith({ serviceConfig, orgId: "org", linking_allowed: true });
  });

  it("checks the explicit session cookie and redirects to verification before loading providers", async () => {
    vi.mocked(getSessionCookieById).mockResolvedValue({
      id: "session",
      token: "test",
      loginName: "local",
      organization: "org",
      creationTs: "1",
      expirationTs: "2",
      changeTs: "1",
    });
    vi.mocked(getSession).mockResolvedValue(create(GetSessionResponseSchema, { session }));
    vi.mocked(checkUserVerification).mockResolvedValue(false);
    await expect(
      Page({ searchParams: Promise.resolve({ sessionId: "session", organization: "org", requestId: "oidc_test" }) }),
    ).rejects.toThrow("/verify?loginName=local&invite=true&send=true&requestId=oidc_test&organization=org");
    expect(getSessionCookieById).toHaveBeenCalledWith({ sessionId: "session", organization: "org" });
    expect(getSession).toHaveBeenCalledWith({ serviceConfig, sessionId: "session", sessionToken: "test" });
    expect(getActiveIdentityProviders).not.toHaveBeenCalled();
  });

  it("does not start any reads for an absent explicit cookie", async () => {
    await Page({ searchParams: Promise.resolve({ sessionId: "missing" }) });
    expect(getSession).not.toHaveBeenCalled();
    expect(getLoginSettings).not.toHaveBeenCalled();
    expect(listAuthenticationMethodTypes).not.toHaveBeenCalled();
    expect(getActiveIdentityProviders).not.toHaveBeenCalled();
  });

  it("stops if any required lookup fails", async () => {
    vi.mocked(getUserByID).mockRejectedValueOnce(new Error("user unavailable"));
    await expect(Page({ searchParams: Promise.resolve({ loginName: "local" }) })).rejects.toThrow("user unavailable");
    expect(checkUserVerification).not.toHaveBeenCalled();
    expect(getActiveIdentityProviders).not.toHaveBeenCalled();
  });
});
