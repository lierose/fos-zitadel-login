import { cleanup, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/headers", () => ({ headers: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`REDIRECT:${url}`);
  }),
}));
vi.mock("next-intl/server", () => ({ getTranslations: vi.fn(async () => (key: string) => key) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...props }: React.ComponentProps<"a">) => (
    <a href={String(href)} {...props}>
      {children}
    </a>
  ),
}));
vi.mock("@/components/alert", () => ({
  AlertType: { INFO: "info" },
  Alert: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/components/button", () => ({
  ButtonVariants: { Primary: "primary" },
  Button: ({ children }: { children: React.ReactNode }) => <button>{children}</button>,
}));
vi.mock("@/components/dynamic-theme", () => ({
  DynamicTheme: ({ children, headerAction }: { children: React.ReactNode; headerAction?: React.ReactNode }) => (
    <main>
      {headerAction}
      {children}
    </main>
  ),
}));
vi.mock("@/components/enable-mfa-button", () => ({
  EnableMfaButton: ({ children }: { children: React.ReactNode }) => <button>{children}</button>,
}));
vi.mock("@/components/translated", () => ({
  Translated: ({ i18nKey, namespace }: { i18nKey: string; namespace: string }) => <span>{`${namespace}.${i18nKey}`}</span>,
}));
vi.mock("@/components/user-avatar", () => ({ UserAvatar: () => <div>user-avatar</div> }));
vi.mock("@/components/app-tiles", () => ({
  AppTiles: ({ apps }: { apps: Array<{ id: string; name: string; url: string }> }) => (
    <div>
      {apps.map((app) => (
        <a key={app.id} href={app.url}>
          {app.name}
        </a>
      ))}
    </div>
  ),
}));

vi.mock("@/lib/app-catalog", async (importOriginal) => ({ ...(await importOriginal()), getAppCatalog: vi.fn() }));
vi.mock("@/lib/server/next-url", () => ({ resolveRedirectUri: vi.fn() }));
vi.mock("@/lib/server/cookies", () => ({ getMostRecentCookieWithLoginname: vi.fn(), getSessionCookieById: vi.fn() }));
vi.mock("@/lib/server/host", () => ({ getPublicHostWithProtocol: vi.fn() }));
vi.mock("@/lib/server/portal-authorizations", () => ({
  listActiveUserAuthorizations: vi.fn(),
  matchAppsToAuthorizations: vi.fn(),
}));
vi.mock("@/lib/server/service-url", () => ({ getServiceConfig: vi.fn() }));
vi.mock("@/lib/server/session", () => ({
  isSessionValid: vi.fn(),
  loadMostRecentSession: vi.fn(),
  loadSessionById: vi.fn(),
}));
vi.mock("@/lib/server/zitadel", () => ({ getBrandingSettings: vi.fn(), getLoginSettings: vi.fn(), getSession: vi.fn() }));

import { AppCatalogConfigError, getAppCatalog } from "@/lib/app-catalog";
import { getSessionCookieById } from "@/lib/server/cookies";
import { resolveRedirectUri } from "@/lib/server/next-url";
import { listActiveUserAuthorizations, matchAppsToAuthorizations } from "@/lib/server/portal-authorizations";
import { getServiceConfig } from "@/lib/server/service-url";
import { isSessionValid, loadMostRecentSession, loadSessionById } from "@/lib/server/session";
import { getBrandingSettings, getSession } from "@/lib/server/zitadel";
import { Code, ConnectError } from "@connectrpc/connect";
import { headers } from "next/headers";
import Page from "./page";

const session = {
  id: "session-1",
  factors: {
    user: { id: "user-1", loginName: "user@example.com", displayName: "User", organizationId: "org-1" },
    password: { verifiedAt: {} },
  },
};
const apps = [
  { id: "fos", name: "FOS", url: "https://fos.example.se", projectId: "project-1" },
  { id: "grafana", name: "Grafana", url: "https://grafana.example.se", projectId: "project-2" },
];
const securityApp = {
  id: "security-console",
  name: "Security Console",
  url: "https://security.example.se",
  projectId: "project-3",
  profilePath: "/profile",
};

async function renderPage(searchParams: Record<string, string | undefined> = {}) {
  return render(await Page({ searchParams: Promise.resolve(searchParams) }));
}

