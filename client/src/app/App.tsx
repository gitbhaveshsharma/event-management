import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import {
  createBrowserRouter,
  createRoutesFromElements,
  Navigate,
  Outlet,
  Route,
  RouterProvider,
  useLocation,
} from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider, useAuth } from "./AuthContext";
import { Shell } from "../components/layout/Shell";
import { Spinner } from "../components/ui";

const Home = lazy(() => import("../features/marketing/Home"));
const AuthPage = lazy(() => import("../features/auth/AuthPage"));
const Dashboard = lazy(() => import("../features/dashboard/Dashboard"));
const Events = lazy(() => import("../features/events/Events"));
const EventCreateRoute = lazy(() => import("../features/events/EventCreateRoute"));
const Workspace = lazy(() => import("../features/events/Workspace"));
const PublicEventPage = lazy(() => import("../features/public-event/PublicEventPage"));
const PublicEventsPage = lazy(() => import("../features/public-event/PublicEventsPage"));
const ConfirmationPage = lazy(() => import("../features/registration/ConfirmationPage"));
const AdminPages = lazy(() => import("../features/admin/AdminPages"));
const Missing = lazy(() => import("../features/marketing/Missing"));

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="fatal-error">
        <div className="brand-lockup">
          <span className="brand-mark">g</span> gather
        </div>
        <h1>Something unexpected happened</h1>
        <p>Refresh the page to continue.</p>
        <button className="button button-primary" onClick={() => location.reload()}>
          Refresh
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
function ProtectedRoute() {
  const { organization } = useAuth();
  const location = useLocation();
  return organization ? (
    <Outlet />
  ) : (
    <Navigate to={`/login?returnTo=${encodeURIComponent(location.pathname)}`} replace />
  );
}
function GuestRoute() {
  const { organization } = useAuth();
  return organization ? <Navigate to="/app/dashboard" replace /> : <Outlet />;
}
function AdminRoute() {
  const [state, setState] = useState<"checking" | "allowed" | "denied">("checking");
  useEffect(() => {
    import("../api/admin").then(({ adminApi }) =>
      adminApi
        .stats()
        .then(() => setState("allowed"))
        .catch(() => setState("denied")),
    );
  }, []);
  return state === "checking" ? (
    <RouteFallback />
  ) : state === "allowed" ? (
    <Outlet />
  ) : (
    <Navigate to="/admin/login" replace />
  );
}
function RouteFallback() {
  return (
    <div className="route-fallback">
      <Spinner label="Loading page" />
    </div>
  );
}
function AppRoot() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <Toaster
          position="top-right"
          toastOptions={{ className: "toast-card", duration: 3500 }}
        />
        <Suspense fallback={<RouteFallback />}>
          <Outlet />
        </Suspense>
      </AuthProvider>
    </ErrorBoundary>
  );
}
const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AppRoot />}>
      <Route path="/" element={<Home />} />
      <Route element={<GuestRoute />}>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/app" element={<Shell />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="events" element={<Events />} />
          <Route path="events/new" element={<EventCreateRoute />} />
          <Route path="events/:id/*" element={<Workspace />} />
        </Route>
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route path="/app/events/:id/preview" element={<Workspace mode="preview" />} />
      </Route>
      <Route path="/event/:slug" element={<PublicEventPage />} />
      <Route path="/events" element={<PublicEventsPage />} />
      <Route path="/registration/:registrationId" element={<ConfirmationPage />} />
      <Route path="/admin/login" element={<AdminPages mode="login" />} />
      <Route element={<AdminRoute />}>
        <Route path="/admin" element={<AdminPages mode="stats" />} />
        <Route
          path="/admin/organizations"
          element={<AdminPages mode="organizations" />}
        />
        <Route path="/admin/events" element={<AdminPages mode="events" />} />
      </Route>
      <Route path="*" element={<Missing />} />
    </Route>,
  ),
);
export function App() {
  return <RouterProvider router={router} />;
}
