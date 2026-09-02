import "server-only";

export type AppCatalogEntry = {
  id: string;
  name: string;
  description?: string;
  url: string;
  projectId: string;
  allowedRoles?: string[];
  icon?: string;
  iconDark?: string;
  profilePath?: string;
  env?: "STAGE" | "DEMO" | "TEST";
  order?: number;
};

export class AppCatalogConfigError extends Error {
  constructor(message: string) {
    super(`Invalid APP_CATALOG_JSON: ${message}`);
    this.name = "AppCatalogConfigError";
  }
}

const identifierPattern = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/;

function requiredString(entry: Record<string, unknown>, field: string, index: number): string {
  const value = entry[field];
  if (typeof value !== "string" || !value.trim()) {
    throw new AppCatalogConfigError(`entry ${index + 1} must have a non-empty ${field}`);
  }
  return value.trim();
}

function optionalString(entry: Record<string, unknown>, field: string, index: number): string | undefined {
  const value = entry[field];
  if (value === undefined) return undefined;
  if (typeof value !== "string" || !value.trim()) {
    throw new AppCatalogConfigError(`entry ${index + 1} has an invalid ${field}`);
  }
  return value.trim();
}

function validateAppUrl(value: string, index: number, production: boolean): string {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new AppCatalogConfigError(`entry ${index + 1} url must be absolute`);
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
    throw new AppCatalogConfigError(`entry ${index + 1} url must be an HTTP(S) address without credentials`);
  }
  if (production && url.protocol !== "https:") {
    throw new AppCatalogConfigError(`entry ${index + 1} url must use HTTPS in production`);
  }
  return url.toString();
}

function validateIcon(value: string | undefined, index: number, origin?: string): string | undefined {
  if (!value) return undefined;
  if (value.startsWith("/") && !value.startsWith("//")) return value;

  if (origin) {
    try {
      const iconUrl = new URL(value);
      if (iconUrl.origin === new URL(origin).origin && ["http:", "https:"].includes(iconUrl.protocol)) return value;
    } catch {
      // The clear configuration error below covers malformed URLs and origins.
    }
  }

  throw new AppCatalogConfigError(`entry ${index + 1} icon must be a local path or same-origin URL`);
}

function validateAppPath(value: string | undefined, index: number): string | undefined {
  if (!value) return undefined;

  const base = new URL("https://app.invalid");
  let url: URL;
  try {
    url = new URL(value, base);
  } catch {
    throw new AppCatalogConfigError(`entry ${index + 1} has an invalid profilePath`);
  }

  if (!value.startsWith("/") || value.startsWith("//") || url.origin !== base.origin) {
    throw new AppCatalogConfigError(`entry ${index + 1} profilePath must be a local absolute path`);
  }

  return `${url.pathname}${url.search}${url.hash}`;
}

function validateEnvironment(value: string | undefined, index: number): AppCatalogEntry["env"] {
  if (!value) return undefined;

  const environment = value.toUpperCase();
  if (environment !== "STAGE" && environment !== "DEMO" && environment !== "TEST") {
    throw new AppCatalogConfigError(`entry ${index + 1} env must be STAGE, DEMO, or TEST`);
  }

  return environment;
}

export function parseAppCatalog(
  raw: string | undefined,
  options: { production?: boolean; origin?: string } = {},
): AppCatalogEntry[] {
  if (!raw?.trim()) throw new AppCatalogConfigError("environment variable is missing or empty");

  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    throw new AppCatalogConfigError("value is not valid JSON");
  }
  if (!Array.isArray(value)) throw new AppCatalogConfigError("top-level value must be an array");

  const ids = new Set<string>();
  return value.map((candidate, index) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
      throw new AppCatalogConfigError(`entry ${index + 1} must be an object`);
    }
    const entry = candidate as Record<string, unknown>;
    const id = requiredString(entry, "id", index);
    if (!identifierPattern.test(id)) throw new AppCatalogConfigError(`entry ${index + 1} has an invalid id`);
    if (ids.has(id)) throw new AppCatalogConfigError(`id "${id}" is duplicated`);
    ids.add(id);

    if (entry.visibility !== undefined) {
      throw new AppCatalogConfigError(`entry ${index + 1} visibility is not supported; configure a projectId`);
    }

    let allowedRoles: string[] | undefined;
    if (entry.allowedRoles !== undefined) {
      if (!Array.isArray(entry.allowedRoles)) {
        throw new AppCatalogConfigError(`entry ${index + 1} allowedRoles must be an array`);
      }
      allowedRoles = entry.allowedRoles.map((role) => {
        if (typeof role !== "string" || !role.trim()) {
          throw new AppCatalogConfigError(`entry ${index + 1} allowedRoles must contain non-empty strings`);
        }
        return role.trim();
      });
    }

    const projectId = requiredString(entry, "projectId", index);
    if (!identifierPattern.test(projectId)) {
      throw new AppCatalogConfigError(`entry ${index + 1} has an invalid projectId`);
    }

    let order: number | undefined;
    if (entry.order !== undefined) {
      if (typeof entry.order !== "number" || !Number.isFinite(entry.order)) {
        throw new AppCatalogConfigError(`entry ${index + 1} order must be a finite number`);
      }
      order = entry.order;
    }

    const profilePath = validateAppPath(optionalString(entry, "profilePath", index), index);

    return {
      id,
      name: requiredString(entry, "name", index),
      description: optionalString(entry, "description", index),
      url: validateAppUrl(
        requiredString(entry, "url", index),
        index,
        options.production ?? process.env.NODE_ENV === "production",
      ),
      projectId,
      allowedRoles,
      icon: validateIcon(optionalString(entry, "icon", index), index, options.origin),
      iconDark: validateIcon(optionalString(entry, "iconDark", index), index, options.origin),
      profilePath,
      env: validateEnvironment(optionalString(entry, "env", index), index),
      order,
    };
  });
}

export function profileUrlForApps(apps: AppCatalogEntry[]): string | undefined {
  const profileApp = apps.find((app) => app.profilePath);
  return profileApp?.profilePath ? new URL(profileApp.profilePath, profileApp.url).toString() : undefined;
}

export function getAppCatalog(origin?: string): AppCatalogEntry[] {
  return parseAppCatalog(process.env.APP_CATALOG_JSON, { origin });
}
