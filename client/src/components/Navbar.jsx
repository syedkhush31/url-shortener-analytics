import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { FiMenu, FiX, FiPlus } from "react-icons/fi";
import { BRAND } from "../config/brand";

function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand" onClick={() => setOpen(false)}>
          <span className="brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
              <path d="M3 7h4c6 0 4 10 10 10" />
              <circle cx="19" cy="17" r="2" />
            </svg>
          </span>
          {BRAND}
        </Link>

        <nav className={`nav-links ${open ? "open" : ""}`}>
          <NavLink to="/dashboard" onClick={() => setOpen(false)}>
            Dashboard
          </NavLink>

          <Link
            to="/"
            className="btn btn-primary btn-sm nav-cta"
            onClick={() => setOpen(false)}
          >
            <FiPlus size={16} />
            Shorten a link
          </Link>
        </nav>

        <button
          type="button"
          className="icon-btn nav-toggle"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <FiX size={20} /> : <FiMenu size={20} />}
        </button>
      </div>
    </header>
  );
}

export default Navbar;
