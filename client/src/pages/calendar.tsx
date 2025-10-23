import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon, FileText, Phone, Video, Users, DollarSign, CreditCard, Banknote, Gift, Library, CalendarClock, MoreVertical, X, CheckCircle2, Clock as ClockIcon, MapPin } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useState } from "react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth, isSameDay, addMonths, subMonths, isToday, startOfWeek, endOfWeek, addWeeks, subWeeks, addDays, subDays, startOfDay, endOfDay } from "date-fns";
import { es } from "date-fns/locale";
import { NewAppointmentDialog } from "@/components/new-appointment-dialog";
import { SessionNotesDialog } from "@/components/session-notes-dialog";
import { PaymentDialog } from "@/components/payment-dialog";
import { RescheduleDialog } from "@/components/reschedule-dialog";
import { VideoCallRoom } from "@/components/video-call-room";
import { BottomNav } from "@/components/bottom-nav";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Link } from "wouter";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import type { Appointment } from "@shared/schema";

type CalendarView = "month" | "week" | "day";

export default function CalendarPage() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [calendarView, setCalendarView] = useState<CalendarView>("week"); // Default to week view
  const [notesAppointment, setNotesAppointment] = useState<Appointment | null>(null);
  const [paymentAppointment, setPaymentAppointment] = useState<Appointment | null>(null);
  const [videoCallAppointment, setVideoCallAppointment] = useState<Appointment | null>(null);
  const [rescheduleAppointment, setRescheduleAppointment] = useState<Appointment | null>(null);
  const [cancelAppointment, setCancelAppointment] = useState<Appointment | null>(null);
  const [selectedDayAppointments, setSelectedDayAppointments] = useState<{ date: Date; appointments: Appointment[] } | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: appointments, isLoading } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });
  
  // Check if user has access to video calls and WhatsApp (Basic tier or higher)
  const hasVideoAccess = user?.subscriptionTier !== "free";
  const hasWhatsAppAccess = user?.subscriptionTier !== "free";

  const monthStart = startOfMonth(currentDate);
  const monthEnd = endOfMonth(currentDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get the day of week for the first day (0 = Sunday, 1 = Monday, etc.)
  const firstDayOfWeek = monthStart.getDay();
  
  // Create padding days for the start of the month
  const paddingDays = Array(firstDayOfWeek).fill(null);

  const getAppointmentsForDay = (date: Date) => {
    const dateString = format(date, "yyyy-MM-dd");
    const dayAppointments = appointments?.filter(apt => apt.date === dateString) || [];
    // Sort by time (AM to PM)
    return dayAppointments.sort((a, b) => {
      const timeA = a.time.split(':').map(Number);
      const timeB = b.time.split(':').map(Number);
      return (timeA[0] * 60 + timeA[1]) - (timeB[0] * 60 + timeB[1]);
    });
  };

  // Helper function to convert time to minutes from midnight
  const timeToMinutes = (time: string) => {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  };

  // Helper function to calculate appointment block position and height
  const getAppointmentBlockStyle = (time: string, duration: number) => {
    const startMinutes = timeToMinutes(time);
    const startHour = 8; // 8 AM
    const minutesFromStart = startMinutes - (startHour * 60);
    const pixelsPerMinute = 1; // 1 pixel per minute (60px per hour) - more compact
    
    return {
      top: minutesFromStart * pixelsPerMinute,
      height: duration * pixelsPerMinute,
    };
  };

  // Get appointment block color based on status
  const getAppointmentBlockColor = (status: string) => {
    switch (status) {
      case "Confirmada":
        return "bg-blue-500/20 border-blue-500 text-blue-700 dark:bg-blue-500/30 dark:text-blue-300";
      case "Pendiente":
        return "bg-amber-500/20 border-amber-500 text-amber-700 dark:bg-amber-500/30 dark:text-amber-300";
      case "Por Pagar":
        return "bg-orange-500/20 border-orange-500 text-orange-700 dark:bg-orange-500/30 dark:text-orange-300";
      case "Cancelada":
        return "bg-red-500/20 border-red-500 text-red-700 dark:bg-red-500/30 dark:text-red-300";
      default:
        return "bg-muted border-border";
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Confirmada":
        return "bg-green-500";
      case "Pendiente":
        return "bg-amber-500";
      case "Por Pagar":
        return "bg-orange-500";
      default:
        return "bg-muted";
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
        return "bg-gray-500/10 text-gray-600 border-gray-600 dark:bg-gray-500/20 dark:text-gray-400 dark:border-gray-400";
    }
  };

  const getPaymentStatusIcon = (paymentStatus: string) => {
    switch (paymentStatus) {
      case "Pagado":
        return <CheckCircle2 className="h-3 w-3" />;
      case "Pendiente":
        return <ClockIcon className="h-3 w-3" />;
      case "Por Pagar":
        return <X className="h-3 w-3" />;
      default:
        return <DollarSign className="h-3 w-3" />;
    }
  };

  const getWhatsAppLink = (phone: string) => {
    // Remove any non-digit characters and format for Mexican numbers
    const cleanPhone = phone.replace(/\D/g, '');
    // Add Mexico country code (52) if not present
    const fullPhone = cleanPhone.length === 10 ? `52${cleanPhone}` : cleanPhone;
    return `https://wa.me/${fullPhone}`;
  };

  const handlePrevious = () => {
    if (calendarView === "month") {
      setCurrentDate(subMonths(currentDate, 1));
    } else if (calendarView === "week") {
      setCurrentDate(subWeeks(currentDate, 1));
    } else {
      setCurrentDate(subDays(currentDate, 1));
    }
  };

  const handleNext = () => {
    if (calendarView === "month") {
      setCurrentDate(addMonths(currentDate, 1));
    } else if (calendarView === "week") {
      setCurrentDate(addWeeks(currentDate, 1));
    } else {
      setCurrentDate(addDays(currentDate, 1));
    }
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  // Get date range title based on view
  const getDateRangeTitle = () => {
    if (calendarView === "month") {
      return format(currentDate, "MMMM yyyy", { locale: es }).charAt(0).toUpperCase() + 
             format(currentDate, "MMMM yyyy", { locale: es }).slice(1);
    } else if (calendarView === "week") {
      const weekStart = startOfWeek(currentDate);
      const weekEnd = endOfWeek(currentDate);
      return `${format(weekStart, "d MMM", { locale: es })} - ${format(weekEnd, "d MMM yyyy", { locale: es })}`;
    } else {
      return format(currentDate, "EEEE, d 'de' MMMM yyyy", { locale: es }).charAt(0).toUpperCase() +
             format(currentDate, "EEEE, d 'de' MMMM yyyy", { locale: es }).slice(1);
    }
  };

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/appointments/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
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

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <h1 className="text-xl font-semibold text-white" data-testid="text-page-title">
          Calendario
        </h1>
        <p className="text-sm text-white/90 mt-1">
          {format(currentDate, "MMMM yyyy", { locale: es }).charAt(0).toUpperCase() + 
           format(currentDate, "MMMM yyyy", { locale: es }).slice(1)}
        </p>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6">
        {/* Controls - Compact Navigation Bar */}
        <Card className="rounded-xl shadow-md mb-4 p-3" data-testid="card-controls">
          {/* Top Row: Navigation + Nueva Cita */}
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handlePrevious}
                data-testid="button-prev"
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <Button 
                variant="outline" 
                size="icon" 
                onClick={handleNext}
                data-testid="button-next"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <NewAppointmentDialog defaultDate={currentDate}>
              <Button 
                size="sm"
                data-testid="button-new-appointment"
              >
                <Plus className="h-4 w-4 mr-1" />
                Nueva Cita
              </Button>
            </NewAppointmentDialog>
          </div>

          {/* Bottom Row: View Selector */}
          <Tabs value={calendarView} onValueChange={(value) => setCalendarView(value as CalendarView)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="month" data-testid="tab-month">Mes</TabsTrigger>
              <TabsTrigger value="week" data-testid="tab-week">Semana</TabsTrigger>
              <TabsTrigger value="day" data-testid="tab-day">Día</TabsTrigger>
            </TabsList>
          </Tabs>
        </Card>

        {/* Calendar Views */}
        <Card className="rounded-xl shadow-md p-4" data-testid="card-calendar">
          {/* MONTH VIEW */}
          {calendarView === "month" && (
            <>
              {/* Weekday Headers */}
              <div className="grid grid-cols-7 gap-1 mb-2">
                {["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"].map((day) => (
                  <div key={day} className="text-center text-xs font-semibold text-muted-foreground py-2">
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar Days */}
              <div className="grid grid-cols-7 gap-1">
            {/* Padding days */}
            {paddingDays.map((_, index) => (
              <div key={`padding-${index}`} className="aspect-square" />
            ))}

            {/* Actual days */}
            {daysInMonth.map((date) => {
              const dayAppointments = getAppointmentsForDay(date);
              const isCurrentDay = isToday(date);
              const isSelectedDay = isSameDay(date, currentDate);
              
              return (
                <div
                  key={date.toISOString()}
                  onClick={() => {
                    if (dayAppointments.length > 0) {
                      setSelectedDayAppointments({ date, appointments: dayAppointments });
                    }
                  }}
                  className={`
                    aspect-square rounded-lg p-1 ${dayAppointments.length > 0 ? 'cursor-pointer' : ''}
                    ${isCurrentDay ? "bg-primary/10 border-2 border-primary" : isSelectedDay ? "bg-muted border-2 border-muted-foreground/20" : "bg-background"}
                    ${dayAppointments.length > 0 ? 'hover-elevate active-elevate-2' : ''}
                  `}
                  data-testid={`day-${format(date, "yyyy-MM-dd")}`}
                >
                  <div className={`
                    text-xs font-medium mb-1
                    ${isCurrentDay ? "text-primary" : "text-foreground"}
                  `}>
                    {format(date, "d")}
                  </div>
                  
                  {isLoading ? (
                    <div className="space-y-1">
                      <div className="h-5 w-full bg-muted rounded animate-pulse" />
                    </div>
                  ) : (
                    <div className="space-y-1">
                      {dayAppointments.slice(0, 3).map((apt) => (
                        <div
                          key={apt.id}
                          className={`text-[10px] px-1 py-0.5 rounded truncate ${
                            apt.status === "Confirmada" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                            apt.status === "Pendiente" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                            "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400"
                          }`}
                          title={`${apt.time} - ${apt.clientName}`}
                        >
                          {apt.time} {apt.clientName}
                        </div>
                      ))}
                      {dayAppointments.length > 3 && (
                        <div className="text-[10px] text-muted-foreground text-center font-medium">
                          +{dayAppointments.length - 3} más
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

              {/* Legend */}
              <div className="mt-6 pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground mb-2">Estatus:</p>
                <div className="flex flex-wrap gap-3">
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-green-500" />
                    <span className="text-xs text-foreground">Confirmada</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-amber-500" />
                    <span className="text-xs text-foreground">Pendiente</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded bg-orange-500" />
                    <span className="text-xs text-foreground">Por Pagar</span>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* WEEK VIEW */}
          {calendarView === "week" && (
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                {/* Week Header */}
                <div className="grid grid-cols-[60px_repeat(7,1fr)] border-b-2 border-border">
                  <div className="text-xs font-medium text-muted-foreground py-2 px-2">
                    Hora
                  </div>
                  {Array.from({ length: 7 }).map((_, index) => {
                    const weekStart = startOfWeek(currentDate);
                    const day = addDays(weekStart, index);
                    const isCurrentDay = isToday(day);
                    return (
                      <div 
                        key={index} 
                        className={`text-center py-2 border-l border-border ${
                          isCurrentDay ? "bg-primary/5" : ""
                        }`}
                      >
                        <div className="text-xs text-muted-foreground">
                          {format(day, "EEE", { locale: es })}
                        </div>
                        <div className={`text-base font-medium ${isCurrentDay ? "text-primary" : "text-foreground"}`}>
                          {format(day, "d")}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Time Grid */}
                <div className="grid grid-cols-[60px_repeat(7,1fr)] relative">
                  {/* Time Labels Column */}
                  <div className="flex flex-col border-r border-border">
                    {Array.from({ length: 13 }).map((_, hourIndex) => {
                      const hour = hourIndex + 8; // 8 AM to 8 PM
                      return (
                        <div key={hourIndex} className="h-[60px] flex items-start justify-end pr-2 pt-1">
                          <span className="text-xs text-muted-foreground">
                            {hour}:00
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Day Columns */}
                  {Array.from({ length: 7 }).map((_, dayIndex) => {
                    const weekStart = startOfWeek(currentDate);
                    const day = addDays(weekStart, dayIndex);
                    const dayAppointments = getAppointmentsForDay(day);
                    const isCurrentDay = isToday(day);

                    return (
                      <div 
                        key={dayIndex} 
                        className={`relative border-l border-border ${isCurrentDay ? "bg-primary/5" : ""}`}
                      >
                        {/* Hour Lines */}
                        {Array.from({ length: 13 }).map((_, hourIndex) => (
                          <div 
                            key={hourIndex} 
                            className="h-[60px] border-t border-border/30"
                          />
                        ))}

                        {/* Appointments */}
                        <div className="absolute inset-0 pointer-events-none">
                          {dayAppointments.map((appointment) => {
                            const duration = 60; // Default 60 minutes
                            const style = getAppointmentBlockStyle(
                              appointment.time, 
                              duration
                            );
                            const colorClass = getAppointmentBlockColor(appointment.status);

                            return (
                              <div
                                key={appointment.id}
                                className={`absolute left-0.5 right-0.5 rounded-md border-l-3 px-1.5 py-1 text-xs pointer-events-auto cursor-pointer hover-elevate active-elevate-2 ${colorClass}`}
                                style={{
                                  top: `${style.top}px`,
                                  height: `${Math.max(style.height, 40)}px`,
                                }}
                                onClick={() => {
                                  if (appointment.locationType === 'online') {
                                    if (!hasVideoAccess) {
                                      toast({
                                        title: "Función Premium",
                                        description: "Las videollamadas están disponibles en el plan Básico ($299/mes) o superior.",
                                        variant: "destructive",
                                      });
                                    } else {
                                      setVideoCallAppointment(appointment);
                                    }
                                  } else {
                                    setNotesAppointment(appointment);
                                  }
                                }}
                                data-testid={`appointment-block-${appointment.id}`}
                              >
                                <div className="font-medium text-[11px] truncate leading-tight">
                                  {appointment.clientName}
                                </div>
                                <div className="text-[10px] opacity-70 leading-tight">
                                  {appointment.time}
                                </div>
                                {style.height >= 50 && (
                                  <div className="flex gap-1 mt-0.5">
                                    {appointment.locationType === 'online' && (
                                      <Video className="h-2.5 w-2.5" />
                                    )}
                                    {appointment.locationType === 'presencial' && (
                                      <MapPin className="h-2.5 w-2.5" />
                                    )}
                                    {appointment.paymentStatus === 'Pendiente' && (
                                      <DollarSign className="h-2.5 w-2.5" />
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="mt-6 pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-2">Código de colores:</p>
                  <div className="flex flex-wrap gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-blue-500" />
                      <span className="text-xs text-foreground">Confirmada</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-amber-500" />
                      <span className="text-xs text-foreground">Pendiente</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-orange-500" />
                      <span className="text-xs text-foreground">Por Pagar</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-red-500" />
                      <span className="text-xs text-foreground">Cancelada</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* DAY VIEW */}
          {calendarView === "day" && (
            <div className="overflow-x-auto">
              <div className="min-w-[400px]">
                {/* Day Header */}
                <div className="mb-4 text-center">
                  <h3 className="text-lg font-semibold text-foreground">
                    {format(currentDate, "EEEE, d 'de' MMMM", { locale: es }).charAt(0).toUpperCase() +
                     format(currentDate, "EEEE, d 'de' MMMM", { locale: es }).slice(1)}
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {getAppointmentsForDay(currentDate).length} citas programadas
                  </p>
                </div>

                {/* Time Grid */}
                <div className="grid grid-cols-[80px_1fr] gap-2">
                  {/* Time Labels Column */}
                  <div className="flex flex-col">
                    {Array.from({ length: 13 }).map((_, hourIndex) => {
                      const hour = hourIndex + 8; // 8 AM to 8 PM
                      return (
                        <div key={hourIndex} className="h-[60px] flex items-start justify-end pr-3">
                          <span className="text-sm font-medium text-muted-foreground">
                            {hour}:00
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  {/* Schedule Column */}
                  <div className="relative border-l-2 border-border">
                    {/* Hour Lines */}
                    {Array.from({ length: 13 }).map((_, hourIndex) => (
                      <div 
                        key={hourIndex} 
                        className="h-[60px] border-t border-border/50"
                      />
                    ))}

                    {/* Current Time Indicator (if today) */}
                    {isToday(currentDate) && (() => {
                      const now = new Date();
                      const currentHour = now.getHours();
                      const currentMinutes = now.getMinutes();
                      
                      // Only show if within 8am-8pm range
                      if (currentHour >= 8 && currentHour <= 20) {
                        const minutesFromStart = ((currentHour - 8) * 60) + currentMinutes;
                        const topPosition = minutesFromStart * 2;
                        
                        return (
                          <div
                            className="absolute left-0 right-0 flex items-center z-10"
                            style={{ top: `${topPosition}px` }}
                          >
                            <div className="w-3 h-3 rounded-full bg-red-500" />
                            <div className="flex-1 h-0.5 bg-red-500" />
                          </div>
                        );
                      }
                      return null;
                    })()}

                    {/* Appointments */}
                    <div className="absolute inset-0 px-2">
                      {getAppointmentsForDay(currentDate).map((appointment) => {
                        const duration = 60; // Default 60 minutes
                        const style = getAppointmentBlockStyle(
                          appointment.time, 
                          duration
                        );
                        const colorClass = getAppointmentBlockColor(appointment.status);

                        return (
                          <div
                            key={appointment.id}
                            className={`absolute left-2 right-2 rounded-lg border-l-4 px-3 py-2 cursor-pointer hover-elevate active-elevate-2 ${colorClass}`}
                            style={{
                              top: `${style.top}px`,
                              height: `${Math.max(style.height, 50)}px`,
                            }}
                            onClick={() => {
                              if (appointment.locationType === 'online') {
                                if (!hasVideoAccess) {
                                  toast({
                                    title: "Función Premium",
                                    description: "Las videollamadas están disponibles en el plan Básico ($299/mes) o superior.",
                                    variant: "destructive",
                                  });
                                } else {
                                  setVideoCallAppointment(appointment);
                                }
                              } else {
                                setNotesAppointment(appointment);
                              }
                            }}
                            data-testid={`appointment-day-${appointment.id}`}
                          >
                            <div className="font-bold text-sm mb-1">
                              {appointment.time} - {appointment.clientName}
                            </div>
                            <div className="flex items-center gap-2 flex-wrap">
                              {appointment.locationType === 'online' && (
                                <Badge variant="secondary" className="text-xs bg-blue-500/20 text-blue-700 dark:text-blue-300">
                                  <Video className="h-3 w-3 mr-1" />
                                  Virtual
                                </Badge>
                              )}
                              {appointment.locationType === 'presencial' && (
                                <Badge variant="secondary" className="text-xs bg-green-500/20 text-green-700 dark:text-green-300">
                                  <MapPin className="h-3 w-3 mr-1" />
                                  Presencial
                                </Badge>
                              )}
                              {appointment.paymentStatus === 'Pendiente' && (
                                <Badge variant="secondary" className="text-xs bg-orange-500/20 text-orange-700 dark:text-orange-300">
                                  <DollarSign className="h-3 w-3 mr-1" />
                                  Por Pagar
                                </Badge>
                              )}
                            </div>
                            {appointment.sessionType && (
                              <div className="text-xs mt-1 opacity-80">
                                {appointment.sessionType} • 60min
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Legend */}
                <div className="mt-6 pt-4 border-t border-border">
                  <p className="text-xs text-muted-foreground mb-2">Código de colores:</p>
                  <div className="flex flex-wrap gap-3">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-blue-500" />
                      <span className="text-xs text-foreground">Confirmada</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-amber-500" />
                      <span className="text-xs text-foreground">Pendiente</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-orange-500" />
                      <span className="text-xs text-foreground">Por Pagar</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3 h-3 rounded bg-red-500" />
                      <span className="text-xs text-foreground">Cancelada</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Appointments for selected day */}
        <Card className="rounded-xl shadow-md mt-4 p-4" data-testid="card-day-appointments">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Citas del {format(currentDate, "d 'de' MMMM", { locale: es })}
          </h2>
          
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="h-16 bg-muted rounded animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {getAppointmentsForDay(currentDate).length > 0 ? (
                <div className="space-y-3">
                  {getAppointmentsForDay(currentDate).map((appointment) => (
                    <div
                      key={appointment.id}
                      className="bg-background rounded-lg p-3 hover-elevate active-elevate-2"
                      data-testid={`appointment-${appointment.id}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-medium text-sm text-foreground">
                            {appointment.clientName}
                          </h3>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="secondary" className="text-xs">
                              {appointment.sessionType}
                            </Badge>
                            <Badge 
                              className={`text-xs ${
                                appointment.status === "Confirmada" ? "bg-green-500 text-white" :
                                appointment.status === "Pendiente" ? "bg-amber-500 text-white" :
                                "bg-orange-500 text-white"
                              }`}
                            >
                              {appointment.status}
                            </Badge>
                            <Badge 
                              className={`text-xs flex items-center gap-1 ${getLocationClass(appointment.locationType || 'presencial')}`}
                              data-testid={`badge-location-${appointment.id}`}
                            >
                              {appointment.locationType === 'online' ? <Video className="h-3 w-3" /> : <Users className="h-3 w-3" />}
                              {appointment.locationType === 'online' ? 'En Línea' : 'Presencial'}
                            </Badge>
                            {appointment.paymentStatus === "Pagado" && appointment.paymentMethod && (
                              <Badge 
                                className="text-xs flex items-center gap-1 bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400"
                                data-testid={`badge-payment-${appointment.id}`}
                              >
                                {appointment.paymentMethod === "Stripe" ? <CreditCard className="h-3 w-3" /> :
                                 appointment.paymentMethod === "Efectivo" ? <DollarSign className="h-3 w-3" /> :
                                 appointment.paymentMethod === "Transferencia" ? <Banknote className="h-3 w-3" /> :
                                 appointment.paymentMethod === "Pro-Bono" ? <Gift className="h-3 w-3" /> :
                                 <DollarSign className="h-3 w-3" />}
                                {appointment.paymentMethod}
                              </Badge>
                            )}
                            {appointment.paymentStatus === "Pendiente" && (
                              <Badge 
                                variant="outline"
                                className="text-xs border-orange-300 text-orange-600 dark:border-orange-700 dark:text-orange-400"
                                data-testid={`badge-payment-pending-${appointment.id}`}
                              >
                                Sin Pagar
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 ml-4">
                          <div className="text-sm font-medium text-primary">
                            {appointment.time}
                          </div>
                          {appointment.clientPhone && (
                            <a
                              href={getWhatsAppLink(appointment.clientPhone)}
                              target="_blank"
                              rel="noopener noreferrer"
                              data-testid={`link-whatsapp-${appointment.id}`}
                            >
                              <Button
                                size="icon"
                                variant="ghost"
                                className="text-green-600 hover:text-green-700 dark:text-green-500 dark:hover:text-green-400"
                              >
                                <Phone className="h-4 w-4" />
                              </Button>
                            </a>
                          )}
                          {appointment.locationType === 'online' && (
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => {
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
                              className={hasVideoAccess ? "text-blue-600 hover:text-blue-700 dark:text-blue-500 dark:hover:text-blue-400" : "text-muted-foreground opacity-60"}
                              data-testid={`button-video-${appointment.id}`}
                            >
                              <Video className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setNotesAppointment(appointment)}
                            data-testid={`button-notes-${appointment.id}`}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CalendarIcon className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
                  <p className="text-muted-foreground text-sm">
                    No hay citas programadas para este día
                  </p>
                </div>
              )}
            </>
          )}
        </Card>
      </div>

      {/* Day Appointments Dialog */}
      {selectedDayAppointments && (
        <Dialog open={!!selectedDayAppointments} onOpenChange={(open) => !open && setSelectedDayAppointments(null)}>
          <DialogContent className="sm:max-w-lg" data-testid="dialog-day-appointments">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-primary" />
                Citas del {format(selectedDayAppointments.date, "d 'de' MMMM", { locale: es })}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-2">
              {selectedDayAppointments.appointments.map((appointment) => (
                <Card
                  key={appointment.id}
                  className="p-4"
                  data-testid={`modal-appointment-${appointment.id}`}
                >
                  <div className="space-y-3">
                    {/* Line 1: Client name (left) + Tags (right) */}
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-lg text-foreground">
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
                        <CalendarIcon className="h-5 w-5" />
                        <span className="text-xl font-bold">
                          {appointment.time}
                        </span>
                      </div>
                      <span className="text-sm text-muted-foreground">
                        · {appointment.sessionType}
                      </span>
                    </div>

                    <div className="space-y-2 pt-2">
                      {/* Primary Action - Iniciar Cita */}
                      {appointment.locationType === 'online' ? (
                        <Button
                          variant="default"
                          className="w-full"
                          size="lg"
                          onClick={() => {
                            if (!hasVideoAccess) {
                              toast({
                                title: "Función Premium",
                                description: "Las videollamadas están disponibles en el plan Básico ($299/mes) o superior.",
                                variant: "destructive",
                              });
                            } else {
                              setSelectedDayAppointments(null);
                              setVideoCallAppointment(appointment);
                            }
                          }}
                          disabled={!hasVideoAccess}
                          data-testid={`button-video-dialog-${appointment.id}`}
                        >
                          <Video className="h-5 w-5 mr-2" />
                          Iniciar Videollamada
                        </Button>
                      ) : (
                        <Button
                          variant="default"
                          className="w-full"
                          size="lg"
                          onClick={() => {
                            setSelectedDayAppointments(null);
                            setNotesAppointment(appointment);
                          }}
                          data-testid={`button-start-session-${appointment.id}`}
                        >
                          <FileText className="h-5 w-5 mr-2" />
                          Iniciar Cita
                        </Button>
                      )}
                      
                      {/* Secondary Actions */}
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
                          onClick={() => {
                            setSelectedDayAppointments(null);
                            setPaymentAppointment(appointment);
                          }}
                          className="flex-1 text-emerald-600 border-emerald-600/20"
                          data-testid={`button-payment-${appointment.id}`}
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
                              data-testid={`button-menu-${appointment.id}`}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedDayAppointments(null);
                                setRescheduleAppointment(appointment);
                              }}
                              data-testid={`button-reschedule-${appointment.id}`}
                            >
                              <CalendarClock className="h-4 w-4 mr-2" />
                              Reprogramar
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedDayAppointments(null);
                                setNotesAppointment(appointment);
                              }}
                              data-testid={`button-notes-${appointment.id}`}
                            >
                              <FileText className="h-4 w-4 mr-2" />
                              Ver Notas
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => {
                                setSelectedDayAppointments(null);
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
                </Card>
              ))}
            </div>
          </DialogContent>
        </Dialog>
      )}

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

      {/* Cancel Dialog */}
      {cancelAppointment && (
        <AlertDialog open={!!cancelAppointment} onOpenChange={(open) => !open && setCancelAppointment(null)}>
          <AlertDialogContent data-testid="dialog-cancel-appointment">
            <AlertDialogHeader>
              <AlertDialogTitle>¿Cancelar cita?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. La cita con {cancelAppointment.clientName} el {cancelAppointment.date} a las {cancelAppointment.time} será cancelada permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-dialog-close">Cerrar</AlertDialogCancel>
              <AlertDialogAction
                data-testid="button-confirm-cancel"
                onClick={() => cancelMutation.mutate(cancelAppointment.id)}
                disabled={cancelMutation.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {cancelMutation.isPending ? "Cancelando..." : "Cancelar Cita"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
