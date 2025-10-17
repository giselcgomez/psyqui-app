import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const passwordSchema = z.object({
  username: z.string().min(3, "El usuario debe tener al menos 3 caracteres"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Las contraseñas no coinciden",
  path: ["confirmPassword"],
});

type PasswordFormData = z.infer<typeof passwordSchema>;

type InvitationData = {
  fullName: string;
  subscriptionTier: string;
  expired: boolean;
};

export default function AcceptInvitationPage() {
  const [, params] = useRoute("/accept-invitation/:token");
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const token = params?.token;

  const { data: invitation, isLoading, error } = useQuery<InvitationData>({
    queryKey: ["/api/auth/verify-invitation", token],
    enabled: !!token,
  });

  const form = useForm<PasswordFormData>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      username: "",
      password: "",
      confirmPassword: "",
    },
  });

  const acceptInvitation = useMutation({
    mutationFn: async (data: PasswordFormData) => {
      return await apiRequest("POST", "/api/auth/accept-invitation", {
        token,
        username: data.username,
        password: data.password,
      });
    },
    onSuccess: () => {
      toast({
        title: "¡Cuenta activada!",
        description: "Tu cuenta ha sido creada exitosamente. Redirigiendo al login...",
      });
      setTimeout(() => {
        setLocation("/login");
      }, 2000);
    },
    onError: (error: any) => {
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "No se pudo activar la cuenta",
      });
    },
  });

  const onSubmit = (data: PasswordFormData) => {
    acceptInvitation.mutate(data);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardContent className="pt-6 text-center">
            <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary mb-4" />
            <p className="text-muted-foreground">Verificando invitación...</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !invitation || invitation.expired) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Card className="w-full max-w-md mx-4">
          <CardHeader>
            <div className="flex items-center justify-center mb-4">
              <XCircle className="h-16 w-16 text-destructive" />
            </div>
            <CardTitle className="text-center">Invitación Inválida</CardTitle>
            <CardDescription className="text-center">
              {invitation?.expired 
                ? "Esta invitación ha expirado. Por favor, contacta al administrador para recibir una nueva."
                : "El enlace de invitación no es válido o ya ha sido utilizado."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => setLocation("/login")} className="w-full" data-testid="button-go-login">
              Ir al Login
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <div className="flex items-center justify-center mb-4">
            <CheckCircle2 className="h-16 w-16 text-green-500" />
          </div>
          <CardTitle className="text-center">¡Bienvenido/a!</CardTitle>
          <CardDescription className="text-center">
            Has sido invitado/a a unirte como terapeuta. Configura tu cuenta a continuación.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-6 p-4 bg-muted rounded-lg">
            <p className="text-sm font-medium mb-1">Nombre</p>
            <p className="text-sm text-muted-foreground">{invitation.fullName}</p>
            <p className="text-sm font-medium mt-2 mb-1">Plan</p>
            <p className="text-sm text-muted-foreground">
              {invitation.subscriptionTier === "free" && "Gratis"}
              {invitation.subscriptionTier === "basic" && "Básico - $299/mes"}
              {invitation.subscriptionTier === "pro" && "Profesional - $599/mes"}
              {invitation.subscriptionTier === "enterprise" && "Empresarial - $999/mes"}
            </p>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Usuario</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Elige tu nombre de usuario"
                        {...field}
                        data-testid="input-username"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Contraseña</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Mínimo 6 caracteres"
                        {...field}
                        data-testid="input-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="confirmPassword"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Confirmar Contraseña</FormLabel>
                    <FormControl>
                      <Input
                        type="password"
                        placeholder="Repite tu contraseña"
                        {...field}
                        data-testid="input-confirm-password"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <Button
                type="submit"
                className="w-full"
                disabled={acceptInvitation.isPending}
                data-testid="button-activate"
              >
                {acceptInvitation.isPending ? "Activando..." : "Activar Cuenta"}
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>
    </div>
  );
}
