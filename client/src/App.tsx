import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/auth-context";
import { ProtectedRoute } from "@/components/protected-route";
import LoginPage from "@/pages/login";
import HomePage from "@/pages/home";
import AdminDashboard from "@/pages/admin-dashboard";
import ClientsPage from "@/pages/clients";
import ClientDetailPage from "@/pages/client-detail";
import CalendarPage from "@/pages/calendar";
import FinanzasPage from "@/pages/finanzas";
import RecursosPage from "@/pages/recursos";
import TherapistsPage from "@/pages/therapists";
import ProfilePage from "@/pages/profile";
import SettingsPage from "@/pages/settings";
import AcceptInvitationPage from "@/pages/accept-invitation";
import JoinCallPage from "@/pages/join-call";
import ResetPasswordRequestPage from "@/pages/reset-password-request";
import ResetPasswordPage from "@/pages/reset-password";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/login" component={LoginPage} />
      <Route path="/reset-password-request" component={ResetPasswordRequestPage} />
      <Route path="/reset-password/:token" component={ResetPasswordPage} />
      <Route path="/accept-invitation/:token" component={AcceptInvitationPage} />
      <Route path="/join/:roomId" component={JoinCallPage} />
      <Route path="/">
        <ProtectedRoute>
          <HomePage />
        </ProtectedRoute>
      </Route>
      <Route path="/admin">
        <ProtectedRoute>
          <AdminDashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/clientes">
        <ProtectedRoute>
          <ClientsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/clientes/:id">
        <ProtectedRoute>
          <ClientDetailPage />
        </ProtectedRoute>
      </Route>
      <Route path="/calendario">
        <ProtectedRoute>
          <CalendarPage />
        </ProtectedRoute>
      </Route>
      <Route path="/finanzas">
        <ProtectedRoute>
          <FinanzasPage />
        </ProtectedRoute>
      </Route>
      <Route path="/recursos">
        <ProtectedRoute>
          <RecursosPage />
        </ProtectedRoute>
      </Route>
      <Route path="/terapeutas">
        <ProtectedRoute>
          <TherapistsPage />
        </ProtectedRoute>
      </Route>
      <Route path="/perfil">
        <ProtectedRoute>
          <ProfilePage />
        </ProtectedRoute>
      </Route>
      <Route path="/configuracion">
        <ProtectedRoute>
          <SettingsPage />
        </ProtectedRoute>
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
