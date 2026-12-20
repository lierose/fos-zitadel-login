import { Alert } from "@/components/alert";
import { DynamicTheme } from "@/components/dynamic-theme";
import { PasswordForm } from "@/components/password-form";
import { Translated } from "@/components/translated";
import { UserAvatar } from "@/components/user-avatar";
import { getServiceConfig } from "@/lib/service-url";
import { loadMostRecentSession } from "@/lib/session";
import { getBrandingSettings, getDefaultOrg, getLoginSettings } from "@/lib/zitadel";
import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("password");
  return { title: t("verify.title") };
}

export default async function Page(props: { searchParams: Promise<Record<string | number | symbol, string | undefined>> }) {
  const searchParams = await props.searchParams;
  const { loginName, organization, requestId } = searchParams;

  const _headers = await headers();
  const { serviceConfig } = getServiceConfig(_headers);

  const loadSettings = (orgId?: string) =>
    Promise.all([
      getBrandingSettings({ serviceConfig, organization: orgId }),
      getLoginSettings({ serviceConfig, organization: orgId }),
    ]);

  // Only an explicit organization lets us start policy reads before session discovery.
  const [sessionFactors, defaultOrg, scopedSettings] = await Promise.all([
    loadMostRecentSession({ serviceConfig, sessionParams: { loginName, organization } }),
    organization ? undefined : getDefaultOrg({ serviceConfig }),
    organization ? loadSettings(organization) : undefined,
  ]);

  // Unknown usernames may have no session. Keep the default separate from the caller's scope.
  const defaultOrganization = defaultOrg?.id;
  const [branding, loginSettings] =
    scopedSettings ??
    (await loadSettings(organization ?? sessionFactors?.factors?.user?.organizationId ?? defaultOrganization));

  return (
    <DynamicTheme branding={branding}>
      <div className="flex flex-col space-y-4">
        <h1>
          <Translated i18nKey="verify.title" namespace="password" />
        </h1>
        <p className="ztdl-p">
          <Translated i18nKey="verify.description" namespace="password" />
        </p>

        {sessionFactors ? (
          <UserAvatar
            loginName={loginName ?? sessionFactors.factors?.user?.loginName}
            displayName={sessionFactors.factors?.user?.displayName}
            showDropdown
            searchParams={searchParams}
          ></UserAvatar>
        ) : loginName ? (
          <UserAvatar loginName={loginName} displayName={loginName} showDropdown searchParams={searchParams}></UserAvatar>
        ) : null}
      </div>

      <div className="w-full">
        {/* show error only if usernames should be shown to be unknown */}
        {(!sessionFactors || !loginName) && !loginSettings?.ignoreUnknownUsernames && (
          <div className="py-4">
            <Alert>
              <Translated i18nKey="unknownContext" namespace="error" />
            </Alert>
          </div>
        )}

        {loginName && (
          <PasswordForm
            loginName={loginName}
            requestId={requestId}
            organization={organization} // stick to "organization" as we still want to do user discovery based on the searchParams not the default organization, later the organization is determined by the found user
            defaultOrganization={defaultOrganization}
            loginSettings={loginSettings}
          />
        )}
      </div>
    </DynamicTheme>
  );
}
