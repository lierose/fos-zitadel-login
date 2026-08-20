import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test } from "vitest";
import { proxy } from "./proxy";

describe("proxy", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      CSP_FETCH_ENABLED: "false",
      ZITADEL_API_URL: "http://localhost:8082",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  test("proxies the exact IdP callback path and query to ZITADEL", async () => {
    const request = new NextRequest("https://login.example.com/idps/callback?code=authorization-code&state=callback-state", {
      headers: { host: "login.example.com" },
    });

    const response = await proxy(request);

    expect(response.headers.get("x-middleware-rewrite")).toBe(
      "http://localhost:8082/idps/callback?code=authorization-code&state=callback-state",
    );
  });
});
