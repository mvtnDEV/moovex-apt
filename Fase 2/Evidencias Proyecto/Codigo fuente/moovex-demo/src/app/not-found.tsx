import Link from "next/link";
import { Logo } from "@/components/Logo";

export default function NotFound() {
  return (
    <div className="flex min-h-[100dvh] flex-col bg-canvas">
      <header className="border-b border-ink-100 bg-surface">
        <div className="mx-auto flex h-16 max-w-[560px] items-center px-5">
          <Logo tone="dark" size={26} />
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[560px] flex-1 flex-col justify-center px-5 py-16">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-ink-400">Error 404</p>
        <h1 className="mt-3 text-[28px] font-semibold leading-tight tracking-tightest text-ink-900">
          Esta página no existe
        </h1>
        <p className="mt-3 max-w-[46ch] text-sm leading-relaxed text-ink-500">
          Puede que el link esté incompleto o que el pedido ya no esté disponible. Desde el panel
          puedes buscarlo por número, cliente o dirección.
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <Link
            href="/recepciones"
            className="rounded-md bg-ink-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink-800"
          >
            Ir al panel
          </Link>
          <Link
            href="/track/ "
            className="rounded-md border border-ink-200 px-4 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:border-ink-300"
          >
            Seguir un pedido
          </Link>
        </div>
      </main>
    </div>
  );
}
