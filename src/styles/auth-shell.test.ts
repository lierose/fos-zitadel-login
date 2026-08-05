// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync(new URL("./globals.scss", import.meta.url), "utf8");

describe("IFA authentication shell styles", () => {
  it("defines light and dark network variables", () => {
    expect(styles).toContain("--auth-bg: #f2f6fa");
    expect(styles).toContain("--auth-bg: #050b14");
    expect(styles).toContain("--auth-node: rgba(239, 35, 48, 0.8)");
  });

  it("disables transitions and animations for reduced motion", () => {
    expect(styles).toContain("@media (prefers-reduced-motion: reduce)");
    expect(styles).toContain("transition-duration: 0.01ms !important");
    expect(styles).toContain("animation-duration: 0.01ms !important");
  });

  it("does not override the theme logo visibility utilities", () => {
    const logoRule = styles.match(/\.ifa-logo img\s*\{([^}]*)\}/)?.[1];

    expect(logoRule).toBeDefined();
    expect(logoRule).not.toContain("display:");
  });
});
