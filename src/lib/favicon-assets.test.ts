// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const faviconDirectory = new URL("../../public/favicon/", import.meta.url);

function pngDimensions(name: string): [number, number] {
  const image = readFileSync(new URL(name, faviconDirectory));
  expect(image.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
  return [image.readUInt32BE(16), image.readUInt32BE(20)];
}

describe("IFA favicon assets", () => {
  it.each([
    ["favicon-16x16.png", 16],
    ["favicon-32x32.png", 32],
    ["mstile-150x150.png", 150],
    ["apple-touch-icon.png", 180],
    ["android-chrome-192x192.png", 192],
    ["android-chrome-512x512.png", 512],
  ] as const)("provides %s at the declared dimensions", (name, size) => {
    expect(pngDimensions(name)).toEqual([size, size]);
  });

  it("provides a multi-resolution Windows icon", () => {
    const icon = readFileSync(new URL("favicon.ico", faviconDirectory));

    expect(icon.readUInt16LE(0)).toBe(0);
    expect(icon.readUInt16LE(2)).toBe(1);
    expect(icon.readUInt16LE(4)).toBe(3);
  });

  it("provides a self-contained vector favicon", () => {
    const icon = readFileSync(new URL("favicon.svg", faviconDirectory), "utf8");

    expect(icon.match(/<path/g)).toHaveLength(3);
    expect(icon).not.toContain("ifa-logo-onLight.svg");
  });
});
