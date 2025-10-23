import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Users, Calendar, DollarSign, User, UserCog, Library } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

export function BottomNav() {
  const [location] = useLocation();
  const { isSuperAdmin } = useAuth();

  // Super admin sees: Admin Dashboard, Therapists, Resources, Profile
  const adminNavItems = [
    { href: "/admin", icon: Home, label: "Dashboard", testId: "button-nav-admin", activeColor: "text-primary" },
    { href: "/terapeutas", icon: UserCog, label: "Terapeutas", testId: "button-nav-therapists", activeColor: "text-blue-500" },
    { href: "/recursos", icon: Library, label: "Recursos", testId: "button-nav-recursos-admin", activeColor: "text-emerald-500" },
    { href: "/perfil", icon: User, label: "Perfil", testId: "button-nav-profile", activeColor: "text-slate-500" },
  ];

  // Therapists see: Dashboard, Clients, Calendar, Resources, Finances, Profile
  const therapistNavItems = [
    { href: "/", icon: Home, label: "Inicio", testId: "button-nav-home", activeColor: "text-primary" },
    { href: "/clientes", icon: Users, label: "Clientes", testId: "button-nav-clients", activeColor: "text-blue-500" },
    { href: "/calendario", icon: Calendar, label: "Agenda", testId: "button-nav-calendar", activeColor: "text-purple-500" },
    { href: "/recursos", icon: Library, label: "Recursos", testId: "button-nav-recursos", activeColor: "text-emerald-500" },
    { href: "/finanzas", icon: DollarSign, label: "Finanzas", testId: "button-nav-finanzas", activeColor: "text-orange-500" },
    { href: "/perfil", icon: User, label: "Perfil", testId: "button-nav-profile", activeColor: "text-slate-500" },
  ];

  const navItems = isSuperAdmin ? adminNavItems : therapistNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg z-50" data-testid="nav-bottom">
      <div className="flex items-center justify-around max-w-screen-sm mx-auto py-2 pb-safe px-1">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant="ghost"
                className="flex flex-col items-center gap-0.5 hover-elevate min-w-0 px-1 py-2"
                data-testid={item.testId}
              >
                <item.icon className={`h-6 w-6 transition-colors ${isActive ? item.activeColor : 'text-muted-foreground'}`} />
                <span className={`text-[10px] font-medium ${isActive ? 'text-foreground' : 'text-muted-foreground'} whitespace-nowrap`}>
                  {item.label}
                </span>
              </Button>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
