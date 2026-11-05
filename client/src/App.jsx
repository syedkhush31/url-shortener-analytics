import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Skeleton from "./components/Skeleton";
import Landing from "./pages/Landing";
import NotFound from "./pages/NotFound";

// Pages that use charts are loaded on demand
const Dashboard = lazy(() => import("./pages/Dashboard"));
const LinkDetails = lazy(() => import("./pages/LinkDetails"));

function PageFallback() {
  return (
    <main className="page">
      <Skeleton width={160} height={28} />
      <Skeleton height={110} style={{ marginTop: 24 }} />
      <Skeleton height={240} style={{ marginTop: 16 }} />
    </main>
  );
}

function App() {
  return (
    <div className="app-shell">
      <Navbar />

      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/links/:id" element={<LinkDetails />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default App;
