import { matchRoutes } from "react-router-dom";
import { describe, expect, it } from "vitest";

import { appRoutes } from "@/appRoutes";

// Deep links must resolve client-side to a real page, not the catch-all 404.
// This mirrors the SPA-fallback guarantee (vercel.json rewrites every path to
// index.html, then React Router matches on the client).
describe("App routing", () => {
  it.each([
    "/",
    "/login",
    "/barbers",
    "/barbers/abc123",
    "/bookings",
    "/bookings/success",
    "/shop/earnings",
    "/admin/payouts",
  ])(
    "matches %s to a real page instead of the catch-all",
    (pathname) => {
      const matches = matchRoutes(appRoutes, pathname);
      expect(matches).not.toBeNull();
      const leaf = matches!.at(-1)!;
      expect(leaf.route.path).not.toBe("*");
    },
  );

  it("falls back to the catch-all for an unknown path", () => {
    const matches = matchRoutes(appRoutes, "/does-not-exist");
    expect(matches).not.toBeNull();
    expect(matches!.at(-1)!.route.path).toBe("*");
  });
});
