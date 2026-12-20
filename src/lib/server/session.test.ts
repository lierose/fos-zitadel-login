import { create, timestampFromDate } from "@zitadel/client";
import { SessionSchema } from "@zitadel/proto/zitadel/session/v2/session_pb";
import { LoginSettingsSchema } from "@zitadel/proto/zitadel/settings/v2/login_settings_pb";
import {
  AuthenticationMethodType,
  ListAuthenticationMethodTypesResponseSchema,
} from "@zitadel/proto/zitadel/user/v2/user_service_pb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { completeFlowOrGetUrl } from "../client";
import { getLoginSettings, listAuthenticationMethodTypes } from "../zitadel";
import { sendLoginname } from "./loginname";
import { continueWithSession } from "./session";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("../service-url", () => ({ getServiceConfig: () => ({ serviceConfig: { baseUrl: "https://login.example" } }) }));
vi.mock("../logger", () => ({ createLogger: () => ({ warn: vi.fn() }) }));
vi.mock("../client", () => ({ completeFlowOrGetUrl: vi.fn() }));
vi.mock("../cookies", () => ({}));
vi.mock("../verify-helper", () => import("../mfa-helper"));
vi.mock("../zitadel", () => ({ getLoginSettings: vi.fn(), listAuthenticationMethodTypes: vi.fn() }));
vi.mock("./cookie", () => ({}));
vi.mock("./loginname", () => ({ sendLoginname: vi.fn() }));

const session = create(SessionSchema, {
  id: "session-1",
  factors: {
    user: { id: "user-1", loginName: "local", organizationId: "org-1" },
    password: { verifiedAt: timestampFromDate(new Date()) },
  },
});
const defaultRedirectUri = "https://app.example";

describe("continuing with a remembered session", () => {
  afterEach(() => vi.unstubAllEnvs());
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("EMAIL_VERIFICATION", "false");
    vi.mocked(getLoginSettings).mockResolvedValue(create(LoginSettingsSchema, { defaultRedirectUri }));
    vi.mocked(listAuthenticationMethodTypes).mockResolvedValue(create(ListAuthenticationMethodTypesResponseSchema));
    vi.mocked(sendLoginname).mockResolvedValue({ redirect: "/mfa" });
  });

  it("reads the current policy once for the direct portal and never uses an application redirect", async () => {
    await continueWithSession(session);
    expect(getLoginSettings).toHaveBeenCalledExactlyOnceWith({
      serviceConfig: { baseUrl: "https://login.example" },
      organization: "org-1",
    });
    expect(listAuthenticationMethodTypes).toHaveBeenCalledOnce();
    expect(completeFlowOrGetUrl).toHaveBeenCalledWith({ loginName: "local", organization: "org-1" });
  });

  it.each(["oidc_request", "saml_request", "device_request"])("preserves the %s request and redirect", async (requestId) => {
    await continueWithSession({ ...session, requestId });
    expect(completeFlowOrGetUrl).toHaveBeenCalledWith(
      { sessionId: session.id, requestId, organization: "org-1" },
      defaultRedirectUri,
    );
  });

  it.each(["policy", "configured method"])("requires reauthentication when MFA is required by %s", async (reason) => {
    if (reason === "policy") {
      vi.mocked(getLoginSettings).mockResolvedValue(create(LoginSettingsSchema, { forceMfa: true }));
    } else {
      vi.mocked(listAuthenticationMethodTypes).mockResolvedValue(
        create(ListAuthenticationMethodTypesResponseSchema, { authMethodTypes: [AuthenticationMethodType.TOTP] }),
      );
    }
    await expect(continueWithSession(session)).resolves.toEqual({ redirect: "/mfa" });
    expect(completeFlowOrGetUrl).not.toHaveBeenCalled();
    expect(sendLoginname).toHaveBeenCalledWith(expect.objectContaining({ loginName: "local", organization: "org-1" }));
  });

  it("does not continue when policy lookup fails", async () => {
    vi.mocked(getLoginSettings).mockRejectedValue(new Error("unavailable"));
    await expect(continueWithSession(session)).rejects.toThrow("unavailable");
    expect(completeFlowOrGetUrl).not.toHaveBeenCalled();
  });
});
