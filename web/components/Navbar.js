// Shared navigation bar for logged-in SkyGuard AI pages.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { DroneLogoIcon, getButtonClasses } from "@/components/ui";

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
    <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-md shadow-[0_6px_24px_rgba(31,26,23,0.06)]">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        {/* Brand logo with orange drone icon and signed-in user's name on mobile */}
        <div className="flex min-w-0 items-center justify-between gap-3">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2 text-lg font-extrabold tracking-tight text-text"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-primary">
              <DroneLogoIcon className="h-5 w-5" />
            </span>
            <span>
              SkyGuard <span className="text-primary">AI</span>
            </span>
          </Link>

          <span
            title={userName}
            className="truncate rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-muted sm:hidden"
          >
            {userName}
          </span>
        </div>

        {/* Navigation pill links, user name (desktop), and logout pill button */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-3">
          <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-2">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={getButtonClasses({
                    variant: isActive ? "primary" : "outline",
                    size: "sm",
                    className: "px-3.5 py-2 text-xs sm:text-sm",
                  })}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-2.5">
            <span
              title={userName}
              className="hidden max-w-[180px] truncate rounded-full border border-border bg-background px-3.5 py-1.5 text-xs font-semibold text-muted sm:inline-block"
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
