// @vitest-environment jsdom
import { setLanguageCookie } from "@/lib/server/cookies";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useLocale } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "./language-switcher";

vi.mock("next-intl", () => ({
  useLocale: vi.fn(),
  useTranslations: () => (key: string) => (key === "language" ? "Language" : key),
}));
vi.mock("@/lib/server/cookies", () => ({ setLanguageCookie: vi.fn() }));

const languages = [
  { code: "en", name: "English" },
  { code: "ar", name: "العربية" },
];

describe("LanguageSwitcher", () => {
  afterEach(cleanup);
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(useLocale).mockReturnValue("en");
  });

  it("stays within the shared footer at narrow viewport widths and keeps the chevron", () => {
    render(<LanguageSwitcher languages={languages} />);
    const select = screen.getByRole("combobox", { name: "Language" });
    expect(select.parentElement).toHaveClass("min-w-0", "max-w-[calc(100vw-11.25rem)]");
    expect(select).toHaveClass("box-border", "max-w-full", "truncate", "rounded-full");
    expect(select.parentElement?.querySelector("svg")).toHaveClass("pointer-events-none", "end-2.5");
    expect(select).toHaveValue("en");
  });

  it("tracks the pending language until the cookie action returns the updated locale", async () => {
    const cookie = Promise.withResolvers<void>();
    vi.mocked(setLanguageCookie).mockReturnValueOnce(cookie.promise);
    render(<LanguageSwitcher languages={languages} />);
    const select = screen.getByRole("combobox");
    select.focus();
    fireEvent.change(select, { target: { value: "ar" } });
    expect(setLanguageCookie).toHaveBeenCalledWith("ar");
    expect(select).toHaveAttribute("aria-busy", "true");
    expect(select).toHaveFocus();
    expect(select.parentElement).toHaveAttribute("dir", "rtl");
    vi.mocked(useLocale).mockReturnValue("ar");
    cookie.resolve();
    await waitFor(() => expect(select).toHaveAttribute("aria-busy", "false"));
    expect(select).toHaveValue("ar");
    expect(select).toHaveFocus();
    expect(setLanguageCookie).toHaveBeenCalledOnce();
  });

  it("restores the server locale on failure and lets the user retry", async () => {
    vi.mocked(setLanguageCookie).mockRejectedValueOnce(new Error("network"));
    render(<LanguageSwitcher languages={languages} />);
    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "ar" } });
    expect(await screen.findByRole("alert")).toHaveTextContent("languageChangeFailed");
    expect(select).toHaveValue("en");
    expect(select.parentElement).toHaveAttribute("dir", "ltr");
    fireEvent.change(select, { target: { value: "ar" } });
    await waitFor(() => expect(select).toHaveAttribute("aria-busy", "false"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(setLanguageCookie).toHaveBeenCalledTimes(2);
  });

  it("keeps the most recent selection pending when an earlier change fails", async () => {
    const earlier = Promise.withResolvers<void>();
    const latest = Promise.withResolvers<void>();
    vi.mocked(setLanguageCookie).mockReturnValueOnce(earlier.promise).mockReturnValueOnce(latest.promise);
    render(<LanguageSwitcher languages={languages} />);
    const select = screen.getByRole("combobox");
    fireEvent.change(select, { target: { value: "ar" } });
    fireEvent.change(select, { target: { value: "en" } });
    earlier.reject(new Error("network"));
    await earlier.promise.catch(() => undefined);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(select).toHaveValue("en");
    expect(select).toHaveAttribute("aria-busy", "true");
    latest.resolve();
    await waitFor(() => expect(select).toHaveAttribute("aria-busy", "false"));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("tracks the server's locale and falls back to the first allowed language", () => {
    vi.mocked(useLocale).mockReturnValue("ar");
    const { rerender } = render(<LanguageSwitcher languages={languages} />);
    const select = screen.getByRole("combobox");
    expect(select).toHaveValue("ar");
    expect(select.parentElement).toHaveAttribute("dir", "rtl");
    rerender(<LanguageSwitcher languages={[languages[0]]} />);
    expect(select).toHaveValue("en");
    expect(select.parentElement).toHaveAttribute("dir", "ltr");
    expect(setLanguageCookie).not.toHaveBeenCalled();
  });

  it("renders no empty selector if the configured list contains no supported languages", () => {
    render(<LanguageSwitcher languages={[]} />);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });
});
