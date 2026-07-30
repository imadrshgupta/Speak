import { type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LOGIN } from "../utils/route.constants";
import Loader from "../components/common/Loader";

interface PrivateRoutesProps {
  children: ReactNode;
}

/**
 * PrivateRoutes - Authentication guard wrapper.
 *
 * Renders children only if the user is authenticated.
 * Otherwise redirects to the login page.
 * Shows a loading spinner while auth state is being determined.
 *
 * Usage:
 *   <Route path={DASHBOARD} element={<PrivateRoutes><LazyElement Component={DashboardPage} /></PrivateRoutes>} />
 */
export default function PrivateRoutes({ children }: PrivateRoutesProps) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <Loader fullPage text="Authenticating..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to={LOGIN} replace />;
  }

  return <>{children}</>;
}
