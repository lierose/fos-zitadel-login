import { loadMostRecentSession } from "@/lib/server/session";
import { getBrandingSettings, getDefaultOrg, getLoginSettings } from "@/lib/server/zitadel";
import { cleanup, render, screen } from "@testing-library/react";
import { create } from "@zitadel/client";
import { OrganizationSchema } from "@zitadel/proto/zitadel/org/v2/org_pb";
import { SessionSchema } from "@zitadel/proto/zitadel/session/v2/session_pb";
import { LoginSettingsSchema } from "@zitadel/proto/zitadel/settings/v2/login_settings_pb";
import { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Page from "./page";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("next-intl/server", () => ({ getTranslations: vi.fn() }));
vi.mock("@/lib/server/service-url", () => ({
  getServiceConfig: () => ({ serviceConfig: { baseUrl: "https://login.example" } }),
}));
vi.mock("@/lib/server/session", () => ({ loadMostRecentSession: vi.fn() }));
vi.mock("@/lib/server/zitadel", () => ({
  getDefaultOrg: vi.fn(),
  getLoginSettings: vi.fn(),
  getBrandingSettings: vi.fn(),
}));
vi.mock("@/components/dynamic-theme", () => ({ DynamicTheme: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/alert", () => ({ Alert: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/translated", () => ({ Translated: ({ i18nKey }: { i18nKey: string }) => i18nKey }));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => null }));
vi.mock("@/components/password-form", () => ({
  PasswordForm: ({ organization, defaultOrganization }: { organization?: string; defaultOrganization?: string }) => (
    <form aria-label="Password" data-org={organization} data-default={defaultOrganization} />
  ),
}));

const serviceConfig = { baseUrl: "https://login.example" };
const session = create(SessionSchema, { factors: { user: { id: "user", organizationId: "session-org" } } });

function passwordPage(organization?: string) {
  return Page({ searchParams: Promise.resolve({ loginName: "user", organization }) });
}

describe("password page settings", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(loadMostRecentSession).mockResolvedValue(undefined);
    vi.mocked(getDefaultOrg).mockResolvedValue(create(OrganizationSchema, { id: "default-org" }));
  });

  it("starts both scoped reads before the session resolves for an explicit organization", async () => {
    const lookup = Promise.withResolvers<typeof session>();
    vi.mocked(loadMostRecentSession).mockReturnValueOnce(lookup.promise);
    const page = passwordPage("explicit");
    await vi.waitFor(() => expect(loadMostRecentSession).toHaveBeenCalledOnce());
    expect(getDefaultOrg).not.toHaveBeenCalled();
    expect(getBrandingSettings).toHaveBeenCalledWith({ serviceConfig, organization: "explicit" });
    expect(getLoginSettings).toHaveBeenCalledWith({ serviceConfig, organization: "explicit" });
    lookup.resolve(session);
    render(await page);
    expect(screen.getByRole("form")).toHaveAttribute("data-org", "explicit");
    expect(getLoginSettings).toHaveBeenCalledOnce();
  });

  it("waits for the session organization before reading settings and keeps the form unscoped", async () => {
    const lookup = Promise.withResolvers<typeof session>();
    vi.mocked(loadMostRecentSession).mockReturnValueOnce(lookup.promise);
    const page = passwordPage();
    await vi.waitFor(() => expect(getDefaultOrg).toHaveBeenCalledOnce());
    expect(loadMostRecentSession).toHaveBeenCalledOnce();
    expect(getLoginSettings).not.toHaveBeenCalled();
    expect(getBrandingSettings).not.toHaveBeenCalled();
    lookup.resolve(session);
    render(await page);
    expect(getBrandingSettings).toHaveBeenCalledWith({ serviceConfig, organization: "session-org" });
    expect(getLoginSettings).toHaveBeenCalledWith({ serviceConfig, organization: "session-org" });
    expect(screen.getByRole("form")).not.toHaveAttribute("data-org");
    expect(screen.getByRole("form")).toHaveAttribute("data-default", "default-org");
  });

  it.each([true, false])("preserves ignoreUnknownUsernames=%s without a session", async (ignoreUnknownUsernames) => {
    vi.mocked(getLoginSettings).mockResolvedValueOnce(create(LoginSettingsSchema, { ignoreUnknownUsernames }));
    render(await passwordPage());
    expect(getLoginSettings).toHaveBeenCalledWith({ serviceConfig, organization: "default-org" });
    expect(screen.getByRole("form")).not.toHaveAttribute("data-org");
    // The upstream password fallback deliberately avoids exposing session existence.
    expect(screen.queryByText("unknownContext")).toBeNull();
  });

  it("keeps the instance scope if neither the session nor a default organization is available", async () => {
    vi.mocked(getDefaultOrg).mockResolvedValueOnce(null);
    await passwordPage();
    expect(getLoginSettings).toHaveBeenCalledWith({ serviceConfig, organization: undefined });
    expect(getBrandingSettings).toHaveBeenCalledWith({ serviceConfig, organization: undefined });
  });

  it("does not fall back to another organization when scoped settings fail", async () => {
    vi.mocked(getLoginSettings).mockRejectedValueOnce(new Error("settings unavailable"));
    await expect(passwordPage("explicit")).rejects.toThrow("settings unavailable");
    expect(getLoginSettings).toHaveBeenCalledOnce();
    expect(getDefaultOrg).not.toHaveBeenCalled();
  });

  it("propagates session failures before looking up a fallback policy", async () => {
    vi.mocked(loadMostRecentSession).mockRejectedValueOnce(new Error("session unavailable"));
    await expect(passwordPage()).rejects.toThrow("session unavailable");
    expect(getLoginSettings).not.toHaveBeenCalled();
  });
});
