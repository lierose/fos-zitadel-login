"use client";

import { AccountSessionGroup, isActiveNow } from "@/lib/account-sessions";
import { handleServerActionResponse } from "@/lib/client-utils";
import { sendLoginname } from "@/lib/server/loginname";
import { clearSession, continueWithSession, ContinueWithSessionCommand } from "@/lib/server/session";
import { ArrowPathIcon, ArrowRightIcon, EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { timestampDate } from "@zitadel/client";
import moment from "moment";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { AutoSubmitForm } from "./auto-submit-form";
import { Avatar } from "./avatar";
export { getSessionPresentation as isSessionPrimaryFactorAndLifetimeValid } from "@/lib/account-sessions";

type Props = {
  group: AccountSessionGroup;
  onForgotten: () => void;
  requestId?: string;
};

export function SessionItem({ group, onForgotten, requestId }: Props) {
  const locale = useLocale();
  const t = useTranslations("accounts");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [samlData, setSamlData] = useState<{ url: string; fields: Record<string, string> } | null>(null);

  moment.locale(locale === "zh" ? "zh-cn" : locale);

  const relativeVerified = group.verifiedAt ? moment(timestampDate(group.verifiedAt)).fromNow() : "";
  const expirationDate = group.selectedSession.expirationDate
    ? timestampDate(group.selectedSession.expirationDate)
    : undefined;
  const relativeExpired =
    expirationDate && expirationDate.getTime() <= Date.now()
      ? moment(expirationDate).fromNow()
      : group.verifiedAt
        ? relativeVerified
        : group.selectedSession.changeDate
          ? moment(timestampDate(group.selectedSession.changeDate)).fromNow()
          : moment().fromNow();
  const status = group.valid
    ? isActiveNow(group.verifiedAt)
      ? t("activeNow")
      : t("verifiedStatus", { time: relativeVerified })
    : t("expiredStatus", { time: relativeExpired });

  async function selectAccount() {
    setLoading(true);
    setError(null);
    try {
      if (group.valid) {
        const command: ContinueWithSessionCommand = { ...group.selectedSession, requestId };
        const response = await continueWithSession(command);
        handleServerActionResponse(response, router, setSamlData, setError);
      } else {
        const response = await sendLoginname({
          loginName: group.loginName,
          organization: group.organizationId,
          requestId,
        });
        handleServerActionResponse(response, router, setSamlData, setError);
      }
    } catch {
      setError(t("errors.internal"));
    } finally {
      setLoading(false);
    }
  }

  async function forgetAccount() {
    setLoading(true);
    setError(null);
    try {
      for (const sessionId of group.sessionIds) {
        await clearSession({ sessionId });
      }
      onForgotten();
    } catch {
      setError(t("errors.forget"));
    } finally {
      setLoading(false);
      setMenuOpen(false);
    }
  }

  return (
    <div>
      {samlData && <AutoSubmitForm url={samlData.url} fields={samlData.fields} />}
      <div className="border-divider-light dark:border-divider-dark relative flex min-h-[72px] rounded-md border transition focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--auth-focus)] hover:bg-black/5 dark:hover:bg-white/5">
        <button
          type="button"
          disabled={loading}
          onClick={selectAccount}
          className="group flex min-w-0 flex-1 items-center gap-3 rounded-l-md px-4 py-3 text-left focus-visible:outline-none disabled:opacity-60"
        >
          <Avatar size="base" loginName={group.loginName} name={group.displayName} />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-medium">{group.displayName}</span>
            <span className="block truncate text-sm opacity-75">{group.loginName}</span>
            {group.organizationName && <span className="block truncate text-xs opacity-65">{group.organizationName}</span>}
          </span>
          <span
            className={`hidden shrink-0 rounded border px-2 py-1 text-xs sm:block ${
              group.valid ? "border-emerald-500/50 text-emerald-700 dark:text-emerald-300" : "border-current opacity-65"
            }`}
          >
            {status}
          </span>
          {group.valid ? <ArrowRightIcon className="h-5 w-5 shrink-0" /> : <ArrowPathIcon className="h-5 w-5 shrink-0" />}
        </button>

        <div className="relative flex items-center pr-2">
          <button
            type="button"
            aria-label={t("accountMenu", { name: group.displayName })}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="flex h-11 w-11 items-center justify-center rounded-md opacity-70 hover:bg-black/10 hover:opacity-100 focus-visible:outline-none dark:hover:bg-white/10"
          >
            <EllipsisHorizontalIcon className="h-5 w-5" />
          </button>
          {menuOpen && (
            <div className="auth-panel absolute top-[calc(100%-4px)] right-2 z-20 min-w-40 rounded-md border p-1 shadow-xl">
              <button
                type="button"
                disabled={loading}
                onClick={forgetAccount}
                className="min-h-11 w-full rounded px-3 py-2 text-left text-sm hover:bg-black/5 focus-visible:outline-none disabled:opacity-60 dark:hover:bg-white/10"
              >
                {t("forget")}
              </button>
            </div>
          )}
        </div>
      </div>
      <p className="mt-1 px-1 text-xs sm:hidden">{status}</p>
      {error && <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}
