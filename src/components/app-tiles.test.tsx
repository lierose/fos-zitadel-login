// @vitest-environment jsdom
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AppTiles } from "./app-tiles";

describe("AppTiles", () => {
  it("renders theme-specific local brand assets", () => {
    const { container } = render(
      <AppTiles
        apps={[
          {
            id: "nomad",
            name: "Nomad",
            url: "https://nomad.example.se",
            visibility: "authenticated",
            icon: "/brands/nomad_onLight.svg",
            iconDark: "/brands/nomad_onDark.svg",
          },
        ]}
      />,
    );

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute("src", "/brands/nomad_onLight.svg");
    expect(images[0]).toHaveClass("dark:hidden");
    expect(images[1]).toHaveAttribute("src", "/brands/nomad_onDark.svg");
    expect(images[1]).toHaveClass("dark:block");
  });

  it("falls back to initials when no logo is configured", () => {
    const { getByText } = render(
      <AppTiles apps={[{ id: "deployment-buddy", name: "Deployment Buddy", url: "https://deploy.example.se" }]} />,
    );

    expect(getByText("DB")).toBeInTheDocument();
  });
});
