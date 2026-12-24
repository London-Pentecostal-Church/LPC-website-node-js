import { Route, Routes } from "react-router";
import RequireAdmin from "./components/admin/RequireAdmin.jsx";
import SiteLayout from "./components/layout/SiteLayout.jsx";
import AboutPage from "./pages/AboutPage.jsx";
import BranchPage from "./pages/BranchPage.jsx";
import BranchesPage from "./pages/BranchesPage.jsx";
import ContactPage from "./pages/ContactPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import MinistriesPage from "./pages/MinistriesPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import PastorProfilePage from "./pages/PastorProfilePage.jsx";
import PastorsPage from "./pages/PastorsPage.jsx";
import PhotoCreditsPage from "./pages/PhotoCreditsPage.jsx";
import PlanVisitPage from "./pages/PlanVisitPage.jsx";
import VolunteersPage from "./pages/VolunteersPage.jsx";
import WatchPage from "./pages/WatchPage.jsx";
import YouthPage from "./pages/YouthPage.jsx";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage.jsx";
import AssetLibraryPage from "./pages/admin/AssetLibraryPage.jsx";
import BranchAdminPage from "./pages/admin/BranchAdminPage.jsx";
import HeroEditorPage from "./pages/admin/HeroEditorPage.jsx";
import PageImagesPage from "./pages/admin/PageImagesPage.jsx";
import PastorAdminPage from "./pages/admin/PastorAdminPage.jsx";
import { AppearancePage, HeaderMessagePage, NewsletterEditorPage } from "./pages/admin/WebsiteEditorPages.jsx";

/**
 * Hash routes (#/path). The website admin lives under /lpcadmin; the older
 * /admin paths are kept so existing bookmarks still work.
 */
export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="home" element={<HomePage />} />
        <Route path="plan-your-visit" element={<PlanVisitPage />} />
        <Route path="ministries" element={<MinistriesPage />} />
        <Route path="youth" element={<YouthPage />} />
        <Route path="branches" element={<BranchesPage />} />
        {/* The mother church's landing page is the home page. */}
        <Route path="branches/chadwell-heath" element={<HomePage />} />
        <Route path="branches/:slug" element={<BranchPage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="pastors" element={<PastorsPage />} />
        <Route path="pastors/:pastorId" element={<PastorProfilePage />} />
        <Route path="watch" element={<WatchPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="photo-credits" element={<PhotoCreditsPage />} />

        <Route path="volunteers" element={<VolunteersPage />} />
        <Route path="lpcadmin/volunteers" element={<VolunteersPage />} />

        <Route element={<RequireAdmin />}>
          {["lpcadmin", "admin", "admin/home-hero"].map((path) => (
            <Route key={path} path={path} element={<AdminDashboardPage />} />
          ))}
          <Route path="lpcadmin/users" element={<VolunteersPage usersPage />} />
          <Route path="lpcadmin/newsletter" element={<NewsletterEditorPage />} />
          <Route path="lpcadmin/header" element={<HeaderMessagePage />} />
          <Route path="lpcadmin/appearance" element={<AppearancePage />} />
          <Route path="lpcadmin/page-images" element={<PageImagesPage />} />
          {["lpcadmin", "admin"].flatMap((prefix) => [
            <Route key={`${prefix}-hero`} path={`${prefix}/hero/:heroKey`} element={<HeroEditorPage />} />,
            <Route key={`${prefix}-branches`} path={`${prefix}/branches`} element={<BranchAdminPage />} />,
            <Route key={`${prefix}-assets`} path={`${prefix}/assets`} element={<AssetLibraryPage />} />,
            <Route key={`${prefix}-pastors`} path={`${prefix}/pastors`} element={<PastorAdminPage />} />,
          ])}
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
