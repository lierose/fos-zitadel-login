// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DefaultTags } from "./default-tags";

afterEach(() => {
  cleanup();
  delete process.env.NEXT_PUBLIC_BASE_PATH;
});

describe("DefaultTags", () => {
  it("publishes IFA SVG, PNG, ICO, manifest and Apple touch icons", () => {
    process.env.NEXT_PUBLIC_BASE_PATH = "/ui/v2/login";
    render(<DefaultTags />);

    expect(document.head.querySelector('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
      "href",
      "/ui/v2/login/favicon/favicon.svg",
    );
    expect(document.head.querySelector('link[rel="icon"][sizes="32x32"]')).toHaveAttribute(
      "href",
      "/ui/v2/login/favicon/favicon-32x32.png",
    );
    expect(document.head.querySelector('link[rel="apple-touch-icon"]')).toHaveAttribute(
      "href",
      "/ui/v2/login/favicon/apple-touch-icon.png",
    );
    expect(document.head.querySelector('link[rel="shortcut icon"]')).toHaveAttribute(
      "href",
      "/ui/v2/login/favicon/favicon.ico",
    );
    expect(document.head.querySelector('link[rel="manifest"]')).toHaveAttribute(
      "href",
      "/ui/v2/login/favicon/site.webmanifest",
    );
  });
});
