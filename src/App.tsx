import { Navigate, Route, Routes } from "react-router-dom";
import { SiteLayout } from "./components/layout/SiteLayout";
import { HomePage } from "./pages/HomePage";
import { AppPage } from "./pages/AppPage";
// These pages are prerendered; eager imports keep the initial hydration tree identical.
import { ServicesPage } from "./pages/ServicesPage";
import { ChinaSellersPage } from "./pages/ChinaSellersPage";
import { AboutPage } from "./pages/AboutPage";
import { ContactsPage } from "./pages/ContactsPage";
import { LoginPage } from "./pages/LoginPage";
import { UserProfilePage } from "./pages/UserProfilePage";
import { AdminPage } from "./pages/AdminPage";
import { OperationsPage } from "./pages/OperationsPage";
import { SiteContentPage } from "./pages/SiteContentPage";
import { CmsPage } from "./pages/CmsPage";
import { RequireAuth } from "./auth/RequireAuth";
import { RequireAdmin } from "./auth/RequireAdmin";

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="china" element={<ChinaSellersPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="contacts" element={<ContactsPage />} />
        <Route path="page/:slug" element={<CmsPage />} />
        <Route path="app" element={<AppPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route path="userprofile" element={<UserProfilePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
      <Route element={<RequireAdmin />}>
        <Route path="admin" element={<AdminPage />} />
        <Route path="admin/operations" element={<OperationsPage />} />
        <Route path="admin/site-content" element={<SiteContentPage />} />
      </Route>
    </Routes>
  );
}
