import { Avatar } from "@/components/avatar";
import { getComponentRoundness } from "@/lib/theme";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import Link from "next/link";

// Helper function to get user avatar container roundness from theme
function getUserAvatarRoundness(): string {
  return getComponentRoundness("avatarContainer");
}

type Props = {
  loginName?: string;
  displayName?: string;
  showDropdown: boolean;
  searchParams?: Record<string | number | symbol, string | undefined>;
  compact?: boolean;
};

export function UserAvatar({ loginName, displayName, showDropdown, searchParams, compact = false }: Props) {
  const params = new URLSearchParams({});
  const userAvatarRoundness = getUserAvatarRoundness();

  if (searchParams?.sessionId) {
    params.set("sessionId", searchParams.sessionId);
  }

  if (searchParams?.organization) {
    params.set("organization", searchParams.organization);
  }

  if (searchParams?.requestId) {
    params.set("requestId", searchParams.requestId);
  }

  if (searchParams?.loginName) {
    params.set("loginName", searchParams.loginName);
  }

  const className = `flex min-h-11 flex-row items-center border border-[var(--auth-panel-border)] p-1 ${compact ? "max-w-[300px]" : "w-full"} ${userAvatarRoundness}`;
  const content = (
    <>
      <div>
        <Avatar size="small" name={displayName ?? loginName ?? ""} loginName={loginName ?? ""} />
      </div>
      <span className="text-14px ml-3 max-w-[250px] truncate pr-2">{loginName}</span>
      <span className="flex-grow" />
      {compact && showDropdown && <ChevronDownIcon className="mr-2 h-4 w-4 shrink-0" />}
    </>
  );

  if (compact && showDropdown) {
    return (
      <Link
        href={"/accounts?" + params}
        aria-label={`Switch account for ${loginName ?? displayName ?? "user"}`}
        className={`${className} transition hover:border-[var(--auth-focus)] focus-visible:outline-none`}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={className}>
      {content}
      {showDropdown && !compact && (
        <Link
          href={"/accounts?" + params}
          aria-label={`Switch account for ${loginName ?? displayName ?? "user"}`}
          className={`mr-1 ml-2 flex h-11 w-11 items-center justify-center transition-all hover:bg-black/10 dark:hover:bg-white/10 ${userAvatarRoundness}`}
        >
          <ChevronDownIcon className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
