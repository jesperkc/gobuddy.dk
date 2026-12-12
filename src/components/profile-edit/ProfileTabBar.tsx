import { useCallback, useRef } from "react";
import { cn } from "@/lib/utils";
import type { ProfileTab } from "./types";

interface ProfileTabBarProps {
  tabs: ProfileTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  ariaLabel?: string;
  /** Equal columns across the full width instead of a scrolling row. */
  fill?: boolean;
  /** A vertical list on large screens (a side menu), tabs across the top below that. */
  sideOnDesktop?: boolean;
}

export function ProfileTabBar({
  tabs,
  activeTab,
  onTabChange,
  ariaLabel = "Profil sektioner",
  fill = false,
  sideOnDesktop = false,
}: ProfileTabBarProps) {
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      const currentIndex = tabs.findIndex((t) => t.id === activeTab);
      let nextIndex: number | null = null;

      if (e.key === "ArrowRight" || (sideOnDesktop && e.key === "ArrowDown")) {
        nextIndex = (currentIndex + 1) % tabs.length;
      } else if (e.key === "ArrowLeft" || (sideOnDesktop && e.key === "ArrowUp")) {
        nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
      }

      if (nextIndex !== null) {
        e.preventDefault();
        onTabChange(tabs[nextIndex].id);
        tabRefs.current[nextIndex]?.focus();
      }
    },
    [activeTab, tabs, onTabChange, sideOnDesktop],
  );

  return (
    <div className={cn("border-b border-gray-200", sideOnDesktop && "lg:border-b-0")}>
      <div
        role="tablist"
        aria-label={ariaLabel}
        className={cn(
          fill ? "-mb-px grid" : "-mb-px flex space-x-8 overflow-x-auto",
          sideOnDesktop && "lg:mb-0 lg:flex lg:flex-col lg:gap-1 lg:space-x-0 lg:overflow-visible",
        )}
        style={fill ? { gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` } : undefined}
      >
        {tabs.map((tab, index) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              ref={(el) => {
                tabRefs.current[index] = el;
              }}
              role="tab"
              aria-selected={active}
              aria-controls={`tabpanel-${tab.id}`}
              id={`tab-${tab.id}`}
              tabIndex={active ? 0 : -1}
              onClick={() => onTabChange(tab.id)}
              onKeyDown={handleKeyDown}
              className={cn(
                "relative whitespace-nowrap py-2 px-1 border-b-2 font-medium",
                fill && "min-h-11 text-sm sm:text-base",
                active
                  ? "border-blue-500 text-blue-700"
                  : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300",
                sideOnDesktop &&
                  cn(
                    "lg:border-b-0 lg:border-l-2 lg:rounded-r-lg lg:px-4 lg:py-2.5 lg:text-left lg:text-base",
                    active ? "lg:bg-blue-50" : "lg:hover:bg-gray-50",
                  ),
              )}
            >
              {tab.label}
              {tab.changed && (
                <>
                  <span
                    className={cn(
                      "absolute top-1.5 ml-0.5 h-1.5 w-1.5 rounded-full bg-orange-500",
                      sideOnDesktop && "lg:static lg:inline-block lg:ml-2 lg:align-middle",
                    )}
                    aria-hidden="true"
                  />
                  <span className="sr-only"> (ugemte ændringer)</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
