// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const { listOrganizations } = vi.hoisted(() => ({ listOrganizations: vi.fn() }));

vi.mock("./server/service", () => ({
  createServiceForHost: vi.fn(async () => ({ listOrganizations })),
}));

import { getOrganizationByID } from "./server/zitadel";

describe("getOrganizationByID", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses an exact organization ID filter", async () => {
    listOrganizations.mockResolvedValue({ result: [{ id: "org-exact", name: "IFA Systems" }] });

    await expect(
      getOrganizationByID({ serviceConfig: { baseUrl: "https://zitadel.example.test" }, organizationId: "org-exact" }),
    ).resolves.toMatchObject({ id: "org-exact", name: "IFA Systems" });
    expect(listOrganizations).toHaveBeenCalledWith(
      { queries: [{ query: { case: "idQuery", value: { id: "org-exact" } } }] },
      {},
    );
  });
});
