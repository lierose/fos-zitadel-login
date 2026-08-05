import type { AppCatalogEntry } from "@/lib/app-catalog";
import { publicAssetPath } from "@/lib/public-asset-path";
import { ArrowUpRight } from "lucide-react";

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
  return (
    <div className="mt-3 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
      {apps.map((app) => (
        <a
          key={app.id}
          href={app.url}
          className="group flex min-h-32 items-center gap-4 rounded-lg border border-gray-300 bg-white p-4 text-left text-gray-800 transition hover:border-red-400 hover:shadow-md focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:outline-none dark:border-white/20 dark:bg-neutral-900 dark:text-gray-100 dark:hover:border-red-500"
        >
          <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 text-lg font-bold text-gray-700 dark:bg-white/10 dark:text-gray-200">
            {app.icon ? (
              <>
                <img
                  src={app.icon.startsWith("/") ? publicAssetPath(app.icon) : app.icon}
                  alt=""
                  width={56}
                  height={56}
                  className={`h-full w-full object-contain p-1 ${app.iconDark ? "dark:hidden" : ""}`}
                />
                {app.iconDark && (
                  <img
                    src={app.iconDark.startsWith("/") ? publicAssetPath(app.iconDark) : app.iconDark}
                    alt=""
                    width={56}
                    height={56}
                    className="hidden h-full w-full object-contain p-1 dark:block"
                  />
                )}
              </>
            ) : (
              initials(app.name)
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2 font-semibold">
              <span className="truncate">{app.name}</span>
              <ArrowUpRight aria-hidden="true" className="h-4 w-4 shrink-0 opacity-50 transition group-hover:opacity-100" />
            </span>
            {app.description && (
              <span className="mt-1 block text-sm text-gray-500 dark:text-gray-400">{app.description}</span>
            )}
          </span>
        </a>
      ))}
    </div>
  );
}
