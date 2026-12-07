import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider, createBrowserRouter } from "react-router-dom";

import { Toaster } from "@/components/ui/sonner";
import { appRoutes } from "@/appRoutes";

// One client for the whole app (SPA, single browser session).
const queryClient = new QueryClient();

const router = createBrowserRouter(appRoutes);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
}
