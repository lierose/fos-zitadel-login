import { ShieldCheckIcon } from "@heroicons/react/24/outline";
import { UseFormRegister } from "react-hook-form";

type Props = {
  label: string;
  register: UseFormRegister<{ code: string }>;
};

function codeDigits(value: string) {
  return value.replace(/[^0-9]/g, "").slice(0, 6);
}

export function TotpInput({ label, register }: Props) {
  return (
    <label className="flex flex-col items-center gap-3 text-sm font-medium">
      <span className="inline-flex items-center gap-2">
        <ShieldCheckIcon aria-hidden="true" className="size-5 text-[var(--auth-muted)]" />
        {label}
      </span>
      <input
        {...register("code", { required: true, setValueAs: codeDigits, pattern: /^[0-9]{6}$/ })}
        type="text"
        dir="ltr"
        inputMode="numeric"
        autoComplete="one-time-code"
        autoFocus
        placeholder="••• •••"
        onInput={({ currentTarget }) => {
          const { value, selectionStart } = currentTarget;
          const digits = codeDigits(value);
          const formatted = digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits;
          if (formatted === value) return;

          const beforeCaret = codeDigits(value.slice(0, selectionStart ?? value.length)).length;
          const caret = beforeCaret > 3 ? beforeCaret + 1 : beforeCaret;
          currentTarget.value = formatted;
          currentTarget.setSelectionRange(caret, caret);
        }}
        data-testid="code-text-input"
        className="bg-input-light-background dark:bg-input-dark-background h-16 w-full min-w-0 rounded-xl border border-[var(--auth-panel-border)] pl-[0.32em] text-center font-mono text-3xl tracking-[0.32em] text-black tabular-nums placeholder:text-[var(--auth-muted)] focus:border-[var(--auth-muted)] focus:ring-4 focus:ring-[var(--auth-line)] focus:outline-none dark:text-white"
      />
    </label>
  );
}

export const totpSubmitClass =
  "flex-1 rounded-xl! disabled:bg-slate-200! disabled:text-slate-600! dark:disabled:bg-slate-800! dark:disabled:text-slate-300!";
