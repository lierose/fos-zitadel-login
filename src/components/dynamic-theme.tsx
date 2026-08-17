"use client";

import { BrandingSettings } from "@zitadel/proto/zitadel/settings/v2/branding_settings_pb";
import { Children, ReactNode } from "react";
import { Card } from "./card";
import { IFALogo } from "./ifa-logo";
import { ThemeWrapper } from "./theme-wrapper";

export type DynamicThemeVariant = "compact" | "accounts" | "portal";

export function DynamicTheme({
  branding,
  children,
  variant = "compact",
  headerAction,
}: {
  children: ReactNode;
  branding?: BrandingSettings;
  variant?: DynamicThemeVariant;
  headerAction?: ReactNode;
}) {
  const childArray = Children.toArray(children);
  const titleContent = childArray[0] || null;
  const formContent = childArray[1] || null;
  const hasMultipleChildren = childArray.length > 1;
  const width = variant === "portal" ? "max-w-[1220px]" : variant === "accounts" ? "max-w-[600px]" : "max-w-[520px]";

  return (
    <ThemeWrapper branding={branding}>
      <div className={`relative mx-auto w-full ${width} px-4 py-4 sm:py-8`} data-layout-variant={variant}>
        <Card padding="" className={`auth-panel w-full border p-6 sm:p-10 ${variant === "portal" ? "lg:p-12" : ""}`}>
          <div
            className={`mb-8 flex items-start ${
              variant === "portal" ? "flex-col justify-between gap-4 sm:flex-row sm:gap-6" : "justify-center"
            }`}
          >
            <IFALogo className={variant === "portal" ? "h-[3.3rem]" : "h-[3.85rem]"} />
            {variant === "portal" && headerAction && <div className="w-full sm:w-auto">{headerAction}</div>}
          </div>
          <div className={variant === "portal" ? "space-y-8" : "space-y-7"}>
            {hasMultipleChildren && (
              <div
                className={`flex flex-col space-y-2 ${variant === "portal" ? "items-start text-left" : "items-center text-center"}`}
              >
                {titleContent}
              </div>
            )}
            <div className="w-full">{hasMultipleChildren ? formContent : titleContent}</div>
          </div>
        </Card>
      </div>
    </ThemeWrapper>
  );
}
