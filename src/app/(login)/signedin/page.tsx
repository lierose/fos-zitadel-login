import { Alert, AlertType } from "@/components/alert";
import { AppTiles } from "@/components/app-tiles";
import { Button, ButtonVariants } from "@/components/button";
import { DynamicTheme } from "@/components/dynamic-theme";
import { EnableMfaButton } from "@/components/enable-mfa-button";
import { ThemeIcon } from "@/components/theme-icon";
import { Translated } from "@/components/translated";
import { UserAvatar } from "@/components/user-avatar";
import { AppCatalogConfigError, getAppCatalog, profileUrlForApps } from "@/lib/app-catalog";
import { resolveRedirectUri } from "@/lib/client";
import { getMostRecentCookieWithLoginname, getSessionCookieById } from "@/lib/cookies";
import { completeDeviceAuthorization } from "@/lib/server/device";
import { getPublicHostWithProtocol } from "@/lib/server/host";
import { listActiveUserAuthorizations, matchAppsToAuthorizations } from "@/lib/server/portal-authorizations";
import { getServiceConfig } from "@/lib/service-url";
import { isSessionValid, loadMostRecentSession } from "@/lib/session";
import { getBrandingSettings, getSession, ServiceConfig } from "@/lib/zitadel";
import { LogOut, ShieldCheck } from "lucide-react";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("signedin");
  return { title: t("title", { user: "" }) };
}

async function loadSessionById(serviceConfig: ServiceConfig, sessionId: string, organization?: string) {
  const recent = await getSessionCookieById({ sessionId, organization });
  if (!recent) return undefined;

  try {
    const response = await getSession({ serviceConfig, sessionId: recent.id, sessionToken: recent.token });
    return response?.session;
  } catch (error) {
    const { Code, ConnectError } = await import("@connectrpc/connect");
    if (error instanceof ConnectError && error.code === Code.NotFound) return undefined;
    throw error;
  }
}

function loginUrl(loginName?: string, organization?: string): string {
  const params = new URLSearchParams();
  if (loginName) params.set("loginName", loginName);
  if (organization) params.set("organization", organization);
  return `/loginname${params.size ? `?${params}` : ""}`;
}

function currentSignedInUrl(searchParams: Record<string, string | undefined>): string {
  const params = new URLSearchParams();
  Object.entries(searchParams).forEach(([key, value]) => value && params.set(key, value));
  return `/signedin${params.size ? `?${params}` : ""}`;
}

