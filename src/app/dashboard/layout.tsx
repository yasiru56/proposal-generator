import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <header className="sticky top-0 z-30 border-b border-zinc-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href="/dashboard"
            className="text-lg font-semibold tracking-tight text-brand-700"
          >
            ✦ Proposable
          </Link>
          <div className="flex items-center gap-3">
            <Link href="/dashboard/new" className="btn-primary">
              <span className="text-base leading-none">+</span> New proposal
            </Link>
            <div className="hidden text-right sm:block">
              <div className="text-xs text-zinc-400">Signed in as</div>
              <div className="max-w-[14rem] truncate text-sm font-medium text-zinc-700">
                {user.email}
              </div>
            </div>
            <form action="/auth/signout" method="post">
              <button type="submit" className="btn-ghost" title="Sign out">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
