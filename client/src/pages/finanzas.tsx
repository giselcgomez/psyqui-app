import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DollarSign, TrendingUp, AlertCircle, CreditCard, Wallet, Calendar } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { PaymentDialog } from "@/components/payment-dialog";
import type { Appointment } from "@shared/schema";

interface FinancialStats {
  dailyRevenue: number;
  weeklyRevenue: number;
  monthlyRevenue: number;
  pendingPayments: number;
  totalCollected: number;
  paymentMethodBreakdown: {
    method: string;
    amount: number;
    count: number;
  }[];
}

export default function FinanzasPage() {
  const [paymentAppointment, setPaymentAppointment] = useState<Appointment | null>(null);
  
  const { data: appointments, isLoading } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });

  // Calculate financial stats
  const calculateFinancialStats = (): FinancialStats => {
    if (!appointments) {
      return {
        dailyRevenue: 0,
        weeklyRevenue: 0,
        monthlyRevenue: 0,
        pendingPayments: 0,
        totalCollected: 0,
        paymentMethodBreakdown: [],
      };
    }

    const today = new Date();
    const todayString = today.toISOString().split('T')[0];
    
    // Get week boundaries
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const startOfWeekString = startOfWeek.toISOString().split('T')[0];

    // Get month boundaries
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const startOfMonthString = startOfMonth.toISOString().split('T')[0];

    // Calculate daily revenue
    const dailyRevenue = appointments
      .filter(apt => apt.date === todayString && apt.paymentStatus === "Pagado")
      .reduce((sum, apt) => sum + (apt.amountPaid || 0), 0);

    // Calculate weekly revenue
    const weeklyRevenue = appointments
      .filter(apt => apt.date >= startOfWeekString && apt.paymentStatus === "Pagado")
      .reduce((sum, apt) => sum + (apt.amountPaid || 0), 0);

    // Calculate monthly revenue
    const monthlyRevenue = appointments
      .filter(apt => apt.date >= startOfMonthString && apt.paymentStatus === "Pagado")
      .reduce((sum, apt) => sum + (apt.amountPaid || 0), 0);

    // Calculate pending payments
    const pendingPayments = appointments
      .filter(apt => apt.paymentStatus === "Pendiente" || apt.paymentStatus === "Parcial")
      .reduce((sum, apt) => sum + ((apt.sessionPrice || 0) - (apt.amountPaid || 0)), 0);

    // Calculate total collected
    const totalCollected = appointments
      .filter(apt => apt.paymentStatus === "Pagado")
      .reduce((sum, apt) => sum + (apt.amountPaid || 0), 0);

    // Calculate payment method breakdown
    const methodMap = new Map<string, { amount: number; count: number }>();
    appointments
      .filter(apt => apt.paymentStatus === "Pagado" && apt.paymentMethod)
      .forEach(apt => {
        const method = apt.paymentMethod!;
        const existing = methodMap.get(method) || { amount: 0, count: 0 };
        methodMap.set(method, {
          amount: existing.amount + (apt.amountPaid || 0),
          count: existing.count + 1,
        });
      });

    const paymentMethodBreakdown = Array.from(methodMap.entries()).map(([method, data]) => ({
      method,
      amount: data.amount,
      count: data.count,
    }));

    return {
      dailyRevenue,
      weeklyRevenue,
      monthlyRevenue,
      pendingPayments,
      totalCollected,
      paymentMethodBreakdown,
    };
  };

  const stats = calculateFinancialStats();

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case "Efectivo":
        return <Wallet className="h-4 w-4" />;
      case "Transferencia":
      case "Tarjeta":
        return <CreditCard className="h-4 w-4" />;
      default:
        return <DollarSign className="h-4 w-4" />;
    }
  };

  // Get outstanding payments
  const outstandingPayments = appointments?.filter(
    apt => apt.paymentStatus === "Pendiente" || apt.paymentStatus === "Parcial"
  ) || [];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <h1 className="text-xl font-semibold text-white" data-testid="text-title">
          Finanzas
        </h1>
        <p className="text-sm text-white/90 mt-1">
          Gestión de pagos e ingresos
        </p>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6">
        {/* Revenue Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <Card className="rounded-xl shadow-sm p-4" data-testid="card-daily-revenue">
            <Calendar className="h-6 w-6 text-blue-600 dark:text-blue-400 mb-2" />
            <div className="text-2xl font-bold text-foreground" data-testid="text-daily-revenue">
              ${stats.dailyRevenue.toLocaleString('es-MX')} MXN
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Ingresos de Hoy
            </div>
          </Card>

          <Card className="rounded-xl shadow-sm p-4" data-testid="card-weekly-revenue">
            <TrendingUp className="h-6 w-6 text-green-600 dark:text-green-400 mb-2" />
            <div className="text-2xl font-bold text-foreground" data-testid="text-weekly-revenue">
              ${stats.weeklyRevenue.toLocaleString('es-MX')} MXN
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Ingresos Semanales
            </div>
          </Card>

          <Card className="rounded-xl shadow-sm p-4" data-testid="card-monthly-revenue">
            <DollarSign className="h-6 w-6 text-purple-600 dark:text-purple-400 mb-2" />
            <div className="text-2xl font-bold text-foreground" data-testid="text-monthly-revenue">
              ${stats.monthlyRevenue.toLocaleString('es-MX')} MXN
            </div>
            <div className="text-xs text-muted-foreground mt-1">
              Ingresos del Mes
            </div>
          </Card>
        </div>

        {/* Pending Payments Card */}
        {stats.pendingPayments > 0 && (
          <Card className="rounded-xl shadow-md mb-6 p-6" data-testid="card-pending-payments">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-foreground">Pagos Pendientes</h2>
              <Badge className="bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 rounded-full px-3">
                {outstandingPayments.length}
              </Badge>
            </div>

            <div className="mb-4 p-4 bg-amber-500/10 dark:bg-amber-500/20 rounded-lg">
              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                <AlertCircle className="h-5 w-5" />
                <span className="font-semibold">
                  ${stats.pendingPayments.toLocaleString('es-MX')} MXN por cobrar
                </span>
              </div>
            </div>

            <div className="space-y-3">
              {outstandingPayments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="bg-background rounded-lg p-4 hover-elevate active-elevate-2 cursor-pointer"
                  onDoubleClick={() => setPaymentAppointment(appointment)}
                  data-testid={`payment-pending-${appointment.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h3 className="font-semibold text-base text-foreground">
                        {appointment.clientName}
                      </h3>
                      <p className="text-sm text-muted-foreground mt-1">
                        {appointment.date} - {appointment.time}
                      </p>
                    </div>
                    <div className="text-right">
                      <Badge className={appointment.paymentStatus === "Parcial" ? "bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400" : "bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400"}>
                        {appointment.paymentStatus}
                      </Badge>
                      <p className="text-sm font-medium text-foreground mt-2">
                        ${((appointment.sessionPrice || 0) - (appointment.amountPaid || 0)).toLocaleString('es-MX')} MXN
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Payment Method Breakdown */}
        {stats.paymentMethodBreakdown.length > 0 && (
          <Card className="rounded-xl shadow-md p-6" data-testid="card-payment-methods">
            <h2 className="text-lg font-semibold text-foreground mb-4">Métodos de Pago</h2>
            <div className="space-y-3">
              {stats.paymentMethodBreakdown.map((item) => (
                <div
                  key={item.method}
                  className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
                  data-testid={`payment-method-${item.method}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      {getPaymentMethodIcon(item.method)}
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{item.method}</p>
                      <p className="text-sm text-muted-foreground">{item.count} pago{item.count > 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  <p className="text-lg font-semibold text-foreground">
                    ${item.amount.toLocaleString('es-MX')} MXN
                  </p>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>

      {/* Bottom Navigation */}
      <BottomNav />

      {/* Payment Dialog */}
      {paymentAppointment && (
        <PaymentDialog
          open={!!paymentAppointment}
          onOpenChange={(open) => !open && setPaymentAppointment(null)}
          appointment={paymentAppointment}
        />
      )}
    </div>
  );
}
