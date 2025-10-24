import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { appointmentFormSchema, type AppointmentFormData, type Client, type Appointment } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { AlertTriangle } from "lucide-react";

interface NewAppointmentDialogProps {
  children: React.ReactNode;
  defaultDate?: Date;
  defaultClientId?: string;
}

export function NewAppointmentDialog({ children, defaultDate, defaultClientId }: NewAppointmentDialogProps) {
  const [open, setOpen] = useState(false);
  const [showUnpaidWarning, setShowUnpaidWarning] = useState(false);
  const [pendingFormData, setPendingFormData] = useState<AppointmentFormData | null>(null);
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const { toast } = useToast();

  const { data: clients } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

  const { data: unpaidAppointments } = useQuery<Appointment[]>({
    queryKey: ["/api/clients", selectedClientId, "unpaid"],
    enabled: !!selectedClientId,
  });

  // Fetch all appointments to check for conflicts
  const { data: allAppointments } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments"],
  });

  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentFormSchema),
    defaultValues: {
      clientId: defaultClientId || "",
      clientName: "",
      clientPhone: "",
      time: "10:00",
      sessionType: "Seguimiento",
      locationType: "presencial",
      status: "Pendiente",
      date: defaultDate ? format(defaultDate, "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"),
      paymentStatus: "Pendiente",
      sessionPrice: 800,
      amountPaid: 0,
    },
  });

  const createAppointmentMutation = useMutation({
    mutationFn: async (data: AppointmentFormData) => {
      return await apiRequest("POST", "/api/appointments", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({
        title: "Cita creada",
        description: "La cita ha sido agendada exitosamente",
      });
      setOpen(false);
      form.reset();
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear la cita. Intenta nuevamente",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: AppointmentFormData) => {
    // Find the selected client and set the clientName
    const selectedClient = clients?.find(c => c.id === data.clientId);
    if (selectedClient) {
      data.clientName = selectedClient.name;
    } else if (!data.clientName) {
      toast({
        title: "Error",
        description: "Debes seleccionar un cliente",
        variant: "destructive",
      });
      return;
    }

    // Validate appointment is not in the past
    const appointmentDateTime = new Date(`${data.date}T${data.time}`);
    const now = new Date();
    if (appointmentDateTime < now) {
      toast({
        title: "Fecha inválida",
        description: "No puedes agendar citas en el pasado",
        variant: "destructive",
      });
      return;
    }

    // Check for overlapping appointments (same date and time)
    const hasConflict = allAppointments?.some(apt => {
      return apt.date === data.date && apt.time === data.time;
    });

    if (hasConflict) {
      toast({
        title: "Conflicto de horario",
        description: "Ya existe una cita agendada para esta fecha y hora",
        variant: "destructive",
      });
      return;
    }

    // Check if client has unpaid appointments
    if (unpaidAppointments && unpaidAppointments.length > 0) {
      setPendingFormData(data);
      setShowUnpaidWarning(true);
      return;
    }

    createAppointmentMutation.mutate(data);
  };

  const handleConfirmWithUnpaid = () => {
    if (pendingFormData) {
      createAppointmentMutation.mutate(pendingFormData);
      setShowUnpaidWarning(false);
      setPendingFormData(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[410px] max-h-[90vh] flex flex-col" data-testid="dialog-new-appointment">
        <DialogHeader>
          <DialogTitle>Nueva Cita</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 overflow-y-auto pl-2 pr-5">
            <FormField
              control={form.control}
              name="clientId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Cliente</FormLabel>
                  <Select 
                    onValueChange={(value) => {
                      field.onChange(value);
                      setSelectedClientId(value);
                      // Auto-populate phone number when client is selected
                      const selectedClient = clients?.find(c => c.id === value);
                      if (selectedClient && selectedClient.phone) {
                        form.setValue("clientPhone", selectedClient.phone);
                      }
                    }} 
                    defaultValue={field.value || undefined}
                  >
                    <FormControl>
                      <SelectTrigger data-testid="select-client">
                        <SelectValue placeholder="Selecciona un cliente" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {clients?.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="clientPhone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Teléfono (WhatsApp)</FormLabel>
                  <FormControl>
                    <PhoneInput 
                      placeholder="5512345678"
                      {...field} 
                      data-testid="input-phone"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="locationType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Modalidad</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-location-type">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="presencial">Presencial</SelectItem>
                      <SelectItem value="online">En Línea</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fecha</FormLabel>
                  <FormControl>
                    <Input 
                      type="date" 
                      {...field} 
                      data-testid="input-date"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="time"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Hora</FormLabel>
                  <FormControl>
                    <Input 
                      type="time" 
                      {...field} 
                      data-testid="input-time"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sessionType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tipo de Sesión</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-session-type">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Primera Vez">Primera Vez</SelectItem>
                      <SelectItem value="Seguimiento">Seguimiento</SelectItem>
                      <SelectItem value="Evaluación">Evaluación</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-status">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Confirmada">Confirmada</SelectItem>
                      <SelectItem value="Pendiente">Pendiente</SelectItem>
                      <SelectItem value="Por Pagar">Por Pagar</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="sessionPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Precio de Sesión (MXN)</FormLabel>
                  <FormControl>
                    <Input 
                      type="number" 
                      placeholder="800"
                      {...field}
                      onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                      data-testid="input-session-price"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => setOpen(false)}
                className="flex-1"
                data-testid="button-cancel"
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="flex-1"
                disabled={createAppointmentMutation.isPending}
                data-testid="button-submit"
              >
                {createAppointmentMutation.isPending ? "Guardando..." : "Guardar Cita"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>

      {/* Unpaid Appointments Warning Dialog */}
      <AlertDialog open={showUnpaidWarning} onOpenChange={setShowUnpaidWarning}>
        <AlertDialogContent data-testid="alert-unpaid-warning">
          <AlertDialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <div className="h-10 w-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
                <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-500" />
              </div>
              <AlertDialogTitle>Cliente con Pagos Pendientes</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="text-base">
              Este cliente tiene <span className="font-semibold">{unpaidAppointments?.length} {unpaidAppointments?.length === 1 ? 'sesión' : 'sesiones'} sin pagar</span> por un total de{" "}
              <span className="font-semibold text-foreground">
                ${unpaidAppointments?.reduce((sum, apt) => sum + (apt.sessionPrice || 0), 0).toLocaleString('es-MX')} MXN
              </span>.
              <br /><br />
              El sistema recomienda resolver los pagos pendientes antes de agendar una nueva cita. Esto ayuda a mantener la práctica profesional y evita acumulación de deudas.
              <br /><br />
              ¿Deseas continuar de todas formas?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-unpaid">
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleConfirmWithUnpaid}
              data-testid="button-confirm-unpaid"
            >
              Continuar de Todas Formas
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
