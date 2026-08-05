"use client";

import { useThemeConfig } from "@/lib/theme-hooks";
import { ReactNode } from "react";
import { NetworkBackground } from "./network-background";

/**
 * BackgroundWrapper component handles applying background images from theme configuration.
 * This needs to be a client component to access environment variables via the theme hook.
 */
export function BackgroundWrapper({ children, className = "" }: { children: ReactNode; className?: string }) {
  const themeConfig = useThemeConfig();

  const backgroundStyle = themeConfig.backgroundImage
    ? {
        backgroundImage: `url(${themeConfig.backgroundImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }
    : {};

  return (
    <div className={`auth-background ${className}`} style={backgroundStyle}>
      <NetworkBackground />
      <div className="auth-background-content">{children}</div>
    </div>
  );
}
