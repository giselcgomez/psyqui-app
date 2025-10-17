import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Users, UserCheck, Clock, TrendingUp, CreditCard } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";

type AdminStats = {
  totalTherapists: number;
  activeTherapists: number;
  pendingInvitations: number;
  trialTherapists: number;
  activeSubscriptions: number;
  tierBreakdown: {
    free: number;
    basic: number;
    pro: number;
    enterprise: number;
  };
};

const tierInfo = {
  free: { label: "Gratis", color: "text-gray-600" },
  basic: { label: "Básico", color: "text-blue-600" },
  pro: { label: "Profesional", color: "text-purple-600" },
  enterprise: { label: "Empresarial", color: "text-amber-600" },
};

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center pb-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Cargando estadísticas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container max-w-6xl mx-auto px-4 py-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">Panel de Administración</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Métricas empresariales y gestión de suscripciones
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card data-testid="card-total-therapists">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Terapeutas</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.totalTherapists || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Todos los terapeutas registrados
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-active-therapists">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Terapeutas Activos</CardTitle>
              <UserCheck className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeTherapists || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Cuentas activas y operativas
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-pending-invitations">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Invitaciones Pendientes</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.pendingInvitations || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Esperando aceptación
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-trial-therapists">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Período de Prueba</CardTitle>
              <TrendingUp className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.trialTherapists || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Terapeutas en prueba gratuita
              </p>
            </CardContent>
          </Card>

          <Card data-testid="card-active-subscriptions">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Suscripciones Activas</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats?.activeSubscriptions || 0}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Suscripciones de pago
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Distribución de Planes</CardTitle>
            <CardDescription>
              Desglose de terapeutas por nivel de suscripción
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {Object.entries(tierInfo).map(([tier, info]) => {
                const count = stats?.tierBreakdown[tier as keyof typeof stats.tierBreakdown] || 0;
                const percentage = stats?.totalTherapists
                  ? Math.round((count / stats.totalTherapists) * 100)
                  : 0;

                return (
                  <div key={tier} className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`text-sm font-medium ${info.color}`}>
                        {info.label}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-sm text-muted-foreground">{percentage}%</div>
                      <div className="text-sm font-medium w-8 text-right">{count}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800">
          <CardHeader>
            <CardTitle className="text-blue-900 dark:text-blue-100">
              Protección de Privacidad HIPAA
            </CardTitle>
            <CardDescription className="text-blue-700 dark:text-blue-300">
              Este panel solo muestra métricas empresariales agregadas
            </CardDescription>
          </CardHeader>
          <CardContent className="text-sm text-blue-800 dark:text-blue-200">
            Como super administrador, no tienes acceso a datos clínicos de pacientes, 
            citas individuales, o notas de sesión. Esta separación garantiza el cumplimiento 
            de HIPAA y protege la privacidad del paciente.
          </CardContent>
        </Card>
      </div>
      <BottomNav />
    </div>
  );
}
