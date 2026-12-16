import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AuraFlixChrome } from "./AuraFlixChrome";

export function StaticInfoPage({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <AuraFlixChrome>
      <div className="af-section-frame pt-24 pb-16">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex items-center gap-1.5 text-xs text-gray-400"
        >
          <Link href="/" className="hover:text-white">
            Trang chủ
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-[#9ea8ff] font-semibold">{title}</span>
        </nav>

        <div className="max-w-4xl rounded-2xl border border-white/10 bg-[#1a1c26]/90 p-6 sm:p-8 shadow-2xl">
          <h1 className="font-display text-2xl sm:text-3xl font-black text-white">
            {title}
          </h1>
          <p className="mt-2 text-sm text-gray-400">{subtitle}</p>
          <div className="mt-6 space-y-5 text-sm leading-relaxed text-gray-300">
            {children}
          </div>
        </div>
      </div>
    </AuraFlixChrome>
  );
}
