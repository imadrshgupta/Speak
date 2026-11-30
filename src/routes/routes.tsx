import { lazy } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import PrivateRoutes from "./PrivateRoutes";
import LazyElement from "./LazyElement";
import AppLayout from "../components/layout/AppLayout";
import {
  LOGIN,
  REGISTER,
  FORGOT_PASSWORD,
  RESET_PASSWORD,
  DASHBOARD,
  PRACTICE,
  TUTOR,
  HISTORY,
  SESSION_DETAIL,
  PROFILE,
  HOME,
} from "../utils/route.constants";

// -----------------------------------------------------------------------------
// Lazy-loaded page components (code-split at build time)
// -----------------------------------------------------------------------------

// Public pages
const LoginPage = lazy(() => import("../pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("../pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(() => import("../pages/auth/ForgotPasswordPage"));
const ResetPasswordPage = lazy(() => import("../pages/auth/ResetPasswordPage"));

// Protected pages
const DashboardPage = lazy(() => import("../pages/dashboard/DashboardPage"));
const PracticePage = lazy(() => import("../pages/speaking/PracticePage"));
const TutorChatPage = lazy(() => import("../pages/tutor/TutorChatPage"));
const HistoryPage = lazy(() => import("../pages/speaking/HistoryPage"));
const SessionDetailPage = lazy(() => import("../pages/speaking/SessionDetailPage"));
const ProfilePage = lazy(() => import("../pages/profile/ProfilePage"));

// -----------------------------------------------------------------------------
// Route Configuration
// -----------------------------------------------------------------------------

/**
 * AppRoutes - Centralized route configuration with lazy loading.
 *
 * - Public routes are wrapped with LazyElement for code splitting.
 * - Protected routes are additionally wrapped with PrivateRoutes for auth guards.
 * - Unknown routes and the root path redirect to the dashboard.
 */
export default function AppRoutes() {
  return (
    <Routes>
      {/* ─── Public Routes ─────────────────────────────────── */}
      <Route path={LOGIN} element={<LazyElement Component={LoginPage} />} />
      <Route path={REGISTER} element={<LazyElement Component={RegisterPage} />} />
      <Route
        path={FORGOT_PASSWORD}
        element={<LazyElement Component={ForgotPasswordPage} />}
      />
      <Route
        path={RESET_PASSWORD}
        element={<LazyElement Component={ResetPasswordPage} />}
      />

      {/* ─── Protected Routes (auth required) ──────────────── */}
      <Route
        element={
          <PrivateRoutes>
            <AppLayout />
          </PrivateRoutes>
        }
      >
        <Route
          path={DASHBOARD}
          element={<LazyElement Component={DashboardPage} />}
        />
        <Route
          path={PRACTICE}
          element={<LazyElement Component={PracticePage} />}
        />
        <Route
          path={TUTOR}
          element={<LazyElement Component={TutorChatPage} />}
        />
        <Route
          path={HISTORY}
          element={<LazyElement Component={HistoryPage} />}
        />
        <Route
          path={SESSION_DETAIL}
          element={<LazyElement Component={SessionDetailPage} />}
        />
        <Route
          path={PROFILE}
          element={<LazyElement Component={ProfilePage} />}
        />
      </Route>

      {/* ─── Fallback & Redirect Routes ────────────────────── */}
      <Route path={HOME} element={<Navigate to={DASHBOARD} replace />} />
      <Route path="*" element={<Navigate to={DASHBOARD} replace />} />
    </Routes>
  );
}
