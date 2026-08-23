import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import LandingPage    from "./pages/LandingPage.jsx";
import LoginPage      from "./pages/LoginPage.jsx";
import RoleSelectPage from "./pages/RoleSelectPage.jsx";
import MainLayout     from "./layouts/MainLayout.jsx";
import DashboardPage  from "./pages/DashboardPage.jsx";
import EventsPage     from "./pages/EventsPage.jsx";
import AttendancePage from "./pages/AttendancePage.jsx";
import NewsPage       from "./pages/NewsPage.jsx";
import AboutPage      from "./pages/AboutPage.jsx";
import LostFoundPage  from "./pages/LostFoundPage.jsx";
import SchedulePage   from "./pages/SchedulePage.jsx";
import ProfilePage    from "./pages/ProfilePage.jsx";
import AdminPage      from "./pages/AdminPage.jsx";
import NotFoundPage   from "./pages/NotFoundPage.jsx";
import LegalPage      from "./pages/LegalPage.jsx";

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user)       return <Navigate to="/login"       replace />;
  if (!user?.role) return <Navigate to="/select-role" replace />;
  return children;
}
function RoleRoute({ children }) {
  const { user } = useAuth();
  if (!user)     return <Navigate to="/login"     replace />;
  if (user?.role) return <Navigate to="/dashboard" replace />;
  return children;
}
function AdminRoute({ children }) {
  const { user, isAdmin } = useAuth();
  if (!user)    return <Navigate to="/login"     replace />;
  if (!isAdmin) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  return (
    <Routes>
      {/* "/" is the public campus board — reachable from the sidebar Home button
          while signed in, which is why it must not bounce to /dashboard. */}
      <Route path="/"      element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      {/* Public: Google requires both to be readable without signing in. */}
      <Route path="/privacy" element={<LegalPage doc="privacy" />} />
      <Route path="/terms"   element={<LegalPage doc="terms" />} />
      <Route path="/select-role" element={<RoleRoute><RoleSelectPage /></RoleRoute>} />
      <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
        <Route path="/dashboard"  element={<DashboardPage />} />
        <Route path="/events"     element={<EventsPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/news"       element={<NewsPage />} />
        <Route path="/about"      element={<AboutPage />} />
        <Route path="/lost-found" element={<LostFoundPage />} />
        <Route path="/schedule"   element={<SchedulePage />} />
        <Route path="/profile"    element={<ProfilePage />} />
        <Route path="/admin"      element={<AdminRoute><AdminPage /></AdminRoute>} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
