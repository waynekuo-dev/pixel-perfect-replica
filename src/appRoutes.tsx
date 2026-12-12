import type { RouteObject } from "react-router-dom";

import { RequireAuth } from "@/auth/RequireAuth";
import { RequireShop } from "@/auth/RequireShop";
import { RequireAdmin } from "@/auth/RequireAdmin";
import { Home } from "@/pages/Home";
import { Login } from "@/pages/Login";
import { Barbers } from "@/pages/Barbers";
import { BarberDetail } from "@/pages/BarberDetail";
import { MyBookings } from "@/pages/MyBookings";
import { BookingSuccess } from "@/pages/BookingSuccess";
import { ShopOnboarding } from "@/pages/ShopOnboarding";
import { ShopBookings } from "@/pages/ShopBookings";
import { ShopEarnings } from "@/pages/ShopEarnings";
import { AdminPayouts } from "@/pages/AdminPayouts";
import { NotFound } from "@/pages/NotFound";

// Public: /, /login, and the customer browse pages (/barbers, /barbers/:id — you
// only need to sign in to actually Book). Behind the auth gate: /bookings (my
// bookings) and, behind an additional shop-role gate, /shop + /shop/bookings.
export const appRoutes: RouteObject[] = [
  { path: "/", element: <Home /> },
  { path: "/login", element: <Login /> },
  { path: "/barbers", element: <Barbers /> },
  { path: "/barbers/:id", element: <BarberDetail /> },
  {
    element: <RequireAuth />,
    children: [
      { path: "/bookings", element: <MyBookings /> },
      { path: "/bookings/success", element: <BookingSuccess /> },
      {
        element: <RequireShop />,
        children: [
          { path: "/shop", element: <ShopOnboarding /> },
          { path: "/shop/bookings", element: <ShopBookings /> },
          { path: "/shop/earnings", element: <ShopEarnings /> },
        ],
      },
      {
        element: <RequireAdmin />,
        children: [{ path: "/admin/payouts", element: <AdminPayouts /> }],
      },
    ],
  },
  { path: "*", element: <NotFound /> },
];
