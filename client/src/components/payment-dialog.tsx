import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { z } from "zod";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Copy, ExternalLink, CreditCard, DollarSign, AlertCircle, Settings, MessageCircle, Info } from "lucide-react";
import type { Appointment } from "@shared/schema";
import { Link } from "wouter";
import { useAuth } from "@/contexts/auth-context";

interface StripeConfig {
  hasStripeConfigured: boolean;
  stripePublishableKey: string | null;
  stripeSecretKeyMasked: string | null;
}

const paymentSchema = z.object({
  paymentStatus: z.enum(["Pagado", "Pendiente", "Parcial"]),
  paymentMethod: z.enum(["Efectivo", "Transferencia", "Stripe", "Pro-Bono"]).optional(),
  amountPaid: z.number().int().min(0),
  paymentDate: z.string().optional(),
  paymentNotes: z.string().optional(),
}).refine((data) => {
  if (data.paymentStatus === "Pagado" || data.paymentStatus === "Parcial") {
    return data.amountPaid > 0;
  }
  return true;
}, {
  message: "El monto debe ser mayor a cero para pagos parciales o completos",
  path: ["amountPaid"],
});

type PaymentFormData = z.infer<typeof paymentSchema>;

interface PaymentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment;
}

export function PaymentDialog({ open, onOpenChange, appointment }: PaymentDialogProps) {
  const { toast } = useToast();
  const { user } = useAuth();
  const [isGeneratingLink, setIsGeneratingLink] = useState(false);
  const [generatedPaymentLink, setGeneratedPaymentLink] = useState<string | null>(null);

  // Check subscription tier
  const userTier = user?.subscriptionTier || "free";
  const hasStripeAccess = userTier !== "free"; // Basic, Pro, Enterprise can use Stripe

  // Check if Stripe is configured
  const { data: stripeConfig } = useQuery<StripeConfig>({
    queryKey: ["/api/therapist/stripe-config"],
  });

  const form = useForm<PaymentFormData>({
    resolver: zodResolver(paymentSchema),
    defaultValues: {
      paymentStatus: (appointment.paymentStatus as "Pagado" | "Pendiente" | "Parcial") || "Pendiente",
      paymentMethod: appointment.paymentMethod as "Efectivo" | "Transferencia" | "Stripe" | "Pro-Bono" | undefined,
      amountPaid: appointment.amountPaid || 0,
      paymentDate: appointment.paymentDate || format(new Date(), "yyyy-MM-dd"),
      paymentNotes: appointment.paymentNotes || "",
    },
  });

  const updatePaymentMutation = useMutation({
    mutationFn: async (data: PaymentFormData) => {
      return await apiRequest("PATCH", `/api/appointments/${appointment.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Pago actualizado",
        description: "La información de pago ha sido actualizada exitosamente",
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar el pago. Intenta nuevamente",
        variant: "destructive",
      });
    },
  });

  const markPaidManualMutation = useMutation({
    mutationFn: async (method: "Efectivo" | "Transferencia" | "Pro-Bono") => {
      return await apiRequest("POST", `/api/appointments/${appointment.id}/mark-paid-manual`, {
        paymentMethod: method,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Pago registrado",
        description: "El pago ha sido marcado exitosamente",
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo marcar el pago. Intenta nuevamente",
        variant: "destructive",
      });
    },
  });

  const generatePaymentLink = async () => {
    // If payment link already exists, just copy it instead of generating a new one
    if (appointment.stripePaymentLink) {
      await navigator.clipboard.writeText(appointment.stripePaymentLink);
      setGeneratedPaymentLink(appointment.stripePaymentLink);
      toast({
        title: "Link copiado",
        description: "El link de pago ya existía y ha sido copiado al portapapeles",
      });
      return;
    }

    setIsGeneratingLink(true);
    try {
      const response = await apiRequest("POST", `/api/appointments/${appointment.id}/create-payment-link`, {});
      const data = await response.json();
      
      // Save link to local state
      setGeneratedPaymentLink(data.paymentLink);
      
      // Copy link to clipboard
      await navigator.clipboard.writeText(data.paymentLink);
      
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      toast({
        title: "Link de pago generado",
        description: "El link ha sido copiado al portapapeles",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo generar el link de pago",
        variant: "destructive",
      });
    } finally {
      setIsGeneratingLink(false);
    }
  };

  const paymentLink = generatedPaymentLink || appointment.stripePaymentLink;

  const copyPaymentLink = async () => {
    if (paymentLink) {
      await navigator.clipboard.writeText(paymentLink);
      toast({
        title: "Copiado",
        description: "Link de pago copiado al portapapeles",
      });
    }
  };

  const getWhatsAppMessage = () => {
    const therapistName = user?.fullName || "tu terapeuta";
    const clientName = appointment.clientName;
    
    // Format date from YYYY-MM-DD to "20 de octubre de 2025"
    const formatDate = (dateStr: string) => {
      const date = new Date(dateStr + 'T00:00:00');
      return date.toLocaleDateString('es-MX', { 
        day: 'numeric', 
        month: 'long', 
        year: 'numeric' 
      });
    };
    
    const formattedDate = formatDate(appointment.date);
    const formattedTime = `${appointment.time} hrs.`;

    return `Hola ${clientName}!

Gracias por agendar tu sesión con ${therapistName}, para confirmar tu cita del día ${formattedDate} a las ${formattedTime}, por favor realiza tu pago electrónico aquí:
${paymentLink}

Si tienes alguna pregunta o necesitas reprogramar, escríbeme por aquí.

Saludos!`;
  };

  const sendViaWhatsApp = () => {
    if (!paymentLink) return;
    
    const clientPhone = appointment.clientPhone?.replace(/\D/g, '');
    if (!clientPhone) {
      toast({
        title: "Teléfono no disponible",
        description: "El cliente no tiene un número de teléfono registrado",
        variant: "destructive",
      });
      return;
    }

    const message = getWhatsAppMessage();
    const encodedMessage = encodeURIComponent(message);
    
    // Use api.whatsapp.com (official WhatsApp Web API) instead of wa.me
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${clientPhone}&text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
    
    toast({
      title: "Abriendo WhatsApp...",
      description: "Si no abre, usa el botón 'Copiar Mensaje'",
    });
  };

  const copyWhatsAppMessage = async () => {
    if (!paymentLink) return;

    const message = getWhatsAppMessage();

    try {
      await navigator.clipboard.writeText(message);
      toast({
        title: "¡Mensaje copiado!",
        description: "Ahora puedes pegarlo en WhatsApp y enviarlo a " + appointment.clientName,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo copiar el mensaje",
        variant: "destructive",
      });
    }
  };

  const onSubmit = (data: PaymentFormData) => {
    updatePaymentMutation.mutate(data);
  };

  const paymentStatus = form.watch("paymentStatus");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto" data-testid="dialog-payment">
        <DialogHeader>
          <DialogTitle>Información de Pago</DialogTitle>
        </DialogHeader>
        <div className="mb-4">
          <p className="text-sm text-muted-foreground">
            Cliente: <span className="font-medium text-foreground">{appointment.clientName}</span>
          </p>
          <p className="text-sm text-muted-foreground">
            Precio de Sesión: <span className="font-medium text-foreground">${appointment.sessionPrice?.toLocaleString('es-MX')} MXN</span>
          </p>
        </div>

        {/* Quick Action Buttons */}
        {appointment.paymentStatus !== "Pagado" && (
          <div className="space-y-3 mb-4">
            <p className="text-sm font-medium">Acciones Rápidas:</p>
            
            {/* Free Tier Upgrade Prompt */}
            {!hasStripeAccess && (
              <Alert className="bg-blue-50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800" data-testid="alert-stripe-upgrade">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription>
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                      Mejora a Plan Básico para usar Stripe
                    </p>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Los pagos con Stripe están disponibles desde el plan Básico ($299/mes)
                    </p>
                    <Link href="/perfil">
                      <Button size="sm" variant="default" data-testid="button-upgrade-to-basic">
                        Ver Planes
                      </Button>
                    </Link>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Stripe Not Configured Warning - Only for Basic+ users */}
            {hasStripeAccess && !stripeConfig?.hasStripeConfigured && (
              <Alert className="bg-orange-50 dark:bg-orange-950/20 border-orange-200 dark:border-orange-800" data-testid="alert-stripe-not-configured">
                <Settings className="h-4 w-4 text-orange-600 dark:text-orange-500" />
                <AlertDescription className="flex items-center justify-between gap-2">
                  <span className="text-sm text-orange-900 dark:text-orange-100">
                    Configura Stripe para generar links de pago
                  </span>
                  <Link href="/configuracion">
                    <Button variant="outline" size="sm" data-testid="button-go-to-settings">
                      <Settings className="h-3 w-3 mr-1" />
                      Configurar
                    </Button>
                  </Link>
                </AlertDescription>
              </Alert>
            )}
            
            {/* Commission Info for Basic Tier */}
            {hasStripeAccess && userTier === "basic" && (
              <Alert className="bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-800" data-testid="alert-commission-info">
                <Info className="h-4 w-4 text-amber-600 dark:text-amber-500" />
                <AlertDescription>
                  <div className="space-y-1">
                    <p className="text-sm text-amber-900 dark:text-amber-100">
                      <strong>Comisión del 3%</strong> - Psyqui procesa el pago por ti (adicional a la tarifa de procesamiento de Stripe ~2.9%).
                    </p>
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Actualiza a Plan Profesional para usar tus propias claves de Stripe sin comisión de Psyqui.
                    </p>
                  </div>
                </AlertDescription>
              </Alert>
            )}

            {/* Stripe Payment Link - Only for Basic+ users */}
            {hasStripeAccess && !paymentLink && (
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={generatePaymentLink}
                disabled={isGeneratingLink || !appointment.sessionPrice || !stripeConfig?.hasStripeConfigured}
                data-testid="button-generate-stripe-link"
              >
                <CreditCard className="h-4 w-4 mr-2" />
                {isGeneratingLink ? "Generando..." : "Generar Link de Pago (Stripe)"}
              </Button>
            )}
            
            {hasStripeAccess && paymentLink && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 justify-start"
                    onClick={copyPaymentLink}
                    data-testid="button-copy-stripe-link"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copiar Link
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => window.open(paymentLink, '_blank')}
                    data-testid="button-open-stripe-link"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex gap-2">
                  <Button
                    className="flex-1 justify-start bg-green-600 hover:bg-green-700 text-white"
                    onClick={sendViaWhatsApp}
                    disabled={!appointment.clientPhone}
                    data-testid="button-send-whatsapp"
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Enviar WhatsApp
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 justify-start"
                    onClick={copyWhatsAppMessage}
                    data-testid="button-copy-whatsapp-message"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copiar Mensaje
                  </Button>
                </div>
              </div>
            )}

            {/* Manual Payment Buttons */}
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => markPaidManualMutation.mutate("Efectivo")}
                disabled={markPaidManualMutation.isPending}
                data-testid="button-mark-efectivo"
              >
                <DollarSign className="h-4 w-4 mr-1" />
                Efectivo
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => markPaidManualMutation.mutate("Transferencia")}
                disabled={markPaidManualMutation.isPending}
                data-testid="button-mark-transferencia"
              >
                <DollarSign className="h-4 w-4 mr-1" />
                Transferencia
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => markPaidManualMutation.mutate("Pro-Bono")}
                disabled={markPaidManualMutation.isPending}
                data-testid="button-mark-probono"
              >
                Pro-Bono
              </Button>
            </div>
          </div>
        )}

        <div className="border-t pt-4 mt-4">
          <p className="text-sm font-medium mb-3">O edita manualmente:</p>
          <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="paymentStatus"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Estado de Pago</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger data-testid="select-payment-status">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="Pendiente">Pendiente</SelectItem>
                      <SelectItem value="Parcial">Parcial</SelectItem>
                      <SelectItem value="Pagado">Pagado</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {paymentStatus !== "Pendiente" && (
              <>
                <FormField
                  control={form.control}
                  name="paymentMethod"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Método de Pago</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-payment-method">
                            <SelectValue placeholder="Selecciona un método" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Efectivo">Efectivo</SelectItem>
                          <SelectItem value="Transferencia">Transferencia</SelectItem>
                          <SelectItem value="Stripe">Stripe</SelectItem>
                          <SelectItem value="Pro-Bono">Pro-Bono (Gratis)</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="amountPaid"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Monto Pagado (MXN)</FormLabel>
                      <FormControl>
                        <Input 
                          type="number" 
                          placeholder="800"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 0)}
                          data-testid="input-amount-paid"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Fecha de Pago</FormLabel>
                      <FormControl>
                        <Input 
                          type="date" 
                          {...field} 
                          data-testid="input-payment-date"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="paymentNotes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Notas (Opcional)</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Notas adicionales sobre el pago..."
                          {...field}
                          data-testid="textarea-payment-notes"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </>
            )}

            <div className="flex gap-2 pt-4">
              <Button 
                type="button" 
                variant="outline" 
                onClick={() => onOpenChange(false)}
                className="flex-1"
                data-testid="button-cancel"
              >
                Cancelar
              </Button>
              <Button 
                type="submit" 
                className="flex-1"
                disabled={updatePaymentMutation.isPending}
                data-testid="button-submit"
              >
                {updatePaymentMutation.isPending ? "Guardando..." : "Guardar"}
              </Button>
            </div>
          </form>
          </Form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
