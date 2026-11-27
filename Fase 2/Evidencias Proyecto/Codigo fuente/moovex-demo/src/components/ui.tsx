"use client";

import Link from "next/link";
import { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "quiet" | "danger";

const VARIANT: Record<Variant, string> = {
  primary:
    "bg-ink-900 text-white hover:bg-ink-800 active:translate-y-px disabled:bg-ink-200 disabled:text-ink-400",
  secondary:
    "border border-ink-200 bg-surface text-ink-700 hover:border-ink-300 hover:bg-ink-50 active:translate-y-px disabled:text-ink-300 disabled:hover:bg-surface",
  quiet:
    "text-ink-500 hover:text-ink-900 hover:bg-ink-50 active:translate-y-px disabled:text-ink-300 disabled:hover:bg-transparent",
  danger:
    "border border-[#e3c2bc] bg-[#fbeeec] text-[#8d3729] hover:bg-[#f7e2de] active:translate-y-px",
};

export function Button({
  variant = "secondary",
  icon,
  children,
  className = "",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; icon?: ReactNode }) {
  return (
    <button
      className={`inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-all duration-200 ease-spring disabled:cursor-not-allowed ${VARIANT[variant]} ${className}`}
      {...rest}
    >
      {icon}
      {children}
    </button>
  );
}

/** Superficie base: sin sombra, sólo una línea de 1px. La sombra se reserva para lo que flota. */
export function Panel({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "aside";
}) {
  return (
    <Tag className={`rounded-xl border border-ink-100 bg-surface ${className}`}>{children}</Tag>
  );
}

export function PanelTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-ink-100 px-5 py-3.5">
      <h2 className="text-[13px] font-semibold tracking-tight text-ink-900">{children}</h2>
      {aside && <div className="text-xs text-ink-400">{aside}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  meta,
  actions,
  back,
}: {
  title: string;
  meta?: ReactNode;
  actions?: ReactNode;
  /** Ruta a la que vuelve la flecha de la izquierda del título */
  back?: string;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-start gap-3">
        {back && (
          <Link
            href={back}
            aria-label="Volver"
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-ink-200 text-ink-500 transition-colors hover:border-ink-300 hover:text-ink-900"
          >
            <span aria-hidden>←</span>
          </Link>
        )}
        <div>
          <h1 className="text-[27px] font-semibold leading-none tracking-tightest text-ink-900">
            {title}
          </h1>
          {meta && <p className="mt-2.5 text-sm text-ink-500">{meta}</p>}
        </div>
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden>
        <circle cx="22" cy="22" r="21" stroke="var(--ink-200)" strokeDasharray="3 5" />
        <path
          d="M14 25.5h4l1.4 2.2h5.2l1.4-2.2h4"
          stroke="var(--ink-300)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M14 25.5V18a1.6 1.6 0 0 1 1.6-1.6h12.8A1.6 1.6 0 0 1 30 18v7.5"
          stroke="var(--ink-300)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <p className="mt-4 text-sm font-medium text-ink-700">{title}</p>
      {hint && <p className="mt-1 max-w-[42ch] text-sm text-ink-400">{hint}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** Aviso en línea. Sin signos de exclamación ni "¡listo!". */
export function Notice({
  tone = "info",
  children,
  onDismiss,
}: {
  tone?: "info" | "error";
  children: ReactNode;
  onDismiss?: () => void;
}) {
  const isError = tone === "error";
  return (
    <div
      className="flex items-start justify-between gap-4 rounded-lg border px-4 py-3 text-sm animate-fade-in"
      style={
        isError
          ? { borderColor: "#e3c2bc", background: "#fbeeec", color: "#8d3729" }
          : { borderColor: "var(--ink-200)", background: "var(--ink-50)", color: "var(--ink-700)" }
      }
      role="status"
    >
      <span>{children}</span>
      {onDismiss && (
        <button
          onClick={onDismiss}
          className="shrink-0 text-xs font-medium underline underline-offset-2 opacity-70 hover:opacity-100"
        >
          Cerrar
        </button>
      )}
    </div>
  );
}

export function Field({
  label,
  hint,
  required,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-[13px] font-medium text-ink-700">
        {label}
        {required && <span className="ml-1 text-ink-400">(obligatorio)</span>}
      </label>
      {children}
      {hint && <p className="mt-1.5 text-xs text-ink-400">{hint}</p>}
    </div>
  );
}

export const inputClass =
  "w-full rounded-md border border-ink-200 bg-surface px-3 py-2 text-sm text-ink-900 outline-none transition-colors placeholder:text-ink-400 hover:border-ink-300 focus:border-ink-900";
