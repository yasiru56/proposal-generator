import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-6 text-center">
      <span className="text-4xl">🔍</span>
      <h1 className="text-2xl font-bold text-zinc-900">Nothing here</h1>
      <p className="max-w-sm text-sm text-zinc-500">
        This proposal link may be incorrect, or the proposal may have been
        removed.
      </p>
      <Link href="/" className="btn-primary">
        Go home
      </Link>
    </div>
  );
}
