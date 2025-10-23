import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Users, Calendar, DollarSign, User, UserCog, Library } from "lucide-react";
import { useAuth } from "@/contexts/auth-context";

export function BottomNav() {
  const [location] = useLocation();
  const { isSuperAdmin } = useAuth();

  // Super admin sees: Admin Dashboard, Therapists, Resources, Profile
  const adminNavItems = [
    { href: "/admin", icon: Home, label: "Dashboard", testId: "button-nav-admin", bgColor: "bg-primary" },
    { href: "/terapeutas", icon: UserCog, label: "Terapeutas", testId: "button-nav-therapists", bgColor: "bg-blue-500" },
    { href: "/recursos", icon: Library, label: "Recursos", testId: "button-nav-recursos-admin", bgColor: "bg-emerald-500" },
    { href: "/perfil", icon: User, label: "Perfil", testId: "button-nav-profile", bgColor: "bg-slate-500" },
  ];

  // Therapists see: Dashboard, Clients, Calendar, Resources, Finances, Profile
  const therapistNavItems = [
    { href: "/", icon: Home, label: "Inicio", testId: "button-nav-home", bgColor: "bg-primary" },
    { href: "/clientes", icon: Users, label: "Clientes", testId: "button-nav-clients", bgColor: "bg-blue-500" },
    { href: "/calendario", icon: Calendar, label: "Agenda", testId: "button-nav-calendar", bgColor: "bg-purple-500" },
    { href: "/recursos", icon: Library, label: "Recursos", testId: "button-nav-recursos", bgColor: "bg-emerald-500" },
    { href: "/finanzas", icon: DollarSign, label: "Finanzas", testId: "button-nav-finanzas", bgColor: "bg-orange-500" },
    { href: "/perfil", icon: User, label: "Perfil", testId: "button-nav-profile", bgColor: "bg-slate-500" },
  ];

  const navItems = isSuperAdmin ? adminNavItems : therapistNavItems;

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg z-50 px-2" data-testid="nav-bottom">
      <div className="flex items-center justify-around py-2 pb-safe">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <Button
                variant="ghost"
                className={`flex flex-col items-center gap-1 hover-elevate rounded-lg ${isActive ? 'bg-muted' : ''}`}
                data-testid={item.testId}
              >
                <div className={`rounded-lg p-2 ${isActive ? item.bgColor : ''} transition-colors`}>
                  <item.icon className={`h-5 w-5 ${isActive ? 'text-white' : 'text-muted-foreground'}`} />
                </div>
                <span className={`text-xs font-medium ${isActive ? 'text-foreground' : 'text-muted-foreground'}`}>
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
