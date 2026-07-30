import { Link, useLocation } from "react-router-dom";
import { BREADCRUMBS, DASHBOARD, ROUTE_LABELS } from "../../utils/route.constants";

/**
 * MainBreadcrumb - Navigation breadcrumb trail component.
 *
 * Renders a breadcrumb trail based on the current URL path.
 * Uses predefined trails from BREADCRUMBS or derives them from path segments.
 *
 * Uses centralized route constants from `src/utils/route.constants.ts`.
 */
export default function MainBreadcrumb() {
  const { pathname } = useLocation();

  // Check for a predefined breadcrumb trail
  const trail = BREADCRUMBS[pathname];

  // Derive breadcrumbs from path segments if no exact match
  const breadcrumbs = trail ?? deriveBreadcrumbs(pathname);

  if (breadcrumbs.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex items-center gap-1.5 text-sm text-gray-400">
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1;

          return (
            <li
              key={crumb.path + crumb.label}
              className="flex items-center gap-1.5"
            >
              {index > 0 && (
                <svg
                  className="h-3.5 w-3.5 text-gray-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              )}

              {isLast || !crumb.path ? (
                <span
                  className={
                    isLast ? "font-medium text-white" : "text-gray-400"
                  }
                  aria-current={isLast ? "page" : undefined}
                >
                  {crumb.label}
                </span>
              ) : (
                <Link
                  to={crumb.path}
                  className="transition-colors duration-150 hover:text-blue-400"
                >
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/**
 * Derive breadcrumbs from the URL path segments as a fallback
 * when no predefined BREADCRUMBS trail exists for the exact path.
 */
function deriveBreadcrumbs(
  pathname: string
): { label: string; path: string }[] {
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return [];

  const crumbs: { label: string; path: string }[] = [];

  // Always start with a Dashboard link
  crumbs.push({ label: "Dashboard", path: DASHBOARD });

  let accumulated = "";
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    accumulated += `/${segment}`;

    // Skip dynamic ID segments (e.g., session IDs)
    if (segment.startsWith(":")) continue;

    const label =
      ROUTE_LABELS[accumulated] ??
      segment
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase());

    crumbs.push({ label, path: accumulated });
  }

  return crumbs;
}
