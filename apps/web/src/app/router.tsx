
import { createHashRouter } from "react-router-dom";
import { LoginPage } from "../features/auth/LoginPage";
import { RegisterPage } from "../features/auth/RegisterPage";
import { ResultsPage } from "../features/attempts/ResultsPage";
import { HistoryPage } from "../features/attempts/HistoryPage";
import { AdminChallengesPage } from "../features/admin/AdminChallengesPage";
import { DashboardPage } from "../features/dashboard/DashboardPage";
import { ProfilePage } from "../features/auth/ProfilePage";
import { ProtectedRoute } from "../features/auth/ProtectedRoute";
import { RoleRoute } from "../features/auth/RoleRoute";
import { Layout } from "../shared/components/Layout";
import { NotFound } from "../shared/components/NotFound";
import { CatalogPage } from "../features/challenges/CatalogPage";
import { RecordingRoute } from "../features/attempts/RecordingRoute";
import { ErrorFallback } from "../shared/components/ErrorBoundary";



export const router = createHashRouter([
  {
    path: "/",
    element: <Layout />,
    errorElement: (
      <ErrorFallback
        onRetry={() => window.location.reload()}
      />
    ),
    children: [
      {
        index: true,
        element: <CatalogPage />,
      },
      { path: "login", element: <LoginPage /> },
      { path: "registro", element: <RegisterPage /> },
      { element: <ProtectedRoute />, children: [
      {
        path: "retos/:challengeId/grabar",
        element: <RecordingRoute />,
      },
      {
        path: "intentos/:attemptId",
        element: <ResultsPage />,
      },
      {
        path: "historial",
        element: <HistoryPage />,
      },

      {
        path: "perfil",
        element: <ProfilePage />,
      },
      {
        element: <RoleRoute role="ADMIN" />,
        children: [{ path: "admin/retos", element: <AdminChallengesPage /> }],
      },
      {
        path: "panel",
        element: <DashboardPage />,
      },
      ] },
      {
        path: "*",
        element: <NotFound />,
      },
    ],
  },
]);
