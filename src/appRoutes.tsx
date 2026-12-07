import type { RouteObject } from "react-router-dom";

import { RequireAuth } from "@/auth/RequireAuth";
import { Home } from "@/pages/Home";
import { Login } from "@/pages/Login";
import { Barbers } from "@/pages/Barbers";
import { NotFound } from "@/pages/NotFound";

// The app's only routes are /, /login, and /barbers. /barbers sits behind a
// client-only auth gate (RequireAuth) that redirects to /login when signed out.
export const appRoutes: RouteObject[] = [
  { path: "/", element: <Home /> },
  { path: "/login", element: <Login /> },
  {
    element: <RequireAuth />,
    children: [{ path: "/barbers", element: <Barbers /> }],
  },
  { path: "*", element: <NotFound /> },
];
