import { cleanup, render, screen } from "@testing-library/react";
import { create, timestampFromDate } from "@zitadel/client";
import { SessionSchema } from "@zitadel/proto/zitadel/session/v2/session_pb";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it, vi } from "vitest";
import ar from "../../locales/ar.json";
import de from "../../locales/de.json";
import en from "../../locales/en.json";
import zh from "../../locales/zh.json";
import { SessionsList } from "./sessions-list";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("@/lib/server/session", () => ({ continueWithSession: vi.fn(), clearSession: vi.fn() }));
vi.mock("@/lib/server/loginname", () => ({ sendLoginname: vi.fn() }));

const now = new Date("2026-03-15T12:00:00Z");
const languages = { en, de, ar, zh };
function renderList(locale: keyof typeof languages, verifiedMinutesAgo: number, expiredMinutesAgo?: number) {
  const minutesAgo = (minutes: number) => timestampFromDate(new Date(now.getTime() - minutes * 60_000));
  const session = create(SessionSchema, {
    id: "session",
    expirationDate: expiredMinutesAgo === undefined ? undefined : minutesAgo(expiredMinutesAgo),
    factors: {
      user: { id: "user", loginName: "local", organizationId: "org" },
      password: { verifiedAt: minutesAgo(verifiedMinutesAgo) },
    },
  });
  return render(
    <NextIntlClientProvider locale={locale} messages={languages[locale]} timeZone="UTC">
      <SessionsList now={now} sessions={[session]} />
    </NextIntlClientProvider>,
  );
}

describe("remembered account timestamps", () => {
  afterEach(cleanup);

  it.each(["en", "ar", "de", "zh"] as const)("formats relative time in %s from the shared server timestamp", (locale) => {
    renderList(locale, 20);
    const time = new Intl.RelativeTimeFormat(locale).format(-20, "minute");
    expect(screen.getAllByText(languages[locale].accounts.verifiedStatus.replace("{time}", time))).toHaveLength(2);
  });

  it("uses the inclusive five-minute active window", () => {
    renderList("en", 5);
    expect(screen.getAllByText("Active now")).toHaveLength(2);
  });

  it("uses the expiration time for expired accounts and keeps the retry and action icons", () => {
    renderList("en", 45, 10);
    expect(screen.getAllByText("Expired 10 minutes ago")).toHaveLength(2);
    expect(screen.getByRole("button", { name: /local.*Expired/ }).querySelector("svg")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Account options for local" }).querySelector("svg")).toBeTruthy();
  });
});
