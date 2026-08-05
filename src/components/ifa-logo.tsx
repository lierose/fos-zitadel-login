import logoDark from "../../public/ifa-logo-onDark.svg";
import logoLight from "../../public/ifa-logo-onLight.svg";

export function IFALogo({ className = "" }: { className?: string }) {
  return (
    <div className={`ifa-logo flex items-center gap-3 ${className}`}>
      <span className="h-full shrink-0" aria-hidden="true">
        <img src={logoLight.src} alt="" className="dark:hidden" />
        <img src={logoDark.src} alt="" className="hidden dark:block" />
      </span>
      <span className="text-xl font-semibold tracking-wide whitespace-nowrap sm:text-2xl">IFA Systems</span>
    </div>
  );
}
