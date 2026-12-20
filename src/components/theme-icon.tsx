import { publicAssetPath } from "@/lib/public-asset-path";

export function ThemeIcon({
  lightSrc,
  darkSrc,
  className = "h-5 w-5",
}: {
  lightSrc: string;
  darkSrc: string;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 ${className}`}>
      <img src={publicAssetPath(lightSrc)} alt="" className="h-full w-full object-contain dark:hidden" />
      <img src={publicAssetPath(darkSrc)} alt="" className="hidden h-full w-full object-contain dark:block" />
    </span>
  );
}
