"use client";

import type { AppCatalogEntry } from "@/lib/app-catalog";
import { publicAssetPath } from "@/lib/public-asset-path";
import { ArrowUpRight, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";

export const APP_SEARCH_THRESHOLD = 2;

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toLocaleUpperCase();
}

export function AppTiles({ apps }: { apps: AppCatalogEntry[] }) {
  const t = useTranslations("signedin.portal");
  const [query, setQuery] = useState("");
  const filteredApps = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    if (!normalized) return apps;
    return apps.filter((app) => `${app.name} ${app.description ?? ""}`.toLocaleLowerCase().includes(normalized));
  }, [apps, query]);

  return (
    <section aria-labelledby="applications-heading">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="applications-heading" className="border-b-2 border-[var(--auth-panel-border)] pb-2 text-base font-medium">
          {t("applications")}
        </h2>
        {apps.length >= APP_SEARCH_THRESHOLD && (
          <label className="relative block w-full sm:max-w-[280px]">
            <span className="sr-only">{t("searchLabel")}</span>
            <Search
              aria-hidden="true"
              className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[var(--auth-muted)]"
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t("searchPlaceholder")}
              className="h-11 w-full rounded-full border border-[var(--auth-panel-border)] bg-transparent pr-4 pl-11 text-sm outline-none focus:border-[var(--auth-focus)] focus:ring-2 focus:ring-[var(--auth-focus)]"
            />
          </label>
        )}
      </div>

      {filteredApps.length ? (
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {filteredApps.map((app) => (
            <a
              key={app.id}
              href={app.url}
              className="group relative flex min-h-28 items-center gap-4 rounded-lg border border-[var(--auth-panel-border)] bg-white/30 p-4 text-left text-gray-900 transition hover:border-[var(--auth-focus)] hover:shadow-md focus-visible:border-[var(--auth-focus)] focus-visible:ring-2 focus-visible:ring-[var(--auth-focus)] focus-visible:outline-none dark:bg-black/10 dark:text-gray-100"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg text-lg font-bold text-gray-700 dark:text-gray-200">
                {app.icon ? (
                  <>
                    <img
                      src={app.icon.startsWith("/") ? publicAssetPath(app.icon) : app.icon}
                      alt=""
                      width={56}
                      height={56}
                      className={`h-full w-full object-contain ${app.iconDark ? "dark:hidden" : ""}`}
                    />
                    {app.iconDark && (
                      <img
                        src={app.iconDark.startsWith("/") ? publicAssetPath(app.iconDark) : app.iconDark}
                        alt=""
                        width={56}
                        height={56}
                        className="hidden h-full w-full object-contain dark:block"
                      />
                    )}
                  </>
                ) : (
                  initials(app.name)
                )}
              </span>
              <span className={`min-w-0 flex-1 ${app.env ? "pb-4" : ""}`}>
                <span className="flex items-start justify-between gap-2 font-semibold">
                  <span className="truncate">{app.name}</span>
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 opacity-70" />
                </span>
                {app.description && (
                  <span className="mt-1 block truncate text-sm text-[var(--auth-muted)]">{app.description}</span>
                )}
              </span>
              {app.env && (
                <span
                  className="absolute right-3 bottom-2.5 rounded-full border border-amber-300/80 bg-amber-100/90 px-2 py-0.5 text-[10px] font-bold tracking-wide text-amber-950 dark:border-amber-500/60 dark:bg-amber-950/85 dark:text-amber-100"
                  data-app-environment={app.env}
                >
                  {app.env}
                </span>
              )}
            </a>
          ))}
        </div>
      ) : (
        <p className="rounded-lg border border-[var(--auth-panel-border)] p-6 text-center text-sm text-[var(--auth-muted)]">
          {t("searchEmpty")}
        </p>
      )}
    </section>
  );
}
