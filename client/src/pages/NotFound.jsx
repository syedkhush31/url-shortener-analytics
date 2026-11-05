import { useEffect } from "react";
import { Link } from "react-router-dom";
import { BRAND } from "../config/brand";

function NotFound() {
  useEffect(() => {
    document.title = `Page not found · ${BRAND}`;
  }, []);

  return (
    <main className="page not-found">
      <span className="not-found-code">404</span>
      <h1>Page not found</h1>
      <p className="muted">The page you are looking for does not exist.</p>

      <Link to="/dashboard" className="btn btn-primary">
        Go to dashboard
      </Link>
    </main>
  );
}

export default NotFound;
