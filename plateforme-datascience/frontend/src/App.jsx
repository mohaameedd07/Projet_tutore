import { Navigate, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout/Layout";
import { useAuth } from "./context/AuthContext";
import AdminPage from "./pages/AdminPage";
import DashboardPage from "./pages/DashboardPage";
import DatasetsPage from "./pages/DatasetsPage";
import ExperimentDetailPage from "./pages/ExperimentDetailPage";
import ExperimentsPage from "./pages/ExperimentsPage";
import LoginPage from "./pages/LoginPage";
import MetricsPage from "./pages/MetricsPage";
import ModelsPage from "./pages/ModelsPage";
import NewExperimentPage from "./pages/NewExperimentPage";
import NotebookDetailPage from "./pages/NotebookDetailPage";
import NotebooksPage from "./pages/NotebooksPage";
import NotFoundPage from "./pages/NotFoundPage";
import RegisterPage from "./pages/RegisterPage";
import RagPage from "./pages/RagPage";
import SecurityPage from "./pages/SecurityPage";
import ReportsPage from "./pages/ReportsPage";
import AuditPage from "./pages/admin/AuditPage";
import ParametresPage from "./pages/admin/ParametresPage";
import QuotasPage from "./pages/admin/QuotasPage";
import RessourcesPage from "./pages/admin/RessourcesPage";

// Route protégée : redirige vers /login si non authentifié.
function Protected({ children, adminOnly }) {
  const { user, isAdmin } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && !isAdmin) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();

  return (
    <Routes>
      {/* Pages publiques */}
      <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route path="/register" element={user ? <Navigate to="/" replace /> : <RegisterPage />} />

      {/* Pages protégées (dans le layout avec sidebar) */}
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/" element={<DashboardPage />} />
        <Route path="/datasets" element={<DatasetsPage />} />
        <Route path="/experiments" element={<ExperimentsPage />} />
        <Route path="/experiments/new" element={<NewExperimentPage />} />
        <Route path="/experiments/:id" element={<ExperimentDetailPage />} />
        <Route path="/notebooks" element={<NotebooksPage />} />
        <Route path="/notebooks/:id" element={<NotebookDetailPage />} />
        <Route path="/models" element={<ModelsPage />} />
        <Route path="/metrics" element={<MetricsPage />} />
        <Route path="/rapports" element={<ReportsPage />} />
        <Route path="/rag" element={<RagPage />} />
        <Route path="/security" element={<SecurityPage />} />
        <Route path="/admin" element={<Protected adminOnly><AdminPage /></Protected>} />
        <Route path="/admin/ressources" element={<Protected adminOnly><RessourcesPage /></Protected>} />
        <Route path="/admin/quotas" element={<Protected adminOnly><QuotasPage /></Protected>} />
        <Route path="/admin/parametres" element={<Protected adminOnly><ParametresPage /></Protected>} />
        <Route path="/admin/audit" element={<Protected adminOnly><AuditPage /></Protected>} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
