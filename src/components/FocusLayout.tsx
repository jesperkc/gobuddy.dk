import type { ReactNode } from "react";
import { GobuddyLogo } from "./GobuddyLogo";

interface FocusLayoutProps {
  title: ReactNode;
  /** Optional one line under the title. Leave it out when the page speaks for itself. */
  subtitle?: ReactNode;
  children: ReactNode;
  /** Buttons for the bar fixed to the bottom, e.g. Spring over / Gem. Spread to the edges. */
  actions?: ReactNode;
}

/**
 * A bare, single-task page: logo, a heading, the content and an action bar.
 * No app navigation or header band. For steps like "pick more interests" after signup.
 */
export function FocusLayout({ title, subtitle, children, actions }: FocusLayoutProps) {
  return (
    <div className="min-h-screen bg-white">
      <main className={`max-w-3xl mx-auto px-4 sm:px-6 pt-8 ${actions ? "pb-32" : "pb-12"}`}>
        <GobuddyLogo className="logo h-8 mb-10" withText />
        <h1 className="text-3xl tracking-tight font-semibold text-gray-900 text-balance">{title}</h1>
        {subtitle && <p className="text-gray-600 mt-2 text-pretty">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </main>

      {actions && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3">{actions}</div>
        </div>
      )}
    </div>
  );
}
