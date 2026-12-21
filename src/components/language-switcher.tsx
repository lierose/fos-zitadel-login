"use client";

import { setLanguageCookie } from "@/lib/actions/language";
import { Lang } from "@/lib/i18n";
import { APPEARANCE_STYLES, getComponentRoundness, getThemeConfig } from "@/lib/theme";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import clsx from "clsx";
import { useLocale, useTranslations } from "next-intl";
import { useRef, useState } from "react";

// Match the pill-shaped theme controls beside the language selector.
function getLanguageSwitcherRoundness(): string {
  return getComponentRoundness("themeSwitch");
}

// Helper function to get card appearance styles for the language switcher
function getLanguageSwitcherCardAppearance(): string {
  const themeConfig = getThemeConfig();
  const appearance = APPEARANCE_STYLES[themeConfig.appearance];
  return appearance?.card || "bg-black/5 dark:bg-white/5"; // Fallback to current styling
}

export function LanguageSwitcher({ languages }: { languages: Lang[] }) {
  const currentLocale = useLocale();
  const switcherRoundness = getLanguageSwitcherRoundness();
  const cardAppearance = getLanguageSwitcherCardAppearance();

  const t = useTranslations("common");
  const latestChange = useRef(0);
  const [failed, setFailed] = useState(false);
  const [pendingCode, setPendingCode] = useState<string>();
  const selected = languages.find((language) => language.code === (pendingCode ?? currentLocale)) ?? languages[0];
  if (!selected) return null;

  async function changeLanguage(code: string) {
    if (!languages.some((language) => language.code === code)) return;
    // A native select can emit multiple changes as the user navigates with arrow keys.
    const change = ++latestChange.current;
    setFailed(false);
    setPendingCode(code);
    try {
      await setLanguageCookie(code);
    } catch {
      if (change === latestChange.current) setFailed(true);
    } finally {
      if (change === latestChange.current) setPendingCode(undefined);
    }
  }

  return (
    <div
      className="relative w-32 max-w-[calc(100vw-11.25rem)] min-w-0 sm:max-w-none"
      dir={selected.code === "ar" ? "rtl" : "ltr"}
    >
      <select
        aria-label={t("language")}
        value={selected.code}
        aria-busy={!!pendingCode}
        onChange={(event) => changeLanguage(event.currentTarget.value)}
        className={clsx(
          "language-select box-border block min-h-11 w-full max-w-full appearance-none truncate bg-none py-2.5 ps-3 pe-8 text-start text-sm/6 text-black dark:text-white",
          switcherRoundness,
          cardAppearance,
        )}
      >
        {languages.map((language) => (
          <option key={language.code} value={language.code} lang={language.code} dir="auto" className={switcherRoundness}>
            {language.name}
          </option>
        ))}
      </select>
      <ChevronDownIcon className="pointer-events-none absolute end-2.5 top-3.5 size-4" aria-hidden="true" />
      {failed && (
        <p role="alert" className="mt-1 text-xs text-red-700 dark:text-red-300">
          {t("languageChangeFailed")}
        </p>
      )}
    </div>
  );
}
