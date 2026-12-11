import type { RouteObject } from "react-router-dom";

import { RequireAuth } from "@/auth/RequireAuth";
import { RequireShop } from "@/auth/RequireShop";
import { Home } from "@/pages/Home";
import { Login } from "@/pages/Login";
import { Barbers } from "@/pages/Barbers";
import { ShopOnboarding } from "@/pages/ShopOnboarding";
import { ShopBookings } from "@/pages/ShopBookings";
import { NotFound } from "@/pages/NotFound";

// Public: / and /login. Behind the auth gate: /barbers (customer landing) and,
// behind an additional shop-role gate, /shop + /shop/bookings.
export const appRoutes: RouteObject[] = [
  { path: "/", element: <Home /> },
  { path: "/login", element: <Login /> },
  {
    element: <RequireAuth />,
    children: [
      { path: "/barbers", element: <Barbers /> },
      {
        element: <RequireShop />,
        children: [
          { path: "/shop", element: <ShopOnboarding /> },
          { path: "/shop/bookings", element: <ShopBookings /> },
        ],
      },
    ],
  },
  { path: "*", element: <NotFound /> },
];
