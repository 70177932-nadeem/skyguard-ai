// Client component button that logs the user out via the API and redirects home.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getButtonClasses } from "@/components/ui";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={loading}
      className={getButtonClasses({
        variant: "secondary",
        size: "sm",
        className:
          "w-full sm:w-auto px-4 py-2 text-xs sm:text-sm hover:border-primary/40 hover:bg-primary/5 hover:text-primary-dark",
      })}
    >
      {loading ? "Logging out..." : "Logout"}
    </button>
  );
}
