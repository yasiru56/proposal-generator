import Link from "next/link";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redirectTo?: string; error?: string }>;
}) {
  const { redirectTo } = await searchParams;

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Brand panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-700 p-12 text-white lg:flex">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              "radial-gradient(60rem 60rem at 20% -10%, rgba(255,255,255,0.25), transparent 60%), radial-gradient(50rem 50rem at 110% 110%, rgba(16,185,129,0.35), transparent 55%)",
          }}
        />
        <Link href="/" className="relative z-10 text-lg font-semibold tracking-tight">
          ✦ Proposable
        </Link>
        <div className="relative z-10 max-w-md">
          <h1 className="font-serif text-4xl leading-tight">
            Beautiful proposals that sign &amp; pay themselves.
          </h1>
          <p className="mt-4 text-brand-100">
            Generate a polished, client-ready proposal with AI, share one link,
            and get it signed and paid — all in one place.
          </p>
        </div>
        <p className="relative z-10 text-sm text-brand-200">
          Powered by Claude Opus 4.8 · Stripe · Supabase
        </p>
      </div>

      {/* Form panel */}
      <div className="flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <span className="text-lg font-semibold tracking-tight text-brand-700">
              ✦ Proposable
            </span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-zinc-900">
            Welcome
          </h2>
          <p className="mt-1 mb-6 text-sm text-zinc-500">
            Sign in to manage and create proposals.
          </p>
          <LoginForm redirectTo={redirectTo || "/dashboard"} />
        </div>
      </div>
    </div>
  );
}
