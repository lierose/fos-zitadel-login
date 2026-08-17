// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LanguageSwitcher } from "./language-switcher";

vi.mock("next-intl", () => ({ useLocale: () => "en" }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/cookies", () => ({ setLanguageCookie: vi.fn() }));

describe("LanguageSwitcher", () => {
  it("stays within the shared footer at narrow viewport widths", () => {
    const { getByRole } = render(
      <LanguageSwitcher
        languages={[
          { code: "en", name: "English" },
          { code: "de", name: "Deutsch" },
        ]}
      />,
    );
    const button = getByRole("button", { name: "English" });

    expect(button.parentElement).toHaveClass("min-w-0", "max-w-[calc(100vw-11.25rem)]");
    expect(button).toHaveClass("box-border", "max-w-full", "overflow-hidden", "rounded-full");
    expect(button.querySelector("span")).toHaveClass("truncate");
  });
});
