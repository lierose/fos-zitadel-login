import logoDark from "../../public/ifa-logo-onDark.svg";
import logoLight from "../../public/ifa-logo-onLight.svg";

export function IFALogo({ className = "" }: { className?: string }) {
  return (
    <div className={`ifa-logo flex min-w-0 items-center gap-3 ${className}`}>
      <span className="relative block aspect-[250.22/255.76] h-full shrink-0" aria-hidden="true">
        <img src={logoLight.src} alt="" className="absolute inset-0 dark:hidden" />
        <img src={logoDark.src} alt="" className="absolute inset-0 hidden dark:block" />
      </span>
      <span className="text-xl font-semibold tracking-wide whitespace-nowrap sm:text-2xl">IFA Systems</span>
    </div>
  );
}
