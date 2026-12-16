// Shared navigation bar for logged-in SkyGuard AI pages.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";

export default function Navbar({ userName, userRole = "user" }) {
  const pathname = usePathname();
  const isAdmin = userRole === "admin";

  // Navigation links for the authenticated SkyGuard AI pages.
  const navLinks = [
    { href: "/dashboard", label: "Dashboard" },
    { href: "/drones", label: "My Drones" },
    { href: "/predict", label: "New Prediction" },
    { href: "/history", label: "History" },
    ...(isAdmin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="w-full border-b border-slate-800 bg-[#0d1b36]/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Brand title and signed-in user's name on mobile */}
        <div className="flex items-center justify-between gap-3 min-w-0">
          <span className="text-lg font-bold tracking-tight text-white shrink-0">
            SkyGuard <span className="text-cyan-400">AI</span>
          </span>
          <span
            title={userName}
            className="truncate rounded-full border border-slate-700 bg-[#071124] px-3 py-1 text-xs font-medium text-slate-300 sm:hidden"
          >
            {userName}
          </span>
        </div>

        {/* Navigation links, user name (desktop), and logout button */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-2">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={
                    isActive
                      ? "rounded-xl bg-cyan-400 px-3.5 py-2 text-sm font-semibold text-slate-950 transition"
                      : "rounded-xl border border-slate-700 bg-[#071124] px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:border-cyan-400/50 hover:text-white"
                  }
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3">
            <span
              title={userName}
              className="hidden max-w-[180px] truncate rounded-full border border-slate-700 bg-[#071124] px-3 py-1.5 text-xs font-medium text-slate-300 sm:inline-block"
            >
              {userName}
            </span>
            <LogoutButton />
          </div>
        </div>
      </div>
    </header>
  );
}
