"use client";

import { groupAccountSessions } from "@/lib/account-sessions";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { Session } from "@zitadel/proto/zitadel/session/v2/session_pb";
import { useEffect, useMemo, useState } from "react";
import { Alert } from "./alert";
import { SessionItem } from "./session-item";
import { Translated } from "./translated";

type Props = {
  sessions: Session[];
  now: Date;
  requestId?: string;
  organizationNames?: Record<string, string>;
};

export function SessionsList({ sessions, now, requestId, organizationNames = {} }: Props) {
  const [list, setList] = useState<Session[]>(sessions);
  const groups = useMemo(() => groupAccountSessions(list, organizationNames, now), [list, organizationNames, now]);
  const available = groups.filter(({ valid }) => valid);
  const expired = groups.filter(({ valid }) => !valid);
  const [expiredOpen, setExpiredOpen] = useState(expired.length === 1);

  useEffect(() => {
    setExpiredOpen(expired.length === 1);
  }, [expired.length]);

  const forgetGroup = (sessionIds: string[]) => {
    const ids = new Set(sessionIds);
    setList((current) => current.filter((session) => !ids.has(session.id)));
  };

  if (!groups.length) {
    return (
      <Alert>
        <Translated i18nKey="noResults" namespace="accounts" />
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {available.length > 0 && (
        <section aria-labelledby="available-accounts-heading" className="flex flex-col gap-2">
          <h2 id="available-accounts-heading" className="text-sm font-medium opacity-80">
            <Translated i18nKey="available" namespace="accounts" />
          </h2>
          <div className="flex flex-col gap-2">
            {available.map((group) => (
              <SessionItem
                key={group.key}
                group={group}
                now={now}
                requestId={requestId}
                onForgotten={() => forgetGroup(group.sessionIds)}
              />
            ))}
          </div>
        </section>
      )}

      {expired.length > 0 && (
        <section className="border-divider-light dark:border-divider-dark overflow-visible rounded-md border">
          <button
            type="button"
            aria-expanded={expiredOpen}
            onClick={() => setExpiredOpen((open) => !open)}
            className="flex min-h-12 w-full items-center gap-3 rounded-md px-4 py-3 text-left text-sm font-medium focus-visible:outline-none"
          >
            <span className="flex-1">
              <Translated i18nKey="expiredSessions" namespace="accounts" />
            </span>
            <span className="rounded border px-2 py-0.5 text-xs opacity-80">{expired.length}</span>
            <ChevronDownIcon className={`h-4 w-4 transition-transform ${expiredOpen ? "rotate-180" : ""}`} />
          </button>
          {expiredOpen && (
            <div className="border-divider-light dark:border-divider-dark flex flex-col gap-2 border-t p-2">
              {expired.map((group) => (
                <SessionItem
                  key={group.key}
                  group={group}
                  now={now}
                  requestId={requestId}
                  onForgotten={() => forgetGroup(group.sessionIds)}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
