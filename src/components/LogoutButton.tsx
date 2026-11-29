"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LogoutButton() {
  const router = useRouter();
  const [isPending, setIsPending] = useState(false);

  async function handleLogout() {
    if (isPending) return;
    setIsPending(true);
    try {
      await fetch("/api/auth/cikis", { method: "POST" });
    } catch {
      // Even if the request fails, leave the panel; the proxy re-checks the session.
    }
    router.replace("/giris");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={isPending}
      className="shrink-0 rounded-lg border border-navy-300/40 px-3 py-1.5 text-sm font-medium text-white hover:bg-navy-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-wait disabled:opacity-70"
    >
      {isPending ? "Çıkış yapılıyor…" : "Çıkış yap"}
    </button>
  );
}
