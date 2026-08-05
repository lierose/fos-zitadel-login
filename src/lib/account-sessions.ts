import { Timestamp, timestampDate } from "@zitadel/client";
import { Session } from "@zitadel/proto/zitadel/session/v2/session_pb";

export const ACTIVE_SESSION_WINDOW_MS = 5 * 60 * 1000;

export type AccountSessionGroup = {
  key: string;
  userId: string;
  organizationId: string;
  organizationName?: string;
  displayName: string;
  loginName: string;
  selectedSession: Session;
  sessionIds: string[];
  valid: boolean;
  verifiedAt?: Timestamp;
};

function timestampValue(value?: Timestamp): number {
  return value ? timestampDate(value).getTime() : 0;
}

export function getSessionPresentation(
  session: Partial<Session>,
  now = new Date(),
): {
  valid: boolean;
  verifiedAt?: Timestamp;
} {
  const verifiedAt = [
    session.factors?.password?.verifiedAt,
    session.factors?.webAuthN?.verifiedAt,
    session.factors?.intent?.verifiedAt,
  ]
    .filter((value): value is Timestamp => Boolean(value))
    .sort((a, b) => timestampValue(b) - timestampValue(a))[0];
  const stillValid = session.expirationDate ? timestampDate(session.expirationDate).getTime() > now.getTime() : true;

  return { valid: Boolean(verifiedAt && stillValid), verifiedAt };
}

function sessionRecency(session: Session, now = new Date()): number {
  const presentation = getSessionPresentation(session, now);
  return Math.max(timestampValue(presentation.verifiedAt), timestampValue(session.changeDate));
}

export function groupAccountSessions(
  sessions: Session[],
  organizationNames: Record<string, string> = {},
  now = new Date(),
): AccountSessionGroup[] {
  const grouped = new Map<string, Session[]>();

  for (const session of sessions) {
    const user = session.factors?.user;
    if (!user?.loginName) continue;
    const userId = user.id || user.loginName;
    const key = `${userId}\u0000${user.organizationId}`;
    grouped.set(key, [...(grouped.get(key) ?? []), session]);
  }

  return [...grouped.entries()]
    .map(([key, groupedSessions]) => {
      const sorted = [...groupedSessions].sort((a, b) => {
        const aValid = getSessionPresentation(a, now).valid;
        const bValid = getSessionPresentation(b, now).valid;
        if (aValid !== bValid) return aValid ? -1 : 1;
        return sessionRecency(b, now) - sessionRecency(a, now);
      });
      const selectedSession = sorted[0];
      const user = selectedSession.factors!.user!;
      const presentation = getSessionPresentation(selectedSession, now);

      return {
        key,
        userId: user.id,
        organizationId: user.organizationId,
        organizationName: organizationNames[user.organizationId],
        displayName: user.displayName || user.loginName,
        loginName: user.loginName,
        selectedSession,
        sessionIds: groupedSessions.map(({ id }) => id),
        ...presentation,
      };
    })
    .sort(
      (a, b) =>
        Number(b.valid) - Number(a.valid) || sessionRecency(b.selectedSession, now) - sessionRecency(a.selectedSession, now),
    );
}

export function organizationIdsForDuplicateUsers(sessions: Session[]): string[] {
  const organizationsByUser = new Map<string, Set<string>>();

  for (const session of sessions) {
    const user = session.factors?.user;
    if (!user?.id || !user.organizationId) continue;
    const organizations = organizationsByUser.get(user.id) ?? new Set<string>();
    organizations.add(user.organizationId);
    organizationsByUser.set(user.id, organizations);
  }

  return [...new Set([...organizationsByUser.values()].filter((ids) => ids.size > 1).flatMap((ids) => [...ids]))];
}

export function isActiveNow(verifiedAt: Timestamp | undefined, now = new Date()): boolean {
  if (!verifiedAt) return false;
  const age = now.getTime() - timestampDate(verifiedAt).getTime();
  return age >= 0 && age <= ACTIVE_SESSION_WINDOW_MS;
}
