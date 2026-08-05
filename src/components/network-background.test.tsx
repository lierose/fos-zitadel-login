// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { NetworkBackground } from "./network-background";

describe("NetworkBackground", () => {
  it("renders decorative shared SVG geometry", () => {
    const { container } = render(<NetworkBackground />);
    const svg = container.querySelector("svg");

    expect(svg).toHaveAttribute("aria-hidden", "true");
    expect(svg).toHaveAttribute("focusable", "false");
    expect(container.querySelectorAll("path").length).toBeGreaterThan(10);
    expect(container.querySelectorAll('g[fill="var(--auth-node)"] circle').length).toBeGreaterThan(0);
  });
});
