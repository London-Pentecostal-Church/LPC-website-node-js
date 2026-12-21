import { HashRouter } from "react-router";
import SiteDataProvider from "./context/SiteDataProvider.jsx";
import { useSiteData } from "./hooks/useSiteData.js";
import AppRoutes from "./routes.jsx";

/** Waits for saved configuration before rendering pages that depend on it. */
function SiteGate() {
  const { status, error } = useSiteData();
  if (status === "loading") return null;
  if (status === "error")
    return (
      <section className="container" role="alert">
        <h1 className="section-title">The page could not be loaded.</h1>
        <p className="section-copy">{error}</p>
      </section>
    );
  return <AppRoutes />;
}

export default function App() {
  return (
    <SiteDataProvider>
      <HashRouter>
        <SiteGate />
      </HashRouter>
    </SiteDataProvider>
  );
}
