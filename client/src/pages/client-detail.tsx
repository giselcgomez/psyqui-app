import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Mail, Phone, MapPin, AlertCircle, Calendar, Clock, CheckCircle2, DollarSign, FileText, User, Video, Library } from "lucide-react";
import { Link, useParams } from "wouter";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BottomNav } from "@/components/bottom-nav";
import { SessionNotesDialog } from "@/components/session-notes-dialog";
import { PaymentDialog } from "@/components/payment-dialog";
import { VideoCallRoom } from "@/components/video-call-room";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import type { Client, Appointment, SessionNote } from "@shared/schema";

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const clientId = params.id;
  const [notesDialogOpen, setNotesDialogOpen] = useState(false);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [videoCallOpen, setVideoCallOpen] = useState(false);
  const { user } = useAuth();
  const { toast } = useToast();
  
  // Check if user has access to video calls (Basic tier or higher)
  const hasVideoAccess = user?.subscriptionTier !== "free";

  const { data: client, isLoading: isLoadingClient, error: clientError } = useQuery<Client>({
    queryKey: ["/api/clients", clientId],
  });

  const { data: allAppointments, isLoading: isLoadingAppointments } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });
  
  const { data: sessionNotes } = useQuery<SessionNote[]>({
    queryKey: ["/api/clients", clientId, "notes"],
  });

  const clientAppointments = allAppointments?.filter(apt => apt.clientId === clientId) || [];
  const totalSessions = clientAppointments.length;
  const upcomingAppointments = clientAppointments.filter(apt => new Date(apt.date) >= new Date());
  const pastAppointments = clientAppointments.filter(apt => new Date(apt.date) < new Date()).slice(0, 5);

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

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const getWhatsAppLink = (phone: string) => {
    // Remove any non-digit characters and format for Mexican numbers
    const cleanPhone = phone.replace(/\D/g, '');
    // Add Mexico country code (52) if not present
    const fullPhone = cleanPhone.length === 10 ? `52${cleanPhone}` : cleanPhone;
    return `https://wa.me/${fullPhone}`;
  };

  if (clientError || (!isLoadingClient && !client)) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <header className="gradient-header pt-12 pb-8 px-4">
          <Link href="/clientes">
            <Button variant="ghost" size="icon" className="text-white mb-4" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="text-xl font-semibold text-white">Cliente No Encontrado</h1>
        </header>
        <div className="px-4 -mt-6">
          <Card className="rounded-xl shadow-md p-8">
            <div className="text-center">
              <User className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-foreground font-medium mb-1">Cliente no encontrado</p>
              <p className="text-muted-foreground text-sm mb-4">
                El cliente que buscas no existe o fue eliminado
              </p>
              <Link href="/clientes">
                <Button>Volver a Clientes</Button>
              </Link>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoadingClient) {
    return (
      <div className="min-h-screen bg-background pb-24">
        <header className="gradient-header pt-12 pb-8 px-4">
          <div className="animate-pulse">
            <div className="h-8 w-8 bg-white/20 rounded mb-4"></div>
            <div className="h-6 w-48 bg-white/20 rounded"></div>
          </div>
        </header>
        <div className="px-4 -mt-6 space-y-4">
          <Card className="rounded-xl shadow-md p-6 animate-pulse">
            <div className="h-32 bg-muted rounded"></div>
          </Card>
          <Card className="rounded-xl shadow-md p-6 animate-pulse">
            <div className="h-48 bg-muted rounded"></div>
          </Card>
        </div>
      </div>
    );
  }

  if (!client) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <Link href="/clientes">
          <Button variant="ghost" size="icon" className="text-white mb-4" data-testid="button-back">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0">
            <span className="text-white font-semibold text-xl">
              {getInitials(client.name)}
            </span>
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white" data-testid="text-client-name">
              {client.name}
            </h1>
            <p className="text-sm text-white/90 mt-1">
              {totalSessions} {totalSessions === 1 ? "sesión" : "sesiones"} realizadas
            </p>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6 space-y-4">
        {/* Action Buttons */}
        <Card className="rounded-xl shadow-md p-4" data-testid="card-actions">
          <div className="grid grid-cols-3 gap-2 mb-2">
            {client.phone && (
              <a
                href={getWhatsAppLink(client.phone)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full"
                data-testid="link-whatsapp-client"
              >
                <Button
                  variant="outline"
                  className="w-full text-green-600 hover:text-green-700 dark:text-green-500 dark:hover:text-green-400"
                >
                  <Phone className="h-4 w-4 mr-2" />
                  WhatsApp
                </Button>
              </a>
            )}
            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                if (!hasVideoAccess) {
                  toast({
                    title: "Función Premium",
                    description: "Las videollamadas están disponibles en el plan Básico ($299/mes) o superior.",
                    variant: "destructive",
                  });
                } else {
                  setVideoCallOpen(true);
                }
              }}
              disabled={!hasVideoAccess}
              data-testid="button-video-client"
            >
              <Video className="h-4 w-4 mr-2" />
              Video
            </Button>
            <Button
              variant="outline"
              className="w-full"
              onClick={() => setPaymentDialogOpen(true)}
              data-testid="button-payment-client"
            >
              <DollarSign className="h-4 w-4 mr-2" />
              Pago
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="w-full"
              data-testid="button-library-client"
              onClick={() => {
                // Get next appointment for this client if available
                const nextAppointment = upcomingAppointments[0];
                const appointmentDate = nextAppointment 
                  ? format(new Date(nextAppointment.date), "d 'de' MMMM", { locale: es })
                  : 'Próxima cita';
                const appointmentTime = nextAppointment?.time || '--:--';
                
                // Store client info in sessionStorage for resources page
                sessionStorage.setItem('shareWithClient', JSON.stringify({
                  clientName: client.name,
                  clientPhone: client.phone || '',
                  appointmentDate,
                  appointmentTime
                }));
                
                // Navigate to resources page
                window.location.href = '/recursos';
              }}
            >
              <Library className="h-4 w-4 mr-2" />
              Biblioteca
            </Button>
            <Button
              variant="default"
              className="w-full"
              onClick={() => setNotesDialogOpen(true)}
              data-testid="button-notes-client"
            >
              <FileText className="h-4 w-4 mr-2" />
              Ver Notas
            </Button>
          </div>
        </Card>

        {/* Personal Information */}
        <Card className="rounded-xl shadow-md p-6" data-testid="card-personal-info">
          <h2 className="text-lg font-semibold text-foreground mb-4">Información Personal</h2>
          <div className="space-y-3">
            {client.email && (
              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="text-sm text-foreground" data-testid="text-email">{client.email}</p>
                </div>
              </div>
            )}
            {client.phone && (
              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Teléfono</p>
                  <p className="text-sm text-foreground" data-testid="text-phone">{client.phone}</p>
                </div>
              </div>
            )}
            {client.dateOfBirth && (
              <div className="flex items-start gap-3">
                <Calendar className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Fecha de Nacimiento</p>
                  <p className="text-sm text-foreground" data-testid="text-dob">
                    {format(new Date(client.dateOfBirth), "d 'de' MMMM 'de' yyyy", { locale: es })}
                  </p>
                </div>
              </div>
            )}
            {client.address && (
              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Dirección</p>
                  <p className="text-sm text-foreground" data-testid="text-address">{client.address}</p>
                </div>
              </div>
            )}
            {client.emergencyContact && (
              <div className="flex items-start gap-3">
                <AlertCircle className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Contacto de Emergencia</p>
                  <p className="text-sm text-foreground" data-testid="text-emergency">{client.emergencyContact}</p>
                </div>
              </div>
            )}
            {client.notes && (
              <div className="flex items-start gap-3">
                <FileText className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-xs text-muted-foreground">Notas</p>
                  <p className="text-sm text-foreground" data-testid="text-notes">{client.notes}</p>
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Upcoming Appointments */}
        {upcomingAppointments.length > 0 && (
          <Card className="rounded-xl shadow-md p-6" data-testid="card-upcoming">
            <h2 className="text-lg font-semibold text-foreground mb-4">Próximas Citas</h2>
            <div className="space-y-3">
              {upcomingAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="bg-background rounded-lg p-4 hover-elevate active-elevate-2"
                  data-testid={`appointment-${appointment.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`text-xs px-2 py-1 ${getSessionClass(appointment.sessionType)}`}>
                          {appointment.sessionType}
                        </Badge>
                        <Badge className={`text-xs px-2 py-1 flex items-center gap-1 ${getStatusClass(appointment.status)}`}>
                          {getStatusIcon(appointment.status)}
                          {appointment.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(appointment.date), "EEEE, d 'de' MMMM", { locale: es })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-primary ml-4">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm font-medium">{appointment.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Session Notes */}
        <Card className="rounded-xl shadow-md p-6" data-testid="card-session-notes">
          <h2 className="text-lg font-semibold text-foreground mb-4">Notas de Sesión</h2>
          {sessionNotes && sessionNotes.length > 0 ? (
            <div className="space-y-3">
              {sessionNotes.slice(0, 5).map((note) => (
                <div
                  key={note.id}
                  className="bg-background rounded-lg p-4 border border-border"
                  data-testid={`session-note-${note.id}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <p className="text-xs text-muted-foreground">
                      {note.date && format(new Date(note.date), "d 'de' MMMM 'de' yyyy", { locale: es })}
                    </p>
                  </div>
                  <p className="text-sm text-foreground line-clamp-3">{note.notes}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No hay notas de sesión registradas</p>
            </div>
          )}
        </Card>

        {/* Appointment History */}
        <Card className="rounded-xl shadow-md p-6" data-testid="card-history">
          <h2 className="text-lg font-semibold text-foreground mb-4">Historial de Citas</h2>
          {pastAppointments.length > 0 ? (
            <div className="space-y-3">
              {pastAppointments.map((appointment) => (
                <div
                  key={appointment.id}
                  className="bg-background rounded-lg p-4"
                  data-testid={`past-appointment-${appointment.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge className={`text-xs px-2 py-1 ${getSessionClass(appointment.sessionType)}`}>
                          {appointment.sessionType}
                        </Badge>
                        <Badge className={`text-xs px-2 py-1 flex items-center gap-1 ${getStatusClass(appointment.status)}`}>
                          {getStatusIcon(appointment.status)}
                          {appointment.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(appointment.date), "EEEE, d 'de' MMMM", { locale: es })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground ml-4">
                      <Clock className="h-4 w-4" />
                      <span className="text-sm">{appointment.time}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground text-sm">No hay citas pasadas registradas</p>
            </div>
          )}
        </Card>
      </div>

      {/* Session Notes Dialog */}
      {notesDialogOpen && (
        <SessionNotesDialog
          open={notesDialogOpen}
          onOpenChange={setNotesDialogOpen}
          appointmentId=""
          clientId={clientId || ""}
          clientName={client?.name || ""}
        />
      )}

      {/* Payment Dialog */}
      {paymentDialogOpen && client && (
        <PaymentDialog
          open={paymentDialogOpen}
          onOpenChange={setPaymentDialogOpen}
          appointment={{
            id: "",
            clientId: clientId || "",
            clientName: client.name,
            clientPhone: client.phone || "",
            date: format(new Date(), "yyyy-MM-dd"),
            time: "00:00",
            sessionType: "Seguimiento",
            status: "Confirmada",
            paymentStatus: "Pendiente",
            therapistId: user?.id || "",
            locationType: "presencial",
          }}
        />
      )}

      {/* Video Call Room */}
      {videoCallOpen && client && (
        <VideoCallRoom
          open={videoCallOpen}
          onOpenChange={setVideoCallOpen}
          appointmentId="adhoc-call"
          clientName={client.name}
        />
      )}

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
