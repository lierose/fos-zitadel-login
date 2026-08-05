// @vitest-environment node
import { describe, expect, it } from "vitest";
import { parseAppCatalog } from "./app-catalog";

const validEntry = {
  id: "fos",
  name: "FOS",
  description: "Fiber Operations System",
  url: "https://fos.example.se",
  projectId: "223281986649719041",
  allowedRoles: ["operator", "developer"],
  icon: "/app-icons/fos.svg",
  iconDark: "/app-icons/fos-dark.svg",
  order: 10,
};

describe("parseAppCatalog", () => {
  it("parses a valid catalog", () => {
    expect(parseAppCatalog(JSON.stringify([validEntry]), { production: true })).toEqual([
      { ...validEntry, url: "https://fos.example.se/" },
    ]);
  });

  it.each(["id", "name", "url", "projectId"])("rejects a missing required %s", (field) => {
    const entry = { ...validEntry, [field]: undefined };
    expect(() => parseAppCatalog(JSON.stringify([entry]))).toThrow(field);
  });

  it("accepts an explicitly authenticated app without a ZITADEL project", () => {
    const entry = {
      id: "nomad",
      name: "Nomad",
      url: "https://nomad.example.se",
      visibility: "authenticated",
      icon: "/brands/nomad_onLight.svg",
      iconDark: "/brands/nomad_onDark.svg",
    };
    expect(parseAppCatalog(JSON.stringify([entry]), { production: true })).toEqual([
      { ...entry, url: "https://nomad.example.se/" },
    ]);
  });

  it("rejects implicit public visibility and ambiguous authenticated entries", () => {
    expect(() => parseAppCatalog(JSON.stringify([{ ...validEntry, projectId: undefined }]))).toThrow("projectId");
    expect(() => parseAppCatalog(JSON.stringify([{ ...validEntry, visibility: "authenticated" }]))).toThrow(
      "must not set projectId or allowedRoles",
    );
    expect(() => parseAppCatalog(JSON.stringify([{ ...validEntry, visibility: "public" }]))).toThrow("visibility");
  });

  it("rejects duplicate ids", () => {
    expect(() => parseAppCatalog(JSON.stringify([validEntry, validEntry]))).toThrow('id "fos" is duplicated');
  });

  it("rejects insecure application URLs in production", () => {
    expect(() =>
      parseAppCatalog(JSON.stringify([{ ...validEntry, url: "http://fos.example.se" }]), { production: true }),
    ).toThrow("must use HTTPS");
  });

  it("allows HTTP application URLs outside production", () => {
    expect(
      parseAppCatalog(JSON.stringify([{ ...validEntry, url: "http://localhost:4000" }]), { production: false })[0].url,
    ).toBe("http://localhost:4000/");
  });

  it("accepts an empty allowedRoles list as matching no roles", () => {
    expect(parseAppCatalog(JSON.stringify([{ ...validEntry, allowedRoles: [] }]))[0].allowedRoles).toEqual([]);
  });

  it("rejects invalid JSON", () => {
    expect(() => parseAppCatalog("not-json")).toThrow("not valid JSON");
  });

  it("rejects malformed project ids", () => {
    expect(() => parseAppCatalog(JSON.stringify([{ ...validEntry, projectId: "not valid/id" }]))).toThrow(
      "invalid projectId",
    );
  });

  it("allows same-origin icons and rejects remote icons", () => {
    const origin = "https://login.example.se";
    expect(parseAppCatalog(JSON.stringify([{ ...validEntry, icon: `${origin}/icons/fos.svg` }]), { origin })[0].icon).toBe(
      `${origin}/icons/fos.svg`,
    );
    expect(() =>
      parseAppCatalog(JSON.stringify([{ ...validEntry, icon: "https://images.example.se/fos.svg" }]), { origin }),
    ).toThrow("same-origin");
    expect(() =>
      parseAppCatalog(JSON.stringify([{ ...validEntry, iconDark: "https://images.example.se/fos-dark.svg" }]), {
        origin,
      }),
    ).toThrow("same-origin");
  });
});
