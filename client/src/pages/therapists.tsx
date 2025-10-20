import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Mail, Phone, User, Copy, CheckCircle, XCircle, Clock } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { useToast } from "@/hooks/use-toast";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const invitationSchema = z.object({
  fullName: z.string().min(1, "El nombre completo es requerido"),
  email: z.string().email("Email inválido"),
  phone: z.string().optional(),
  subscriptionTier: z.enum(["free", "basic", "pro", "enterprise"]).default("free"),
});

type InvitationFormData = z.infer<typeof invitationSchema>;

type Therapist = {
  id: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  isActive: number;
  invitationStatus: string | null;
  invitationLink?: string;
  subscriptionTier: string | null;
  subscriptionStatus: string | null;
  createdAt: Date;
};

const tierLabels = {
  free: "Gratis",
  basic: "Básico",
  pro: "Profesional",
  enterprise: "Empresarial",
};

const statusLabels = {
  pending: "Pendiente",
  accepted: "Aceptada",
  expired: "Expirada",
};

export default function TherapistsPage() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [invitationLink, setInvitationLink] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);
  const { toast } = useToast();

  const { data: therapists = [], isLoading } = useQuery<Therapist[]>({
    queryKey: ["/api/therapists"],
  });

  const form = useForm<InvitationFormData>({
    resolver: zodResolver(invitationSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      subscriptionTier: "free",
    },
  });

  const sendInvitation = useMutation({
    mutationFn: async (data: InvitationFormData) => {
      return await apiRequest("POST", "/api/therapists/invite", data);
    },
    onSuccess: (response: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapists"] });
      setInvitationLink(response.invitationLink);
      setEmailSent(response.emailSent || false);
      form.reset();
      
      if (response.emailSent) {
        toast({
          title: "Invitación enviada",
          description: "Se ha enviado el email de invitación y generado el enlace",
        });
      } else {
        toast({
          title: "Invitación creada",
          description: "El email no pudo ser enviado. Comparte el enlace manualmente con el terapeuta.",
          variant: "default",
        });
      }
    },
    onError: (error) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "No se pudo enviar la invitación",
      });
    },
  });

  const onSubmit = (data: InvitationFormData) => {
    sendInvitation.mutate(data);
  };

  const copyInvitationLink = () => {
    if (invitationLink) {
      navigator.clipboard.writeText(invitationLink);
      toast({
        title: "Enlace copiado",
        description: "El enlace de invitación se ha copiado al portapapeles",
      });
    }
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    setInvitationLink(null);
    setEmailSent(false);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center pb-20">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <div className="container max-w-4xl mx-auto px-4 py-6 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold">Gestión de Terapeutas</h1>
            <p className="text-sm text-muted-foreground mt-1">
              Administra los terapeutas y sus suscripciones
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button data-testid="button-register-therapist">
                <UserPlus className="h-4 w-4 mr-2" />
                Invitar Terapeuta
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Invitar Nuevo Terapeuta</DialogTitle>
                <DialogDescription>
                  El terapeuta recibirá un enlace para configurar su cuenta
                </DialogDescription>
              </DialogHeader>
              
              {invitationLink ? (
                <div className="space-y-4">
                  {emailSent ? (
                    <div className="flex items-start gap-3 p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-900 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-green-900 dark:text-green-100">
                          Email enviado exitosamente
                        </p>
                        <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                          El terapeuta recibirá el enlace de invitación en su correo.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start gap-3 p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 rounded-lg">
                      <Mail className="h-5 w-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                          Email no enviado
                        </p>
                        <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
                          Por favor, comparte el enlace manualmente con el terapeuta.
                        </p>
                      </div>
                    </div>
                  )}
                  
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm font-medium mb-2">Enlace de Invitación</p>
                    <div className="flex items-center gap-2">
                      <Input 
                        value={invitationLink} 
                        readOnly 
                        className="text-sm" 
                        data-testid="input-invitation-link"
                      />
                      <Button 
                        onClick={copyInvitationLink} 
                        size="sm" 
                        variant="outline"
                        data-testid="button-copy-link"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    El enlace expira en 7 días.
                  </p>
                  <div className="flex justify-end">
                    <Button onClick={closeDialog} data-testid="button-close">
                      Cerrar
                    </Button>
                  </div>
                </div>
              ) : (
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="fullName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nombre Completo</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Dr./Dra. Nombre Apellido"
                              {...field}
                              data-testid="input-fullName"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input
                              type="email"
                              placeholder="terapeuta@email.com"
                              {...field}
                              data-testid="input-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Teléfono (Opcional)</FormLabel>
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
                      name="subscriptionTier"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Plan de Suscripción</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger data-testid="select-tier">
                                <SelectValue placeholder="Seleccionar plan" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="free">Gratis</SelectItem>
                              <SelectItem value="basic">Básico - $299/mes</SelectItem>
                              <SelectItem value="pro">Profesional - $599/mes</SelectItem>
                              <SelectItem value="enterprise">Empresarial - $999/mes</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex justify-end space-x-2 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={closeDialog}
                        data-testid="button-cancel"
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="submit"
                        disabled={sendInvitation.isPending}
                        data-testid="button-submit"
                      >
                        {sendInvitation.isPending ? "Enviando..." : "Enviar Invitación"}
                      </Button>
                    </div>
                  </form>
                </Form>
              )}
            </DialogContent>
          </Dialog>
        </div>

        {therapists.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <User className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">No hay terapeutas registrados</p>
              <p className="text-sm text-muted-foreground mt-1">
                Usa el botón "Invitar Terapeuta" para crear el primero
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {therapists.map((therapist) => (
              <Card key={therapist.id} data-testid={`card-therapist-${therapist.id}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="h-6 w-6 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{therapist.fullName}</CardTitle>
                        <CardDescription className="mt-1 flex items-center gap-2">
                          {therapist.invitationStatus === "pending" && (
                            <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">
                              <Clock className="h-3 w-3 mr-1" />
                              Invitación Pendiente
                            </Badge>
                          )}
                          {therapist.invitationStatus === "accepted" && therapist.isActive === 1 && (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Activo
                            </Badge>
                          )}
                          {therapist.isActive === 0 && therapist.invitationStatus !== "pending" && (
                            <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">
                              <XCircle className="h-3 w-3 mr-1" />
                              Inactivo
                            </Badge>
                          )}
                        </CardDescription>
                      </div>
                    </div>
                    <Badge variant="secondary">
                      {tierLabels[therapist.subscriptionTier as keyof typeof tierLabels] || "Gratis"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2">
                  {therapist.email && (
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Mail className="h-4 w-4 mr-2" />
                      {therapist.email}
                    </div>
                  )}
                  {therapist.phone && (
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Phone className="h-4 w-4 mr-2" />
                      {therapist.phone}
                    </div>
                  )}
                  {therapist.subscriptionStatus === "trial" && (
                    <Badge variant="outline" className="mt-2">
                      Período de Prueba (30 días)
                    </Badge>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
      <BottomNav />
    </div>
  );
}
