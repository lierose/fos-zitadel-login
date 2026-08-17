import logoDark from "../../public/ifa-logo-onDark.svg";
import logoLight from "../../public/ifa-logo-onLight.svg";

export function IFALogo({ className = "" }: { className?: string }) {
  return (
    <div className={`ifa-logo shrink-0 ${className}`} role="img" aria-label="IFA Systems">
      <span className="relative block aspect-[250.22/255.76] h-full shrink-0" aria-hidden="true">
        <img src={logoLight.src} alt="" className="absolute inset-0 dark:hidden" />
        <img src={logoDark.src} alt="" className="absolute inset-0 hidden dark:block" />
      </span>
    </div>
  );
}
