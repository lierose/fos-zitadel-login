// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { ThemeMode } from "@zitadel/proto/zitadel/settings/v2/branding_settings_pb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeWrapper } from "./theme-wrapper";

const { setNextTheme, applyBrandingTheme } = vi.hoisted(() => ({
  setNextTheme: vi.fn(),
  applyBrandingTheme: vi.fn(),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ setTheme: setNextTheme }),
}));

vi.mock("@/helpers/colors", () => ({
  setTheme: applyBrandingTheme,
}));

describe("ThemeWrapper", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  afterEach(cleanup);

  it.each([ThemeMode.UNSPECIFIED, ThemeMode.AUTO])(
    "preserves the persisted user selection for non-forced theme mode %s",
    (themeMode) => {
      localStorage.setItem("cp-theme", "dark");

      render(
        <ThemeWrapper branding={{ themeMode } as never}>
          <div>Content</div>
        </ThemeWrapper>,
      );

      expect(setNextTheme).not.toHaveBeenCalled();
      expect(localStorage.getItem("cp-theme")).toBe("dark");
    },
  );

  it("still applies an explicitly forced dark branding theme", () => {
    render(
      <ThemeWrapper branding={{ themeMode: ThemeMode.DARK } as never}>
        <div>Content</div>
      </ThemeWrapper>,
    );

    expect(setNextTheme).toHaveBeenCalledWith("dark");
    expect(document.documentElement).toHaveClass("dark");
  });
});
