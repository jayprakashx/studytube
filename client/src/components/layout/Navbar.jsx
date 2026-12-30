import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Play,
  Search,
  LogOut,
  User,
  LayoutDashboard,
  Shield,
  Menu,
  Sun,
  Moon,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";
import { useUI } from "../../context/UIContext";

export default function Navbar() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const { toggleSidebar } = useUI();
  const navigate = useNavigate();

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border-color)] bg-[var(--bg-primary)]/95 backdrop-blur">
      <div className="flex h-14 items-center justify-between gap-4 px-4">
        {/* Left: Sidebar Toggle + Logo */}
        <div className="flex shrink-0 items-center gap-3">
          <button
            type="button"
            onClick={toggleSidebar}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)]"
            aria-label="Toggle sidebar"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Link
            to="/"
            className="flex items-center gap-1.5 text-lg font-bold tracking-tight text-[var(--text-primary)]"
          >
            <span className="flex h-6 w-8 items-center justify-center rounded-md bg-[#ff0000] text-white">
              <Play className="h-3.5 w-3.5 fill-white" />
            </span>
            <span>StudyTube</span>
          </Link>
        </div>

        {/* Center: Search Bar */}
        <form onSubmit={handleSearch} className="hidden max-w-xl flex-1 md:flex">
          <div className="flex w-full overflow-hidden rounded-full border border-[var(--border-color)] bg-[var(--bg-input)] focus-within:border-[#1c62b9]">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent px-4 py-2 text-sm text-[var(--text-primary)] placeholder-[var(--text-secondary)] focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search"
              className="flex items-center justify-center border-l border-[var(--border-color)] bg-[var(--bg-secondary)] px-5 text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
            >
              <Search className="h-4 w-4" />
            </button>
          </div>
        </form>

        {/* Right: Theme Toggle + User Actions */}
        <nav className="flex shrink-0 items-center gap-2 text-sm">
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? "Switch to White theme" : "Switch to Dark theme"}
            aria-label="Toggle dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[var(--bg-secondary)] text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {user ? (
            <>
              {user.role === "ADMIN" && (
                <Link
                  to="/admin"
                  className="flex items-center gap-1.5 rounded-full bg-[var(--bg-secondary)] px-3 py-1.5 font-medium text-amber-500 transition hover:bg-[var(--bg-hover)]"
                >
                  <Shield className="h-4 w-4" />
                  <span className="hidden sm:inline">Admin</span>
                </Link>
              )}
              <Link
                to="/dashboard"
                className="flex items-center gap-1.5 rounded-full bg-[var(--bg-secondary)] px-3 py-1.5 font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-hover)]"
              >
                <LayoutDashboard className="h-4 w-4" />
                <span className="hidden sm:inline">Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1.5 rounded-full border border-[var(--border-color)] px-3 py-1.5 font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-secondary)] hover:text-red-500"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="flex items-center gap-1.5 rounded-full border border-[var(--border-color)] px-3.5 py-1.5 font-medium text-[#3ea6ff] transition hover:bg-[var(--bg-secondary)]"
              >
                <User className="h-4 w-4" />
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[var(--chip-active-bg)] px-4 py-1.5 font-medium text-[var(--chip-active-text)] transition hover:opacity-90"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}