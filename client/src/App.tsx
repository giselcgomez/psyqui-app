import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import HomePage from "@/pages/home";
import ClientsPage from "@/pages/clients";
import ClientDetailPage from "@/pages/client-detail";
import CalendarPage from "@/pages/calendar";
import FinanzasPage from "@/pages/finanzas";
import ProfilePage from "@/pages/profile";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/clientes" component={ClientsPage} />
      <Route path="/clientes/:id" component={ClientDetailPage} />
      <Route path="/calendario" component={CalendarPage} />
      <Route path="/finanzas" component={FinanzasPage} />
      <Route path="/perfil" component={ProfilePage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
