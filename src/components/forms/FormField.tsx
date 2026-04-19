import type { ReactNode } from 'react';

type FormFieldProps = {
  label: string;
  hint?: string;
  dark?: boolean;
  children: ReactNode;
};

export default function FormField({ label, hint, dark, children }: FormFieldProps) {
  return (
    <label className="flex flex-col gap-2">
      <span className={`text-sm font-semibold ${dark ? 'text-white/80' : 'text-ink'}`}>{label}</span>
      {children}
      {hint ? <span className={`text-xs ${dark ? 'text-white/45' : 'text-muted'}`}>{hint}</span> : null}
    </label>
  );
}
