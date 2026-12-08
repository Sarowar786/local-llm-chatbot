import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#10141d] px-4 text-center text-slate-100">
      <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-indigo-400/25 bg-indigo-500/15 text-indigo-300">
        <Sparkles className="h-6 w-6" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-400">
        404 — Not Found
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-400">
        The route you requested does not exist in this local Cypher workspace.
      </p>
      <Link
        href="/"
        className="mt-6 inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-400 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Return to Cypher</span>
      </Link>
    </div>
  );
}
