import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { User, Settings, LogOut, Bell, Lock, HelpCircle, CreditCard } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { useAuth } from "@/contexts/auth-context";
import { Link } from "wouter";

export default function ProfilePage() {
  const { user, logout } = useAuth();
  const doctorName = user?.fullName || "Usuario";
  const email = user?.email || "Sin email";

  const settingsOptions = [
    { icon: CreditCard, label: "Configuración de Stripe", testId: "button-stripe-settings", href: "/configuracion" },
    { icon: User, label: "Información Personal", testId: "button-personal-info", href: "#" },
    { icon: Bell, label: "Notificaciones", testId: "button-notifications", href: "#" },
    { icon: Lock, label: "Privacidad y Seguridad", testId: "button-privacy", href: "#" },
    { icon: HelpCircle, label: "Ayuda y Soporte", testId: "button-help", href: "#" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <h1 className="text-xl font-semibold text-white" data-testid="text-page-title">
          Mi Perfil
        </h1>
        <p className="text-sm text-white/90 mt-1" data-testid="text-page-subtitle">
          Configuración y preferencias
        </p>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6">
        {/* Profile Card */}
        <Card className="rounded-xl shadow-md p-6 mb-6" data-testid="card-profile">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-foreground" data-testid="text-doctor-name">
                {doctorName}
              </h2>
              <p className="text-sm text-muted-foreground" data-testid="text-email">
                {email}
              </p>
            </div>
          </div>
        </Card>

        {/* Settings Options */}
        <Card className="rounded-xl shadow-md p-4 mb-6" data-testid="card-settings">
          <h3 className="text-md font-semibold text-foreground px-2 mb-3">Configuración</h3>
          <div className="space-y-2">
            {settingsOptions.map((option, index) => (
              option.href && option.href !== "#" ? (
                <Link key={index} href={option.href}>
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-3 h-12"
                    data-testid={option.testId}
                  >
                    <option.icon className="h-5 w-5 text-muted-foreground" />
                    <span className="text-foreground">{option.label}</span>
                  </Button>
                </Link>
              ) : (
                <Button
                  key={index}
                  variant="ghost"
                  className="w-full justify-start gap-3 h-12"
                  data-testid={option.testId}
                >
                  <option.icon className="h-5 w-5 text-muted-foreground" />
                  <span className="text-foreground">{option.label}</span>
                </Button>
              )
            ))}
          </div>
        </Card>

        {/* Logout Button */}
        <Card className="rounded-xl shadow-md p-4" data-testid="card-logout">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 h-12 text-destructive hover:text-destructive"
            onClick={logout}
            data-testid="button-logout"
          >
            <LogOut className="h-5 w-5" />
            <span>Cerrar Sesión</span>
          </Button>
        </Card>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
