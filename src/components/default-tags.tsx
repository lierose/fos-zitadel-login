import { publicAssetPath } from "@/lib/public-asset-path";

// Default <head> tags we want shared across the app
export function DefaultTags() {
  return (
    <>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <link href={publicAssetPath("/favicon/apple-touch-icon.png")} rel="apple-touch-icon" sizes="180x180" />
      <link href={publicAssetPath("/favicon/favicon.svg")} rel="icon" type="image/svg+xml" />
      <link href={publicAssetPath("/favicon/favicon-32x32.png")} rel="icon" sizes="32x32" type="image/png" />
      <link href={publicAssetPath("/favicon/favicon-16x16.png")} rel="icon" sizes="16x16" type="image/png" />
      <link href={publicAssetPath("/favicon/site.webmanifest")} rel="manifest" />
      <link href={publicAssetPath("/favicon/favicon.ico")} rel="shortcut icon" />
    </>
  );
}
