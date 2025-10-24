import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Calendar, Users, Clock, CheckCircle2, AlertCircle, DollarSign, FileText, AlertTriangle, Phone, Video, CreditCard, Settings, Library, X, CalendarClock, MoreVertical } from "lucide-react";
import { format, addDays, isAfter, isBefore, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { Link, useLocation } from "wouter";
import { BottomNav } from "@/components/bottom-nav";
import { SessionNotesDialog } from "@/components/session-notes-dialog";
import { PaymentDialog } from "@/components/payment-dialog";
import { VideoCallRoom } from "@/components/video-call-room";
import { RescheduleDialog } from "@/components/reschedule-dialog";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Appointment } from "@shared/schema";

interface StripeConfig {
  hasStripeConfigured: boolean;
  stripePublishableKey: string | null;
  stripeSecretKeyMasked: string | null;
}

interface DashboardStats {
  activeClients: number;
  weeklyAppointments: number;
  monthlyIncome: number;
}

export default function HomePage() {
  const [notesAppointment, setNotesAppointment] = useState<Appointment | null>(null);
  const [paymentAppointment, setPaymentAppointment] = useState<Appointment | null>(null);
  const [videoCallAppointment, setVideoCallAppointment] = useState<Appointment | null>(null);
  const [rescheduleAppointment, setRescheduleAppointment] = useState<Appointment | null>(null);
  const [cancelAppointment, setCancelAppointment] = useState<Appointment | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  // Delete appointment mutation
  const deleteAppointmentMutation = useMutation({
    mutationFn: async (appointmentId: string) => {
      return await apiRequest("DELETE", `/api/appointments/${appointmentId}`, {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Cita cancelada",
        description: "La cita ha sido cancelada exitosamente",
      });
      setCancelAppointment(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo cancelar la cita. Intenta nuevamente",
        variant: "destructive",
      });
    },
  });
  
  const { data: appointments, isLoading, error } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });

  const { data: statsData } = useQuery<DashboardStats>({
    queryKey: ["/api/stats"],
  });

  // Check if Stripe is configured
  const { data: stripeConfig } = useQuery<StripeConfig>({
    queryKey: ["/api/therapist/stripe-config"],
  });
  
  // Check if user has access to video calls and WhatsApp (Basic tier or higher)
  const hasVideoAccess = user?.subscriptionTier !== "free";
  const hasWhatsAppAccess = user?.subscriptionTier !== "free";

  const today = new Date();
  const greeting = "Buenos días";
  const doctorName = user?.fullName || "Terapeuta";
  const formattedDate = format(today, "EEEE, d 'de' MMMM", { locale: es });
  const capitalizedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);
  
  // Use local timezone for date comparison (not UTC)
  const todayString = format(today, 'yyyy-MM-dd');
  const next2Days = format(addDays(today, 2), 'yyyy-MM-dd');

  const todayAppointments = appointments?.filter(apt => apt.date === todayString) || [];
  const upcomingAppointments = appointments?.filter(apt => {
    const aptDate = apt.date;
    return aptDate > todayString && aptDate <= next2Days;
  }).sort((a, b) => {
    // Sort by date first, then by time
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.time.localeCompare(b.time);
  }) || [];
  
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

  const getLocationClass = (locationType: string) => {
    return locationType === "online" 
      ? "bg-blue-500/10 text-blue-600 border-blue-600 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-400" 
      : "bg-green-500/10 text-green-600 border-green-600 dark:bg-green-500/20 dark:text-green-400 dark:border-green-400";
  };

  const getPaymentStatusClass = (paymentStatus: string) => {
    switch (paymentStatus) {
      case "Pagado":
        return "bg-green-500/10 text-green-600 border-green-600 dark:bg-green-500/20 dark:text-green-400 dark:border-green-400";
      case "Pendiente":
        return "bg-amber-500/10 text-amber-600 border-amber-600 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-400";
      case "Parcial":
        return "bg-orange-500/10 text-orange-600 border-orange-600 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-400";
      default:
        return "";
    }
  };

  const getPaymentStatusIcon = (paymentStatus: string) => {
    switch (paymentStatus) {
      case "Pagado":
        return <CheckCircle2 className="h-3 w-3" />;
      case "Pendiente":
        return <AlertCircle className="h-3 w-3" />;
      case "Parcial":
        return <DollarSign className="h-3 w-3" />;
      default:
        return null;
    }
  };

  const getWhatsAppLink = (phone: string) => {
    // Remove any non-digit characters and format for Mexican numbers
    const cleanPhone = phone.replace(/\D/g, '');
    // Add Mexico country code (52) if not present
    const fullPhone = cleanPhone.length === 10 ? `52${cleanPhone}` : cleanPhone;
    return `https://wa.me/${fullPhone}`;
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
        {/* Stripe Configuration Warning */}
        {!stripeConfig?.hasStripeConfigured && (
          <Alert variant="default" className="mb-6 rounded-xl shadow-md" data-testid="alert-stripe-warning-home">
            <CreditCard className="h-4 w-4" />
            <AlertTitle>Configura Stripe para Recibir Pagos</AlertTitle>
            <AlertDescription className="mt-2">
              <p className="text-sm mb-3">
                Para generar links de pago y cobrar a tus pacientes, necesitas configurar tu cuenta de Stripe.
              </p>
              <Link href="/configuracion">
                <Button variant="outline" size="sm" data-testid="button-configure-stripe-home">
                  <Settings className="h-3 w-3 mr-1" />
                  Configurar Ahora
                </Button>
              </Link>
            </AlertDescription>
          </Alert>
        )}

        {/* Appointments Card with Tabs */}
        <Card className="rounded-xl shadow-md mb-6 p-6" data-testid="card-appointments">
          <Tabs defaultValue="today" className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-4">
              <TabsTrigger value="today" data-testid="tab-today">
                Citas de Hoy
                {todayAppointments.length > 0 && (
                  <Badge className="ml-2 bg-primary text-primary-foreground rounded-full px-2 py-0 text-xs">
                    {todayAppointments.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="upcoming" data-testid="tab-upcoming">
                Próximas Citas
                {upcomingAppointments.length > 0 && (
                  <Badge className="ml-2 bg-primary text-primary-foreground rounded-full px-2 py-0 text-xs">
                    {upcomingAppointments.length}
                  </Badge>
                )}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="today" className="mt-0"  data-testid="content-today">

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
            <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
              {todayAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="bg-background rounded-lg p-4 hover-elevate active-elevate-2 cursor-pointer"
                  data-testid={`card-appointment-${appointment.id}`}
                  onDoubleClick={() => {
                    if (appointment.clientId) {
                      setLocation(`/clientes/${appointment.clientId}`);
                    }
                  }}
                >
                  <div className="space-y-3">
                    {/* Line 1: Client name (left) + Tags (right) */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-lg text-foreground" data-testid={`text-client-${appointment.id}`}>
                        {appointment.clientName}
                      </h3>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Badge 
                          className={`text-xs px-3 py-1 rounded-full border border-opacity-40 flex items-center gap-1 ${getLocationClass(appointment.locationType || 'presencial')}`}
                          data-testid={`badge-location-${appointment.id}`}
                        >
                          {appointment.locationType === 'online' ? <Video className="h-3 w-3" /> : null}
                          {appointment.locationType === 'online' ? 'En Línea' : 'Presencial'}
                        </Badge>
                        <Badge 
                          className={`text-xs px-3 py-1 rounded-full border border-opacity-40 flex items-center gap-1 ${getPaymentStatusClass(appointment.paymentStatus || 'Pendiente')}`}
                          data-testid={`badge-payment-${appointment.id}`}
                        >
                          {getPaymentStatusIcon(appointment.paymentStatus || 'Pendiente')}
                          {appointment.paymentStatus || 'Pendiente'}
                        </Badge>
                      </div>
                    </div>

                    {/* Line 2: Time (bigger) + Session Type (plain text) */}
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1.5 text-foreground">
                        <Clock className="h-5 w-5" />
                        <span className="text-xl font-bold" data-testid={`text-time-${appointment.id}`}>
                          {appointment.time}
                        </span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        · {appointment.sessionType}
                      </span>
                    </div>

                    {/* Primary Action - Iniciar Cita (solo para citas online) */}
                    {appointment.locationType === 'online' && (
                      <Button
                        size="lg"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (!hasVideoAccess) {
                            toast({
                              title: "Función Premium",
                              description: "Las videollamadas están disponibles en el plan Básico ($299/mes) o superior.",
                              variant: "destructive",
                            });
                          } else {
                            setVideoCallAppointment(appointment);
                          }
                        }}
                        className="w-full"
                        data-testid={`button-video-${appointment.id}`}
                      >
                        <Video className="h-5 w-5 mr-2" />
                        Iniciar Cita
                      </Button>
                    )}

                    {/* Secondary Actions - WhatsApp, Pago, Menu */}
                    <div className="flex gap-2">
                      {appointment.clientPhone && (
                        <Button
                          variant="outline"
                          size="lg"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!hasWhatsAppAccess) {
                              toast({
                                title: "Función Premium",
                                description: "WhatsApp está disponible en el plan Básico ($299/mes) o superior.",
                                variant: "destructive",
                              });
                            } else if (appointment.clientPhone) {
                              window.open(getWhatsAppLink(appointment.clientPhone), '_blank');
                            }
                          }}
                          className={`flex-1 ${hasWhatsAppAccess ? "text-green-600 border-green-600/20" : "opacity-60"}`}
                          data-testid={`link-whatsapp-${appointment.id}`}
                        >
                          <Phone className="h-4 w-4 mr-2" />
                          WhatsApp
                        </Button>
                      )}
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPaymentAppointment(appointment);
                        }}
                        data-testid={`button-payment-${appointment.id}`}
                        className="flex-1 text-orange-600 border-orange-600/20"
                      >
                        <DollarSign className="h-4 w-4 mr-2" />
                        Pago
                      </Button>
                      
                      {/* Overflow Menu */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="lg"
                            onClick={(e) => e.stopPropagation()}
                            data-testid={`button-menu-${appointment.id}`}
                          >
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              // Store client info for resources page
                              sessionStorage.setItem('shareWithClient', JSON.stringify({
                                clientName: appointment.clientName,
                                clientPhone: appointment.clientPhone || '',
                                appointmentDate: format(new Date(appointment.date), "d 'de' MMMM", { locale: es }),
                                appointmentTime: appointment.time
                              }));
                              setLocation('/recursos');
                            }}
                            data-testid={`button-resources-${appointment.id}`}
                          >
                            <Library className="h-4 w-4 mr-2" />
                            Recursos
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setRescheduleAppointment(appointment);
                            }}
                            data-testid={`button-reschedule-${appointment.id}`}
                          >
                            <CalendarClock className="h-4 w-4 mr-2" />
                            Reprogramar
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setNotesAppointment(appointment);
                            }}
                            data-testid={`button-notes-${appointment.id}`}
                          >
                            <FileText className="h-4 w-4 mr-2" />
                            Ver Notas
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={(e) => {
                              e.stopPropagation();
                              setCancelAppointment(appointment);
                            }}
                            data-testid={`button-cancel-${appointment.id}`}
                            className="text-red-600 focus:text-red-600"
                          >
                            <X className="h-4 w-4 mr-2" />
                            Cancelar Cita
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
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
            </TabsContent>

            <TabsContent value="upcoming" className="mt-0" data-testid="content-upcoming">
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
              ) : upcomingAppointments.length > 0 ? (
                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                  {upcomingAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="bg-background rounded-lg p-4 hover-elevate active-elevate-2 cursor-pointer"
                      data-testid={`card-appointment-${appointment.id}`}
                      onDoubleClick={() => {
                        if (appointment.clientId) {
                          setLocation(`/clientes/${appointment.clientId}`);
                        }
                      }}
                    >
                      <div className="space-y-3">
                        {/* Line 1: Client name + Date (left), Tags (right) */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-lg text-foreground" data-testid={`text-client-${appointment.id}`}>
                              {appointment.clientName}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1">
                              {format(new Date(appointment.date), "EEEE, d 'de' MMMM", { locale: es })}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <Badge 
                              className={`text-xs px-3 py-1 rounded-full border border-opacity-40 flex items-center gap-1 ${getLocationClass(appointment.locationType || 'presencial')}`}
                              data-testid={`badge-location-${appointment.id}`}
                            >
                              {appointment.locationType === 'online' ? <Video className="h-3 w-3" /> : null}
                              {appointment.locationType === 'online' ? 'En Línea' : 'Presencial'}
                            </Badge>
                            <Badge 
                              className={`text-xs px-3 py-1 rounded-full border border-opacity-40 flex items-center gap-1 ${getPaymentStatusClass(appointment.paymentStatus || 'Pendiente')}`}
                              data-testid={`badge-payment-${appointment.id}`}
                            >
                              {getPaymentStatusIcon(appointment.paymentStatus || 'Pendiente')}
                              {appointment.paymentStatus || 'Pendiente'}
                            </Badge>
                          </div>
                        </div>

                        {/* Line 2: Time (bigger) + Session Type (plain text) */}
                        <div className="flex items-center gap-2">
                          <div className="flex items-center gap-1.5 text-foreground">
                            <Clock className="h-5 w-5" />
                            <span className="text-xl font-bold" data-testid={`text-time-${appointment.id}`}>
                              {appointment.time}
                            </span>
                          </div>
                          <span className="text-sm text-muted-foreground">
                            · {appointment.sessionType}
                          </span>
                        </div>

                        {/* Secondary Actions - WhatsApp, Pago, Menu */}
                        <div className="flex gap-2">
                          {appointment.clientPhone && (
                            <Button
                              variant="outline"
                              size="lg"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (!hasWhatsAppAccess) {
                                  toast({
                                    title: "Función Premium",
                                    description: "WhatsApp está disponible en el plan Básico ($299/mes) o superior.",
                                    variant: "destructive",
                                  });
                                } else if (appointment.clientPhone) {
                                  window.open(getWhatsAppLink(appointment.clientPhone), '_blank');
                                }
                              }}
                              className={`flex-1 ${hasWhatsAppAccess ? "text-green-600 border-green-600/20" : "opacity-60"}`}
                              data-testid={`link-whatsapp-${appointment.id}`}
                            >
                              <Phone className="h-4 w-4 mr-2" />
                              WhatsApp
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="lg"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPaymentAppointment(appointment);
                            }}
                            data-testid={`button-payment-${appointment.id}`}
                            className="flex-1 text-orange-600 border-orange-600/20"
                          >
                            <DollarSign className="h-4 w-4 mr-2" />
                            Pago
                          </Button>
                          
                          {/* Overflow Menu */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="outline"
                                size="lg"
                                onClick={(e) => e.stopPropagation()}
                                data-testid={`button-menu-${appointment.id}`}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  // Store client info for resources page
                                  sessionStorage.setItem('shareWithClient', JSON.stringify({
                                    clientName: appointment.clientName,
                                    clientPhone: appointment.clientPhone || '',
                                    appointmentDate: format(new Date(appointment.date), "d 'de' MMMM", { locale: es }),
                                    appointmentTime: appointment.time
                                  }));
                                  setLocation('/recursos');
                                }}
                                data-testid={`button-resources-${appointment.id}`}
                              >
                                <Library className="h-4 w-4 mr-2" />
                                Recursos
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setRescheduleAppointment(appointment);
                                }}
                                data-testid={`button-reschedule-${appointment.id}`}
                              >
                                <CalendarClock className="h-4 w-4 mr-2" />
                                Reprogramar
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setNotesAppointment(appointment);
                                }}
                                data-testid={`button-notes-${appointment.id}`}
                              >
                                <FileText className="h-4 w-4 mr-2" />
                                Ver Notas
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCancelAppointment(appointment);
                                }}
                                data-testid={`button-cancel-${appointment.id}`}
                                className="text-red-600 focus:text-red-600"
                              >
                                <X className="h-4 w-4 mr-2" />
                                Cancelar Cita
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground">No hay próximas citas en los próximos 2 días</p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <Link href="/calendario">
            <Button
              variant="ghost"
              className="w-full mt-4 text-primary hover:text-primary"
              data-testid="button-view-calendar"
            >
              Ver Calendario Completo →
            </Button>
          </Link>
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

      {/* Session Notes Dialog */}
      {notesAppointment && (
        <SessionNotesDialog
          open={!!notesAppointment}
          onOpenChange={(open) => !open && setNotesAppointment(null)}
          appointmentId={notesAppointment.id}
          clientId={notesAppointment.clientId || ""}
          clientName={notesAppointment.clientName}
        />
      )}

      {/* Payment Dialog */}
      {paymentAppointment && (
        <PaymentDialog
          open={!!paymentAppointment}
          onOpenChange={(open) => !open && setPaymentAppointment(null)}
          appointment={paymentAppointment}
        />
      )}

      {/* Video Call Room */}
      {videoCallAppointment && (
        <VideoCallRoom
          open={!!videoCallAppointment}
          onOpenChange={(open) => !open && setVideoCallAppointment(null)}
          appointmentId={videoCallAppointment.id}
          clientName={videoCallAppointment.clientName}
          clientPhone={videoCallAppointment.clientPhone || undefined}
        />
      )}

      {/* Reschedule Dialog */}
      {rescheduleAppointment && (
        <RescheduleDialog
          open={!!rescheduleAppointment}
          onOpenChange={(open) => !open && setRescheduleAppointment(null)}
          appointment={rescheduleAppointment}
        />
      )}

      {/* Cancel Appointment Dialog */}
      <AlertDialog open={!!cancelAppointment} onOpenChange={(open) => !open && setCancelAppointment(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Cancelar cita?</AlertDialogTitle>
            <AlertDialogDescription>
              Estás a punto de cancelar la cita con <strong>{cancelAppointment?.clientName}</strong> el{" "}
              {cancelAppointment && format(new Date(cancelAppointment.date + 'T00:00:00'), "d 'de' MMMM", { locale: es })} a las {cancelAppointment?.time}.
              <br /><br />
              Esta acción no se puede deshacer y se eliminará la cita permanentemente.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-appointment-cancel">
              No, mantener cita
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelAppointment && deleteAppointmentMutation.mutate(cancelAppointment.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-cancel-appointment-confirm"
            >
              {deleteAppointmentMutation.isPending ? "Cancelando..." : "Sí, cancelar cita"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
