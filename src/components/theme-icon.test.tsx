// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeIcon } from "./theme-icon";

afterEach(cleanup);

describe("ThemeIcon", () => {
  it("renders one decorative asset for each theme", () => {
    const { container } = render(
      <ThemeIcon lightSrc="/brands/security_onLight.svg" darkSrc="/brands/security_onDark.svg" />,
    );

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute("src", "/brands/security_onLight.svg");
    expect(images[0]).toHaveClass("dark:hidden");
    expect(images[1]).toHaveAttribute("src", "/brands/security_onDark.svg");
    expect(images[1]).toHaveClass("dark:block");
    expect(images[0]).toHaveAttribute("alt", "");
    expect(images[1]).toHaveAttribute("alt", "");
  });
});
