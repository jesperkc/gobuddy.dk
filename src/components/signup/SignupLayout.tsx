import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import "./signup.css";

interface SignupLayoutProps {
  children?: ReactNode;
  /** 1 to 3 draws the progress bars. */
  step?: 1 | 2 | 3;
  /** Shown beside the form on wide screens. Phones get no photo. */
  photo?: string;
  /** Also show the photo above the form on tall portrait screens. */
  band?: { alt: string };
  /** Buttons for the bar at the bottom, spread to the edges. */
  actions?: ReactNode;
  /** Full-width content after the form column, e.g. the forest block. */
  panel?: ReactNode;
}

/** The wordmark sits in a box as wide as the form, so it lines up with it. */
function Wordmark({ className = "" }: { className?: string }) {
  return (
    <div className={`su-head ${className}`}>
      <Link to="/" className="su-logo" aria-label="GoBuddy, til forsiden">
        gobuddy
      </Link>
    </div>
  );
}

/** The page frame of the signup flow: wordmark, progress, one task, action bar. */
export function SignupLayout({ children, step, photo, band, actions, panel }: SignupLayoutProps) {
  return (
    <div className="su">
      <div className="su-col">
        {photo && band && (
          <div className="su-band">
            <Wordmark />
            <img src={photo} alt={band.alt} />
          </div>
        )}
        <Wordmark className={photo && band ? "su-logo-under-band" : ""} />

        {children && (
          <main className="su-main" style={panel ? { flex: "none" } : undefined}>
            {step && (
              <div className="su-progress" role="img" aria-label={`Trin ${step} af 3`}>
                {[1, 2, 3].map((n) => (
                  <div key={n} data-on={n <= step || undefined} />
                ))}
              </div>
            )}
            {children}
          </main>
        )}

        {panel}

        {actions && (
          <div className="su-bar">
            <div>{actions}</div>
          </div>
        )}
      </div>

      {photo && (
        <div className="su-side">
          <img src={photo} alt="" />
        </div>
      )}
    </div>
  );
}
