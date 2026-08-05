// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DynamicTheme } from "./dynamic-theme";

vi.mock("./theme-wrapper", () => ({
  ThemeWrapper: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));
vi.mock("./card", () => ({
  Card: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
}));
vi.mock("./ifa-logo", () => ({ IFALogo: () => <div data-testid="ifa-logo" /> }));

afterEach(cleanup);

describe("DynamicTheme", () => {
  it.each([
    ["compact", "max-w-[520px]"],
    ["accounts", "max-w-[600px]"],
    ["portal", "max-w-[1220px]"],
  ] as const)("uses the %s layout width", (variant, width) => {
    const { container, getByTestId } = render(
      <DynamicTheme variant={variant}>
        <h1>Title</h1>
        <div>Content</div>
      </DynamicTheme>,
    );

    expect(container.querySelector(`[data-layout-variant="${variant}"]`)).toHaveClass(width);
    expect(getByTestId("ifa-logo")).toBeInTheDocument();
  });

  it("renders a portal header action", () => {
    const { getByText } = render(
      <DynamicTheme variant="portal" headerAction={<a href="/accounts">Account</a>}>
        <h1>Title</h1>
        <div>Content</div>
      </DynamicTheme>,
    );

    expect(getByText("Account")).toHaveAttribute("href", "/accounts");
  });
});
