// @vitest-environment jsdom
import { cleanup, fireEvent, render } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, describe, expect, it } from "vitest";
import { AppTiles } from "./app-tiles";

afterEach(cleanup);

const messages = {
  signedin: {
    portal: {
      applications: "Your applications",
      searchLabel: "Search applications",
      searchPlaceholder: "Search applications",
      searchEmpty: "No applications match your search",
    },
  },
};

function renderTiles(apps: React.ComponentProps<typeof AppTiles>["apps"]) {
  return render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <AppTiles apps={apps} />
    </NextIntlClientProvider>,
  );
}

describe("AppTiles", () => {
  it("renders theme-specific local brand assets", () => {
    const { container } = renderTiles([
      {
        id: "nomad",
        name: "Nomad",
        url: "https://nomad.example.se",
        projectId: "project-nomad",
        icon: "/brands/nomad_onLight.svg",
        iconDark: "/brands/nomad_onDark.svg",
      },
    ]);

    const images = container.querySelectorAll("img");
    expect(images).toHaveLength(2);
    expect(images[0]).toHaveAttribute("src", "/brands/nomad_onLight.svg");
    expect(images[0]).toHaveClass("dark:hidden");
    expect(images[1]).toHaveAttribute("src", "/brands/nomad_onDark.svg");
    expect(images[1]).toHaveClass("dark:block");
  });

  it("falls back to initials when no logo is configured", () => {
    const { getByText } = renderTiles([
      {
        id: "deployment-buddy",
        name: "Deployment Buddy",
        url: "https://deploy.example.se",
        projectId: "project-deployment-buddy",
      },
    ]);

    expect(getByText("DB")).toBeInTheDocument();
  });

  it("shows the configured environment on the app tile", () => {
    const { getByText } = renderTiles([
      {
        id: "fos-stage",
        name: "FOS",
        url: "https://fos.stage.example.se",
        projectId: "project-fos",
        env: "STAGE",
      },
    ]);

    expect(getByText("STAGE")).toHaveAttribute("data-app-environment", "STAGE");
  });

  it("does not show an environment chip when env is omitted", () => {
    const { container } = renderTiles([
      {
        id: "fos",
        name: "FOS",
        url: "https://fos.example.se",
        projectId: "project-fos",
      },
    ]);

    expect(container.querySelector("[data-app-environment]")).not.toBeInTheDocument();
  });

  it("shows search for multiple apps and filters names and descriptions case-insensitively", () => {
    const apps = Array.from({ length: 4 }, (_, index) => ({
      id: `app-${index}`,
      name: index === 2 ? "Grafana" : `Application ${index}`,
      description: index === 3 ? "Workflow Administration" : "Standard tool",
      url: `https://app-${index}.example.se`,
      projectId: `project-${index}`,
    }));
    const { getByRole, queryByText, getByText } = renderTiles(apps);
    const search = getByRole("searchbox", { name: "Search applications" });

    fireEvent.change(search, { target: { value: "GRAFANA" } });
    expect(getByText("Grafana")).toBeInTheDocument();
    expect(queryByText("Application 1")).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "workflow" } });
    expect(getByText("Application 3")).toBeInTheDocument();
  });

  it("does not show search for a single app", () => {
    const apps = Array.from({ length: 1 }, (_, index) => ({
      id: `app-${index}`,
      name: `Application ${index}`,
      url: `https://app-${index}.example.se`,
      projectId: `project-${index}`,
    }));
    const { queryByRole } = renderTiles(apps);

    expect(queryByRole("searchbox")).not.toBeInTheDocument();
  });
});
