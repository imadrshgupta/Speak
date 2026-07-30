import { Suspense, type ComponentType, type LazyExoticComponent } from "react";
import Loader from "../components/common/Loader";

interface LazyElementProps {
  Component: LazyExoticComponent<ComponentType<any>>;
}

/**
 * LazyElement - Suspense wrapper for lazy-loaded page components.
 *
 * Provides a consistent loading fallback while the
 * lazy-loaded component chunk is being fetched.
 *
 * Usage:
 *   const DashboardPage = lazy(() => import("../pages/dashboard/DashboardPage"));
 *   <LazyElement Component={DashboardPage} />
 */
export default function LazyElement({ Component }: LazyElementProps) {
  return (
    <Suspense fallback={<Loader />}>
      <Component />
    </Suspense>
  );
}
