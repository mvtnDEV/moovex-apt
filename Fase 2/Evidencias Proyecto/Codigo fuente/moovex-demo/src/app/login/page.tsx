"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { Logo } from "@/components/Logo";
import { Button, Field, inputClass } from "@/components/ui";

const DEMO_ACCOUNTS = [
  { email: "admin@moovex.cl", password: "admin123", role: "Coordinación Moovex" },
  { email: "tienda@aurora.cl", password: "tienda123", role: "Tienda Aurora" },
  { email: "tienda@central.cl", password: "tienda123", role: "Distribuidora Central" },
];

export default function LoginPage() {
  const { login, currentUser } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (currentUser) router.replace(currentUser.role === "SUPER_ADMIN" ? "/torre" : "/recepciones");
  }, [currentUser, router]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (login(email, password)) {
      router.push("/");
    } else {
      setError("Ese correo y contraseña no coinciden con ninguna cuenta.");
    }
  }

  return (
    <div className="grid min-h-[100dvh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <aside className="grain relative hidden flex-col justify-between overflow-hidden bg-ink-950 px-12 py-12 lg:flex">
        <Logo />

        <div className="relative max-w-[26rem]">
          <p className="text-[34px] font-semibold leading-[1.1] tracking-tightest text-white">
            La última milla de Santiago, en una sola pantalla.
          </p>
          <p className="mt-5 text-[15px] leading-relaxed text-ink-400">
            Recepción en bodega, salida a ruta, entrega con evidencia y el link que el cliente sigue
            desde su teléfono. Todo queda registrado con hora y responsable.
          </p>
        </div>

        <dl className="relative flex gap-10 border-t border-white/[0.08] pt-6">
          {[
            ["36", "comunas"],
            ["1.500", "despachos al día"],
            ["6", "tiendas conectadas"],
          ].map(([value, label]) => (
            <div key={label}>
              <dt className="tnum text-[22px] font-semibold leading-none text-accent">{value}</dt>
              <dd className="mt-1.5 text-xs text-ink-500">{label}</dd>
            </div>
          ))}
        </dl>
      </aside>

      <main className="flex items-center justify-center bg-surface px-5 py-12">
        <div className="w-full max-w-[368px] animate-fade-in">
          <div className="lg:hidden">
            <Logo tone="dark" />
          </div>

          <h1 className="mt-8 text-[26px] font-semibold leading-none tracking-tightest text-ink-900 lg:mt-0">
            Entrar al panel
          </h1>
          <p className="mt-2.5 text-sm text-ink-500">
            Usa la cuenta que te entregó el equipo de operaciones.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
            <Field label="Correo" htmlFor="email">
              <input
                id="email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nombre@tutienda.cl"
                className={inputClass}
                aria-invalid={!!error}
              />
            </Field>

            <Field label="Contraseña" htmlFor="password">
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-16`}
                  aria-invalid={!!error}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-ink-400 transition-colors hover:text-ink-900"
                >
                  {showPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
            </Field>

            {error && (
              <p
                role="alert"
                className="rounded-md border border-[#e3c2bc] bg-[#fbeeec] px-3 py-2.5 text-[13px] text-[#8d3729]"
              >
                {error}
              </p>
            )}

            <Button type="submit" variant="primary" className="w-full justify-center py-2.5">
              Entrar
            </Button>
          </form>

          <div className="mt-10 border-t border-ink-100 pt-5">
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-ink-400">
              Cuentas de demostración
            </p>
            <ul className="mt-3 space-y-1">
              {DEMO_ACCOUNTS.map((acc) => (
                <li key={acc.email}>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail(acc.email);
                      setPassword(acc.password);
                      setError("");
                    }}
                    className="flex w-full items-center justify-between gap-4 rounded-md px-2 py-2 text-left transition-colors hover:bg-ink-50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate font-mono text-[13px] text-ink-700">
                        {acc.email}
                      </span>
                      <span className="block text-xs text-ink-400">{acc.role}</span>
                    </span>
                    <span className="shrink-0 text-xs font-medium text-ink-500">usar</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </main>
    </div>
  );
}
