"use client";

import { AccountSessionGroup, isActiveNow } from "@/lib/account-sessions";
import { sendLoginname } from "@/lib/actions/loginname";
import { clearSession, continueWithSession, ContinueWithSessionCommand } from "@/lib/actions/session";
import { handleServerActionResponse } from "@/lib/client-utils";
import { useSettledAction } from "@/lib/settled-action";
import { ArrowPathIcon, ArrowRightIcon, EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { timestampDate } from "@zitadel/client";
import { useFormatter, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Avatar } from "./avatar";
export { getSessionPresentation as isSessionPrimaryFactorAndLifetimeValid } from "@/lib/account-sessions";

type Props = {
  group: AccountSessionGroup;
  now: Date;
  onForgotten: () => void;
  requestId?: string;
};

export function SessionItem({ group, now, onForgotten, requestId }: Props) {
  const formatter = useFormatter();
  const t = useTranslations("accounts");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const runAction = useSettledAction();
  const continuing = useRef(false);

  const { expirationDate, changeDate } = group.selectedSession;
  const expiresAt = expirationDate ? timestampDate(expirationDate) : undefined;
  const lastActivity = group.verifiedAt ?? changeDate;
  const statusDate = expiresAt && expiresAt <= now ? expiresAt : lastActivity ? timestampDate(lastActivity) : now;
  const status =
    group.valid && isActiveNow(group.verifiedAt, now)
      ? t("activeNow")
      : t(group.valid ? "verifiedStatus" : "expiredStatus", { time: formatter.relativeTime(statusDate, now) });

  async function selectAccount() {
    if (continuing.current) return;
    continuing.current = true;
    setLoading(true);
    setError(null);
    try {
      if (group.valid) {
        const command: ContinueWithSessionCommand = { sessionId: group.selectedSession.id, requestId };
        const response = await runAction(() => continueWithSession(command));
        handleServerActionResponse(response, router, (error) => setError(error));
      } else {
        const response = await runAction(() =>
          sendLoginname({
            loginName: group.loginName,
            organization: group.organizationId,
            requestId,
          }),
        );
        handleServerActionResponse(response, router, (error) => setError(error));
      }
    } catch {
      setError(t("errors.internal"));
    } finally {
      continuing.current = false;
      setLoading(false);
    }
  }

  async function forgetAccount() {
    setLoading(true);
    setError(null);
    try {
      for (const sessionId of group.sessionIds) {
        const response = await clearSession({ sessionId });
        if (response?.error) {
          setError(response.error);
          return;
        }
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
