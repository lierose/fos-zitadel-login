// @vitest-environment node
import { Authorization, State } from "@zitadel/proto/zitadel/authorization/v2/authorization_pb";
import { describe, expect, it, vi } from "vitest";
import { AppCatalogEntry } from "../app-catalog";
import { listActiveUserAuthorizations, matchAppsToAuthorizations } from "./portal-authorizations";

const app = (overrides: Partial<AppCatalogEntry> = {}): AppCatalogEntry => ({
  id: "app",
  name: "App",
  url: "https://app.example.com",
  projectId: "project-1",
  ...overrides,
});

const authorization = ({
  projectId = "project-1",
  roles = ["operator"],
  state = State.ACTIVE,
}: {
  projectId?: string;
  roles?: string[];
  state?: State;
} = {}) =>
  ({
    state,
    project: { id: projectId },
    roles: roles.map((key) => ({ key })),
  }) as Authorization;

describe("matchAppsToAuthorizations", () => {
  it("matches an app by project when any active project role is enough", () => {
    expect(matchAppsToAuthorizations([app()], [authorization()])).toHaveLength(1);
  });

  it("does not match the wrong project or inactive assignments", () => {
    expect(matchAppsToAuthorizations([app()], [authorization({ projectId: "other" })])).toEqual([]);
    expect(matchAppsToAuthorizations([app()], [authorization({ state: State.INACTIVE })])).toEqual([]);
  });

  it("requires one allowed role when allowedRoles is configured", () => {
    expect(matchAppsToAuthorizations([app({ allowedRoles: ["developer", "operator"] })], [authorization()])).toHaveLength(1);
    expect(matchAppsToAuthorizations([app({ allowedRoles: ["admin"] })], [authorization()])).toEqual([]);
    expect(matchAppsToAuthorizations([app({ allowedRoles: [] })], [authorization()])).toEqual([]);
  });

  it("requires an active project authorization even when no role allowlist is configured", () => {
    const nomad = app({ id: "nomad", projectId: "project-nomad" });
    expect(matchAppsToAuthorizations([nomad], [])).toEqual([]);
    expect(matchAppsToAuthorizations([nomad], [authorization({ projectId: "project-nomad", roles: [] })])).toHaveLength(1);
  });

  it("can expose multiple apps through one project authorization", () => {
    const catalog = [
      app({ id: "fos", name: "FOS", projectId: "project-fos" }),
      app({ id: "security-console", name: "Security Console", projectId: "project-fos" }),
    ];

    expect(matchAppsToAuthorizations(catalog, [authorization({ projectId: "project-fos" })])).toHaveLength(2);
    expect(matchAppsToAuthorizations(catalog, [authorization({ projectId: "other" })])).toEqual([]);
  });

  it("combines multiple assignments in the same project and sorts by order then name", () => {
    const catalog = [
      app({ id: "b", name: "Beta", order: 2, allowedRoles: ["developer"] }),
      app({ id: "a", name: "Alpha", order: 1 }),
    ];
    const grants = [authorization({ roles: ["operator"] }), authorization({ roles: ["developer"] })];
    expect(matchAppsToAuthorizations(catalog, grants).map(({ id }) => id)).toEqual(["a", "b"]);
  });
});

describe("listActiveUserAuthorizations", () => {
  it("sends user and ACTIVE filters and follows pagination", async () => {
    const firstPage = Array.from({ length: 100 }, () => authorization());
    const listAuthorizations = vi
      .fn()
      .mockResolvedValueOnce({ authorizations: firstPage, pagination: { totalResult: 101n } })
      .mockResolvedValueOnce({ authorizations: [authorization()], pagination: { totalResult: 101n } });

    const result = await listActiveUserAuthorizations({
      serviceConfig: {} as never,
      userId: "user-123",
      client: { listAuthorizations } as never,
    });

    expect(result).toHaveLength(101);
    expect(listAuthorizations).toHaveBeenCalledTimes(2);
    expect(listAuthorizations.mock.calls[0][0]).toMatchObject({
      pagination: { offset: 0n, limit: 100 },
      filters: [
        { filter: { case: "inUserIds", value: { ids: ["user-123"] } } },
        { filter: { case: "state", value: { state: State.ACTIVE } } },
      ],
    });
    expect(listAuthorizations.mock.calls[1][0].pagination.offset).toBe(100n);
  });

  it("propagates API errors", async () => {
    const error = new Error("ZITADEL unavailable");
    await expect(
      listActiveUserAuthorizations({
        serviceConfig: {} as never,
        userId: "user-123",
        client: { listAuthorizations: vi.fn().mockRejectedValue(error) } as never,
      }),
    ).rejects.toBe(error);
  });
});
