import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Home, Users, Calendar, DollarSign, User } from "lucide-react";

export function BottomNav() {
  const [location] = useLocation();

  const navItems = [
    { href: "/", icon: Home, label: "Inicio", testId: "button-nav-home" },
    { href: "/clientes", icon: Users, label: "Clientes", testId: "button-nav-clients" },
    { href: "/calendario", icon: Calendar, label: "Calendario", testId: "button-nav-calendar" },
    { href: "/finanzas", icon: DollarSign, label: "Finanzas", testId: "button-nav-finanzas" },
    { href: "/perfil", icon: User, label: "Perfil", testId: "button-nav-profile" },
  ];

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
