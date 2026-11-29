"use client";

import Button from "./Button";

export default function LogoutButton() {
  async function handleLogout() {
    try {
      const res = await fetch("/api/logout", { method: "POST" });

      if (res.ok) {
        // Full page load on purpose: it clears preserved form state (e.g. the password).
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.assign("/login");
        return;
      }
      console.error("Logout failed:", res.status);
    } catch (error) {
      console.error("Logout error:", error);
    }
  }

  return (
    <Button type="button" onClick={handleLogout}>
      Logout
    </Button>
  );
}
