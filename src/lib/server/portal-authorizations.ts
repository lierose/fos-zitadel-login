import "server-only";

import { AppCatalogEntry } from "@/lib/app-catalog";
import { createServiceForHost } from "@/lib/service";
import { ServiceConfig } from "@/lib/zitadel";
import { Authorization, AuthorizationFieldName, State } from "@zitadel/proto/zitadel/authorization/v2/authorization_pb";
import { AuthorizationService } from "@zitadel/proto/zitadel/authorization/v2/authorization_service_pb";

const pageSize = 100;

type AuthorizationClient = Awaited<ReturnType<typeof createServiceForHost<typeof AuthorizationService>>>;

export async function listActiveUserAuthorizations({
  serviceConfig,
  userId,
  client,
}: {
  serviceConfig: ServiceConfig;
  userId: string;
  client?: AuthorizationClient;
}): Promise<Authorization[]> {
  const authorizationClient = client ?? (await createServiceForHost(AuthorizationService, serviceConfig));
  const authorizations: Authorization[] = [];
  let offset = 0n;

  while (true) {
    const response = await authorizationClient.listAuthorizations({
      pagination: { offset, limit: pageSize, asc: true },
      sortingColumn: AuthorizationFieldName.ID,
      filters: [
        { filter: { case: "inUserIds", value: { ids: [userId] } } },
        { filter: { case: "state", value: { state: State.ACTIVE } } },
      ],
    });

    // Keep this defense even though ZITADEL is asked to filter by ACTIVE.
    authorizations.push(...response.authorizations.filter((authorization) => authorization.state === State.ACTIVE));
    offset += BigInt(response.authorizations.length);

    const total = response.pagination?.totalResult;
    if (
      response.authorizations.length === 0 ||
      (total !== undefined ? offset >= total : response.authorizations.length < pageSize)
    ) {
      return authorizations;
    }
  }
}

export function matchAppsToAuthorizations(catalog: AppCatalogEntry[], authorizations: Authorization[]): AppCatalogEntry[] {
  const rolesByProject = new Map<string, Set<string>>();

  for (const authorization of authorizations) {
    if (authorization.state !== State.ACTIVE || !authorization.project?.id) continue;
    const projectRoles = rolesByProject.get(authorization.project.id) ?? new Set<string>();
    authorization.roles.forEach((role) => projectRoles.add(role.key));
    rolesByProject.set(authorization.project.id, projectRoles);
  }

  return catalog
    .filter((app) => {
      if (app.visibility === "authenticated") return true;
      if (!app.projectId) return false;
      const roles = rolesByProject.get(app.projectId);
      if (!roles?.size) return false;
      return app.allowedRoles ? app.allowedRoles.some((role) => roles.has(role)) : true;
    })
    .sort(
      (left, right) =>
        (left.order ?? Number.POSITIVE_INFINITY) - (right.order ?? Number.POSITIVE_INFINITY) ||
        left.name.localeCompare(right.name),
    );
}
