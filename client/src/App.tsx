import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import PrivacyPolicy from "./pages/PrivacyPolicy";
import TermsOfService from "./pages/TermsOfService";
import Subscribers from "./pages/Subscribers";
import Apps from "./pages/Apps";
import Pricing from "./pages/Pricing";
import Quote from "./pages/Quote";
import Unsubscribe from "./pages/Unsubscribe";
import Confirm from "./pages/Confirm";
import AdminCampaigns from "./pages/AdminCampaigns";
import AppDevelopment from "./pages/AppDevelopment";
import Invoice from "./pages/Invoice";
import AdminBilling from "./pages/AdminBilling";
import SiteEffects from "./components/fx/SiteEffects";
import CommandPalette from "./components/fx/CommandPalette";
import NotFound from "./pages/NotFound";
import { useRouteSeo } from "./lib/useSeo";
import { useVibePixel } from "./lib/useVibePixel";

const queryClient = new QueryClient();

// Everything inside a router. The browser wraps it in BrowserRouter (App below); the
// build's prerender wraps it in StaticRouter (entry-server.tsx).
export const AppRoutes = () => {
  useRouteSeo();
  useVibePixel();
  return (
    <>
      <SiteEffects />
      <CommandPalette />
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/apps" element={<Apps />} />
          <Route path="/pricing" element={<Pricing />} />
          <Route path="/web-app-landing" element={<AppDevelopment />} />
          <Route path="/quote" element={<Quote />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/confirm" element={<Confirm />} />
          <Route path="/invoice" element={<Invoice />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/terms-of-service" element={<TermsOfService />} />
          <Route path="/admin/subscribers" element={<Subscribers />} />
          <Route path="/admin/billing" element={<AdminBilling />} />
          <Route path="/admin/campaigns" element={<AdminCampaigns />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
    </>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
