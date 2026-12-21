import { Outlet } from "react-router";
import { useSiteData } from "../../hooks/useSiteData.js";
import AdminLoginPage from "../../pages/admin/AdminLoginPage.jsx";

/** Route guard: shows the admin sign-in page until the admin session is active. */
export default function RequireAdmin() {
  const { isAdmin } = useSiteData();
  return isAdmin ? <Outlet /> : <AdminLoginPage />;
}