export default async function Page(props: { searchParams: Promise<Record<string, string | undefined>> }) {
  const searchParams = await props.searchParams;
  const requestHeaders = await headers();
  const { serviceConfig } = getServiceConfig(requestHeaders);
  const { loginName, requestId, organization, sessionId } = searchParams;
  const branding = await getBrandingSettings({ serviceConfig, organization });
  const isDeviceFlow = requestId?.startsWith("device_") ?? false;

  if (isDeviceFlow) {
    const cookie = sessionId
      ? await getSessionCookieById({ sessionId, organization })
      : await getMostRecentCookieWithLoginname({ loginName, organization });
    if (cookie) {
      try {
        await completeDeviceAuthorization(requestId!.replace("device_", ""), {
          sessionId: cookie.id,
          sessionToken: cookie.token,
        });
      } catch (error) {
        console.error("Failed to complete device authorization", error);
        return (
          <DynamicTheme branding={branding}>
            <div className="flex flex-col space-y-4">
              <h1>
                <Translated i18nKey="error.title" namespace="signedin" />
              </h1>
              <p className="ztdl-p mb-6 block">
                <Translated i18nKey="error.description" namespace="signedin" />
              </p>
            </div>
            <div className="w-full">
              <Alert>
                <Translated i18nKey="temporaryError" namespace="signedin.portal" />
              </Alert>
            </div>
          </DynamicTheme>
        );
      }
    }
  }

  const session = sessionId
    ? await loadSessionById(serviceConfig, sessionId, organization)
    : await loadMostRecentSession({ serviceConfig, sessionParams: { loginName, organization } });

  const redirectUri = requestId
    ? await resolveRedirectUri(
        sessionId ? { sessionId, requestId } : { loginName: loginName ?? session?.factors?.user?.loginName ?? "" },
      )
    : undefined;
  const isSamePage = redirectUri?.startsWith("/signedin") ?? false;

  const mfaParams = new URLSearchParams();
  if (sessionId ?? session?.id) mfaParams.set("sessionId", sessionId ?? session?.id ?? "");
  if (organization ?? session?.factors?.user?.organizationId) {
    mfaParams.set("organization", organization ?? session?.factors?.user?.organizationId ?? "");
  }
  if (requestId) mfaParams.set("requestId", requestId);
  if (loginName ?? session?.factors?.user?.loginName) {
    mfaParams.set("loginName", loginName ?? session?.factors?.user?.loginName ?? "");
  }

  let portalContent: React.ReactNode = null;
  let profileUrl: string | undefined;
  if (requestId) {
    portalContent = isDeviceFlow ? (
      <Alert type={AlertType.INFO}>
        <Translated i18nKey="deviceComplete" namespace="signedin" />
      </Alert>
    ) : null;
  } else {
    if (!session?.factors?.user) redirect(loginUrl(loginName, organization));

    let validSession: boolean | undefined;
    try {
      validSession = await isSessionValid({ serviceConfig, session });
    } catch (error) {
      console.error("Failed to validate portal session", error);
      portalContent = <PortalError retryUrl={currentSignedInUrl(searchParams)} />;
    }

    if (validSession === false) {
      redirect(loginUrl(session.factors.user.loginName, session.factors.user.organizationId));
    }

    if (!portalContent) {
      try {
        const catalog = getAppCatalog(getPublicHostWithProtocol(requestHeaders));
        try {
          const authorizations = await listActiveUserAuthorizations({ serviceConfig, userId: session.factors.user.id });
          const apps = matchAppsToAuthorizations(catalog, authorizations);
          profileUrl = profileUrlForApps(apps);
          portalContent = apps.length ? <AppTiles apps={apps} /> : <NoApps />;
        } catch (error) {
          console.error("Failed to load portal authorizations", error);
          portalContent = <PortalError retryUrl={currentSignedInUrl(searchParams)} />;
        }
      } catch (error) {
        if (error instanceof AppCatalogConfigError) {
          console.error(error.message);
          portalContent = <CatalogError />;
        } else {
          throw error;
        }
      }
    }
  }

  const t = await getTranslations("signedin.portal");
  const isPortal = !requestId;
  return (
    <DynamicTheme
      branding={branding}
      variant={isPortal ? "portal" : "compact"}
      headerAction={
        isPortal ? (
          <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto">
            {profileUrl && (
              <a
                href={profileUrl}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-3 text-sm font-medium text-[var(--auth-muted)] transition-colors hover:text-[var(--auth-accent)] focus-visible:ring-2 focus-visible:ring-[var(--auth-focus)] focus-visible:outline-none"
              >
                <ThemeIcon lightSrc="/brands/security_onLight.svg" darkSrc="/brands/security_onDark.svg" />
                <Translated i18nKey="myProfile" namespace="signedin.portal" />
              </a>
            )}
            <UserAvatar
              loginName={loginName ?? session?.factors?.user?.loginName}
              displayName={session?.factors?.user?.displayName ?? loginName}
              showDropdown
              compact
              searchParams={searchParams}
            />
          </div>
        ) : undefined
      }
    >
      <div className="flex flex-col space-y-4">
        <h1 className={isPortal ? "text-left text-3xl font-bold sm:text-4xl" : undefined}>
          <Translated i18nKey="title" namespace="signedin" data={{ user: session?.factors?.user?.displayName }} />
        </h1>
        <p className="ztdl-p mb-6 block">
          <Translated i18nKey={requestId ? "description" : "portal.description"} namespace="signedin" />
        </p>
        {!isPortal && (
          <UserAvatar
            loginName={loginName ?? session?.factors?.user?.loginName}
            displayName={session?.factors?.user?.displayName ?? loginName}
            showDropdown={!isDeviceFlow}
            searchParams={searchParams}
          />
        )}
      </div>

      <div className="w-full">
        {portalContent}
        <div
          className={`mt-8 flex w-full flex-wrap items-center gap-3 border-t border-[var(--auth-panel-border)] pt-5 ${isPortal ? "justify-between" : "justify-end"}`}
        >
          {redirectUri && !isSamePage && (
            <Link href={redirectUri}>
              <Button type="submit" className="h-8 px-4 text-xs" variant={ButtonVariants.Primary}>
                <Translated i18nKey="continue" namespace="signedin" />
              </Button>
            </Link>
          )}
          {isPortal ? (
            <Link
              href={`/authenticator/set?${mfaParams}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-md px-3 text-sm text-[var(--auth-muted)] hover:text-[var(--auth-accent)]"
            >
              <ShieldCheck aria-hidden="true" className="h-5 w-5" />
              <Translated i18nKey="securitySettings" namespace="signedin.portal" />
            </Link>
          ) : (
            <EnableMfaButton href={`/authenticator/set?${mfaParams}`}>
              <Translated i18nKey="enableMfa" namespace="signedin.portal" />
            </EnableMfaButton>
          )}
          <Link
            aria-label={t("logout")}
            href="/logout"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3 text-sm text-[var(--auth-muted)] transition-colors hover:text-[var(--auth-accent)]"
            title={t("logout")}
          >
            <LogOut className="h-4 w-4" />
            {isPortal && <Translated i18nKey="logout" namespace="signedin.portal" />}
          </Link>
        </div>
      </div>
    </DynamicTheme>
  );
}

function NoApps() {
  return (
    <Alert type={AlertType.INFO}>
      <Translated i18nKey="noApps" namespace="signedin.portal" />
    </Alert>
  );
}

function CatalogError() {
  return (
    <Alert>
      <span className="font-semibold">
        <Translated i18nKey="configurationErrorTitle" namespace="signedin.portal" />
      </span>{" "}
      <Translated i18nKey="configurationErrorDescription" namespace="signedin.portal" />
    </Alert>
  );
}

function PortalError({ retryUrl }: { retryUrl: string }) {
  return (
    <div className="space-y-4">
      <Alert>
        <span className="font-semibold">
          <Translated i18nKey="temporaryErrorTitle" namespace="signedin.portal" />
        </span>{" "}
        <Translated i18nKey="temporaryError" namespace="signedin.portal" />
      </Alert>
      <Link
        href={retryUrl}
        className="inline-flex h-9 items-center rounded-md border border-gray-300 px-4 text-sm hover:bg-gray-100 dark:border-white/20 dark:hover:bg-white/10"
      >
        <Translated i18nKey="retry" namespace="signedin.portal" />
      </Link>
    </div>
  );
}
