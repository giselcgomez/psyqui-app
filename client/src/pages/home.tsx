import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Home, Users, User, Clock, CheckCircle2, AlertCircle, DollarSign, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Link } from "wouter";
import type { Appointment } from "@shared/schema";

interface DashboardStats {
  activeClients: number;
  weeklyAppointments: number;
  monthlyIncome: number;
}

export default function HomePage() {
  const { data: appointments, isLoading, error } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });

  const { data: statsData } = useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
  });

  const today = new Date();
  const greeting = "Buenos días";
  const doctorName = "Dr. García";
  const formattedDate = format(today, "EEEE, d 'de' MMMM", { locale: es });
  const capitalizedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  
  const todayString = today.toISOString().split('T')[0];

  const todayAppointments = appointments?.filter(apt => apt.date === todayString) || [];
  const appointmentCount = todayAppointments.length;

  const stats = [
    {
      label: "Clientes Activos",
      value: statsData?.activeClients?.toString() || "0",
      icon: Users,
      bgClass: "stat-card-blue",
      iconClass: "stat-icon-blue",
    },
    {
      label: "Citas Esta Semana",
      value: statsData?.weeklyAppointments?.toString() || "0",
      icon: Calendar,
      bgClass: "stat-card-green",
      iconClass: "stat-icon-green",
    },
    {
      label: "Ingresos del Mes",
      value: statsData?.monthlyIncome ? `$${statsData.monthlyIncome.toLocaleString('es-MX')} MXN` : "$0 MXN",
      icon: DollarSign,
      bgClass: "stat-card-purple",
      iconClass: "stat-icon-purple",
    },
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "Confirmada":
        return <CheckCircle2 className="h-3 w-3" />;
      case "Pendiente":
        return <AlertCircle className="h-3 w-3" />;
      case "Por Pagar":
        return <DollarSign className="h-3 w-3" />;
      default:
        return null;
    }
  };

  const getStatusClass = (status: string) => {
    switch (status) {
      case "Confirmada":
        return "status-confirmada";
      case "Pendiente":
        return "status-pendiente";
      case "Por Pagar":
        return "status-por-pagar";
      default:
        return "";
    }
  };

  const getSessionClass = (sessionType: string) => {
    switch (sessionType) {
      case "Primera Vez":
        return "session-primera-vez";
      case "Seguimiento":
        return "session-seguimiento";
      case "Evaluación":
        return "session-evaluacion";
      default:
        return "";
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header with gradient */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <h1 className="text-xl font-semibold text-white" data-testid="text-greeting">
          {greeting}, {doctorName}
        </h1>
        <p className="text-sm text-white/90 mt-1" data-testid="text-date">
          {capitalizedDate}
        </p>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6">
        {/* Today's Appointments Card */}
        <Card className="rounded-xl shadow-md mb-6 p-6" data-testid="card-appointments">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">Citas de Hoy</h2>
            <Badge className="bg-primary text-primary-foreground rounded-full px-3" data-testid="badge-appointment-count">
              {appointmentCount}
            </Badge>
          </div>

          {error ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-3" />
              <p className="text-destructive font-medium mb-1">Error al cargar las citas</p>
              <p className="text-muted-foreground text-sm">Por favor, intenta nuevamente más tarde</p>
            </div>
          ) : isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse">
                  <div className="h-16 bg-muted rounded-lg"></div>
                </div>
              ))}
            </div>
          ) : todayAppointments.length > 0 ? (
            <div className="space-y-3">
              {todayAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="bg-background rounded-lg p-4 hover-elevate active-elevate-2 cursor-pointer"
                  data-testid={`card-appointment-${appointment.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-base text-foreground" data-testid={`text-client-${appointment.id}`}>
                        {appointment.clientName}
                      </h3>
                      <div className="flex items-center gap-2 mt-2">
                        <Badge className={`text-xs px-2 py-1 ${getSessionClass(appointment.sessionType)}`}>
                          {appointment.sessionType}
                        </Badge>
                        <Badge className={`text-xs px-2 py-1 flex items-center gap-1 ${getStatusClass(appointment.status)}`}>
                          {getStatusIcon(appointment.status)}
                          {appointment.status}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-primary ml-4">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-medium" data-testid={`text-time-${appointment.id}`}>
                        {appointment.time}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">No hay citas programadas para hoy</p>
            </div>
          )}

          <Button
            variant="ghost"
            className="w-full mt-4 text-primary hover:text-primary"
            data-testid="button-view-calendar"
          >
            Ver Calendario Completo →
          </Button>
        </Card>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          {stats.map((stat, index) => (
            <Card
              key={index}
              className={`rounded-lg shadow-sm p-4 ${stat.bgClass}`}
              data-testid={`card-stat-${index}`}
            >
              <stat.icon className={`h-6 w-6 ${stat.iconClass} mb-2`} />
              <div className={`text-2xl font-bold ${stat.iconClass}`} data-testid={`text-stat-value-${index}`}>
                {stat.value}
              </div>
              <div className="text-xs text-muted-foreground mt-1" data-testid={`text-stat-label-${index}`}>
                {stat.label}
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-card border-t border-border shadow-lg" data-testid="nav-bottom">
        <div className="flex items-center justify-around py-2 pb-safe">
          <Link href="/">
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 text-primary toggle-elevate toggle-elevated"
              data-testid="button-nav-home"
            >
              <Home className="h-6 w-6" />
              <span className="text-xs font-medium">Inicio</span>
            </Button>
          </Link>
          <Link href="/clientes">
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 text-muted-foreground"
              data-testid="button-nav-clients"
            >
              <Users className="h-6 w-6" />
              <span className="text-xs font-medium">Clientes</span>
            </Button>
          </Link>
          <Link href="/calendario">
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 text-muted-foreground"
              data-testid="button-nav-calendar"
            >
              <Calendar className="h-6 w-6" />
              <span className="text-xs font-medium">Calendario</span>
            </Button>
          </Link>
          <Button
            variant="ghost"
            className="flex flex-col items-center gap-1 text-muted-foreground"
            data-testid="button-nav-profile"
          >
            <User className="h-6 w-6" />
            <span className="text-xs font-medium">Perfil</span>
          </Button>
        </div>
      </nav>
    </div>
  );
}
