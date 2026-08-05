// @vitest-environment node
import { create, timestampFromDate } from "@zitadel/client";
import { SessionSchema } from "@zitadel/proto/zitadel/session/v2/session_pb";
import { describe, expect, it } from "vitest";
import {
  ACTIVE_SESSION_WINDOW_MS,
  groupAccountSessions,
  isActiveNow,
  organizationIdsForDuplicateUsers,
} from "./account-sessions";

const now = new Date("2026-08-05T12:00:00.000Z");

function session({
  id,
  userId = "user-1",
  organizationId = "org-1",
  verifiedAt = new Date(now.getTime() - 60_000),
  expiresAt = new Date(now.getTime() + 60_000),
}: {
  id: string;
  userId?: string;
  organizationId?: string;
  verifiedAt?: Date;
  expiresAt?: Date;
}) {
  return create(SessionSchema, {
    id,
    changeDate: timestampFromDate(verifiedAt),
    expirationDate: timestampFromDate(expiresAt),
    factors: {
      user: {
        id: userId,
        organizationId,
        loginName: `${userId}@example.test`,
        displayName: "Test User",
      },
      password: { verifiedAt: timestampFromDate(verifiedAt) },
    },
  });
}

describe("groupAccountSessions", () => {
  it("groups duplicate sessions by user and organization and retains all ids", () => {
    const groups = groupAccountSessions([session({ id: "old" }), session({ id: "new" })], {}, now);

    expect(groups).toHaveLength(1);
    expect(groups[0].sessionIds).toEqual(["old", "new"]);
  });

  it("selects the newest valid session before a newer expired session", () => {
    const valid = session({ id: "valid", verifiedAt: new Date(now.getTime() - 120_000) });
    const expired = session({
      id: "expired",
      verifiedAt: new Date(now.getTime() - 30_000),
      expiresAt: new Date(now.getTime() - 1),
    });

    expect(groupAccountSessions([expired, valid], {}, now)[0].selectedSession.id).toBe("valid");
  });

  it("keeps the same user in different organizations as separate accounts", () => {
    const sessions = [session({ id: "one", organizationId: "org-1" }), session({ id: "two", organizationId: "org-2" })];
    const groups = groupAccountSessions(sessions, { "org-1": "One", "org-2": "Two" }, now);

    expect(groups).toHaveLength(2);
    expect(groups.map(({ organizationName }) => organizationName)).toEqual(expect.arrayContaining(["One", "Two"]));
    expect(organizationIdsForDuplicateUsers(sessions)).toEqual(expect.arrayContaining(["org-1", "org-2"]));
  });

  it("sorts valid accounts before expired accounts", () => {
    const groups = groupAccountSessions(
      [
        session({ id: "expired", userId: "expired-user", expiresAt: new Date(now.getTime() - 1) }),
        session({ id: "valid", userId: "valid-user" }),
      ],
      {},
      now,
    );

    expect(groups.map(({ valid }) => valid)).toEqual([true, false]);
  });
});

describe("isActiveNow", () => {
  it("uses a five minute inclusive window", () => {
    expect(isActiveNow(timestampFromDate(new Date(now.getTime() - ACTIVE_SESSION_WINDOW_MS)), now)).toBe(true);
    expect(isActiveNow(timestampFromDate(new Date(now.getTime() - ACTIVE_SESSION_WINDOW_MS - 1)), now)).toBe(false);
  });
});
