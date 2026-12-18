// Client component that pings /api/warmup once on mount to wake the AI service.
"use client";

import { useEffect, useRef } from "react";

export default function Warmup() {
  const triggeredRef = useRef(false);

  useEffect(() => {
    if (triggeredRef.current) return;
    triggeredRef.current = true;

    fetch("/api/warmup").catch(() => {});
  }, []);

  return null;
}