describe("signed-in portal page", () => {
  afterEach(cleanup);

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(headers).mockResolvedValue(new Headers({ host: "login.example.se" }) as never);
    vi.mocked(getServiceConfig).mockReturnValue({ serviceConfig: {} as never, forwardedHost: undefined });
    vi.mocked(getBrandingSettings).mockResolvedValue(undefined as never);
    vi.mocked(loadMostRecentSession).mockResolvedValue(session as never);
    vi.mocked(loadSessionById).mockResolvedValue(session as never);
    vi.mocked(getSession).mockResolvedValue({ session } as never);
    vi.mocked(isSessionValid).mockResolvedValue(true);
    vi.mocked(resolveRedirectUri).mockResolvedValue("/signedin?loginName=user%40example.com");
    vi.mocked(getAppCatalog).mockReturnValue(apps);
    vi.mocked(listActiveUserAuthorizations).mockResolvedValue([]);
    vi.mocked(matchAppsToAuthorizations).mockReturnValue([apps[0]]);
  });

  it("shows one available app as a clickable choice for a valid session", async () => {
    await renderPage();
    expect(screen.getByRole("link", { name: "FOS" })).toHaveAttribute("href", "https://fos.example.se");
    expect(screen.queryByRole("link", { name: "signedin.portal.myProfile" })).not.toBeInTheDocument();
    expect(screen.getByText("signedin.portal.securitySettings")).toBeInTheDocument();
    expect(getAppCatalog).toHaveBeenCalledOnce();
  });

  it("returns an expired session to login before reading the catalog", async () => {
    vi.mocked(isSessionValid).mockResolvedValue(false);
    await expect(Page({ searchParams: Promise.resolve({}) })).rejects.toThrow("REDIRECT:/loginname");
    expect(getAppCatalog).not.toHaveBeenCalled();
  });

  it("returns a removed explicit session to login before reading the catalog", async () => {
    vi.mocked(loadSessionById).mockResolvedValue(undefined);
    vi.mocked(getSessionCookieById).mockResolvedValue({ id: "session-1", token: "token" } as never);
    vi.mocked(getSession).mockRejectedValue(new ConnectError("missing", Code.NotFound));
    await expect(Page({ searchParams: Promise.resolve({ sessionId: "session-1" }) })).rejects.toThrow("REDIRECT:/loginname");
    expect(getAppCatalog).not.toHaveBeenCalled();
  });

  it("shows an authorization message when no apps match", async () => {
    vi.mocked(matchAppsToAuthorizations).mockReturnValue([]);
    await renderPage();
    expect(screen.getByText("signedin.portal.noApps")).toBeInTheDocument();
  });

  it("shows multiple matching apps", async () => {
    vi.mocked(matchAppsToAuthorizations).mockReturnValue(apps);
    await renderPage();
    expect(screen.getByRole("link", { name: "FOS" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Grafana" })).toBeInTheDocument();
  });

  it("links to the profile route of an authorized catalog app", async () => {
    vi.mocked(matchAppsToAuthorizations).mockReturnValue([apps[0], securityApp]);
    await renderPage();

    expect(screen.getByRole("link", { name: "signedin.portal.myProfile" })).toHaveAttribute(
      "href",
      "https://security.example.se/profile",
    );
  });

  it("shows a distinct catalog configuration error", async () => {
    vi.mocked(getAppCatalog).mockImplementation(() => {
      throw new AppCatalogConfigError("bad catalog");
    });
    await renderPage();
    expect(screen.getByText("signedin.portal.configurationErrorTitle")).toBeInTheDocument();
    expect(listActiveUserAuthorizations).not.toHaveBeenCalled();
  });

  it("shows a retryable temporary error when ZITADEL fails", async () => {
    vi.mocked(listActiveUserAuthorizations).mockRejectedValue(new Error("unavailable"));
    await renderPage();
    expect(screen.getByText("signedin.portal.temporaryErrorTitle")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "signedin.portal.retry" })).toHaveAttribute("href", "/signedin");
  });

  it.each(["oidc_request", "saml_request"])("does not read the portal for an app-initiated %s flow", async (requestId) => {
    vi.mocked(resolveRedirectUri).mockResolvedValue("https://app.example.se/callback");
    await renderPage({ requestId, sessionId: "session-1" });
    expect(getAppCatalog).not.toHaveBeenCalled();
    expect(listActiveUserAuthorizations).not.toHaveBeenCalled();
  });

  it("keeps device authorization on its confirmation message without reading the portal", async () => {
    const { getSessionCookieById } = await import("@/lib/server/cookies");
    vi.mocked(getSessionCookieById).mockResolvedValue({ id: "session-1", token: "token" } as never);
    await renderPage({ requestId: "device_request", sessionId: "session-1" });
    expect(screen.getByText("signedin.deviceComplete")).toBeInTheDocument();
    expect(getAppCatalog).not.toHaveBeenCalled();
  });
});
