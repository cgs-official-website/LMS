import React, { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { GraduationCap, Menu, Search, X } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { getRoleRoute } from "../../routes/roleRoutes";

const NAV_LINKS = [
  { label: "Home", href: "/#home", hash: "#home" },
  { label: "Courses", href: "/#courses", hash: "#courses" },
  { label: "Our Services & Plans", to: "/services" },
  { label: "About Us", href: "/#about", hash: "#about" },
];

function Navbar({ forceSolid = false }) {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(forceSolid);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (forceSolid) {
      setScrolled(true);
      return;
    }
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [forceSolid]);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.hash]);

  const handleHashNavClick = (e, item) => {
    setMobileOpen(false);
    setSearchOpen(false);
    if (location.pathname === "/") {
      e.preventDefault();
      if (item.hash === "#home") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        const target = document.querySelector(item.hash);
        if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      if (location.hash !== item.hash) {
        navigate(`/${item.hash}`, { replace: true });
      }
    }
  };

  const handleRouteNavClick = (targetPath) => {
    setMobileOpen(false);
    setSearchOpen(false);
    if (location.pathname === targetPath) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    navigate(q ? `/courses?q=${encodeURIComponent(q)}` : "/courses");
  };

  return (
    <header className={`pub-nav ${scrolled ? "scrolled" : ""}`}>
      <div className="pub-nav-inner">
        <Link to="/" className="pub-logo" onClick={() => handleRouteNavClick("/")}>
          <span className="pub-logo-mark">
            <GraduationCap size={20} />
          </span>
          <span>
            Unified<span className="pub-logo-accent">LMS</span>
          </span>
        </Link>

        <nav className={`pub-links ${mobileOpen ? "mobile-open" : ""}`} aria-label="Main navigation">
          {NAV_LINKS.map((item) => {
            if (item.to) {
              const isRouteActive =
                location.pathname === item.to || location.pathname === "/our-services";
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  className={isRouteActive ? "active" : ""}
                  onClick={() => handleRouteNavClick(item.to)}
                >
                  {item.label}
                </Link>
              );
            }
            const isActive =
              (item.hash === "#home" && location.pathname === "/" && (!location.hash || location.hash === "#home")) ||
              (location.pathname === "/" && location.hash === item.hash) ||
              (item.hash === "#courses" && location.pathname === "/courses");
            return (
              <Link
                key={item.label}
                to={item.href}
                className={isActive ? "active" : ""}
                onClick={(e) => handleHashNavClick(e, item)}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="pub-nav-right">
          <button
            type="button"
            className="pub-icon-btn"
            aria-label="Search courses"
            onClick={() => setSearchOpen((prev) => !prev)}
          >
            <Search size={17} />
          </button>

          {isAuthenticated && user ? (
            <Link to={getRoleRoute(user.role)} className="pub-signup-btn">
              Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="pub-login-link">
                Login
              </Link>

              <Link to="/register" className="pub-signup-btn">
                Sign Up
              </Link>
            </>
          )}

          <button
            type="button"
            className="pub-icon-btn pub-mobile-toggle"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="pub-search-bar">
          <form className="pub-search-form" onSubmit={handleSearchSubmit}>
            <input
              type="search"
              autoFocus
              placeholder="Search published courses, topics, or instructors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button type="submit">Search</button>
          </form>
        </div>
      )}
    </header>
  );
}

export default Navbar;
