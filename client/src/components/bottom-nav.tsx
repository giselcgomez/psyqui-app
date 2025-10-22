import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Users, Calendar, DollarSign, User, UserCog, Library } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

export function BottomNav() {
  const [location] = useLocation();
  const { isSuperAdmin } = useAuth();

  // Super admin sees: Admin Dashboard, Therapists, Resources, Profile
  const adminNavItems = [
    { href: "/admin", icon: Home, label: "Dashboard", testId: "button-nav-admin" },
    { href: "/terapeutas", icon: UserCog, label: "Terapeutas", testId: "button-nav-therapists" },
    { href: "/recursos", icon: Library, label: "Recursos", testId: "button-nav-recursos-admin" },
    { href: "/perfil", icon: User, label: "Perfil", testId: "button-nav-profile" },
  ];

  // Therapists see: Dashboard, Clients, Calendar, Resources, Finances, Profile
  const therapistNavItems = [
    { href: "/", icon: Home, label: "Inicio", testId: "button-nav-home" },
    { href: "/clientes", icon: Users, label: "Clientes", testId: "button-nav-clients" },
    { href: "/calendario", icon: Calendar, label: "Agenda", testId: "button-nav-calendar" },
    { href: "/recursos", icon: Library, label: "Recursos", testId: "button-nav-recursos" },
    { href: "/finanzas", icon: DollarSign, label: "Finanzas", testId: "button-nav-finanzas" },
    { href: "/perfil", icon: User, label: "Perfil", testId: "button-nav-profile" },
  ];

  const navItems = isSuperAdmin ? adminNavItems : therapistNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg z-50" data-testid="nav-bottom">
      <div className="flex items-center justify-around py-2 pb-safe">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant="ghost"
                className={`flex flex-col items-center gap-1 ${
                  isActive 
                    ? "text-primary toggle-elevate toggle-elevated" 
                    : "text-muted-foreground"
                }`}
                data-testid={item.testId}
              >
                <item.icon className="h-6 w-6" />
                <span className="text-xs font-medium">{item.label}</span>
              </Button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
