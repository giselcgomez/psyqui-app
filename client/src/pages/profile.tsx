import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Settings, LogOut, Bell, Lock, HelpCircle, CreditCard, Crown, Zap, Star, Sparkles, Check, X, Globe } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { useAuth } from "@/contexts/auth-context";
import { Link } from "wouter";
import { TIMEZONE_OPTIONS } from "@shared/timezones";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";

const tierInfo = {
  free: {
    name: "Gratis",
    price: "Sin costo",
    icon: User,
    color: "text-gray-600",
    bgColor: "bg-gray-100 dark:bg-gray-800",
    features: [
      { name: "5 clientes máximo", included: true },
      { name: "Gestión básica de citas", included: true },
      { name: "Notas de sesión", included: true },
      { name: "Seguimiento de pagos manual", included: true },
      { name: "Videollamadas", included: false },
      { name: "Pagos con Stripe", included: false },
      { name: "WhatsApp integración", included: false },
      { name: "Biblioteca de recursos", included: false },
    ],
  },
  basic: {
    name: "Básico",
    price: "$299/mes",
    icon: Zap,
    color: "text-blue-600",
    bgColor: "bg-blue-50 dark:bg-blue-950/20",
    features: [
      { name: "Clientes ilimitados", included: true },
      { name: "Todas las funciones gratuitas", included: true },
      { name: "Videollamadas integradas", included: true },
      { name: "Pagos con Stripe (comisión 3%)", included: true },
      { name: "WhatsApp integración", included: true },
      { name: "Biblioteca de recursos", included: true },
      { name: "Tus propias llaves de Stripe", included: false },
      { name: "Transcripción AI", included: false },
    ],
  },
  pro: {
    name: "Profesional",
    price: "$599/mes",
    icon: Crown,
    color: "text-purple-600",
    bgColor: "bg-purple-50 dark:bg-purple-950/20",
    features: [
      { name: "Todas las funciones básicas", included: true },
      { name: "Tus propias llaves de Stripe (sin comisión)", included: true },
      { name: "Transcripción AI de sesiones", included: true },
      { name: "Subir recursos personalizados", included: true },
      { name: "Análisis avanzados", included: true },
      { name: "Soporte prioritario", included: true },
    ],
  },
  enterprise: {
    name: "Empresarial",
    price: "Personalizado",
    icon: Sparkles,
    color: "text-amber-600",
    bgColor: "bg-amber-50 dark:bg-amber-950/20",
    features: [
      { name: "Todas las funciones profesionales", included: true },
      { name: "Marca personalizada", included: true },
      { name: "Integraciones personalizadas", included: true },
      { name: "Gestor de cuenta dedicado", included: true },
      { name: "Certificación HIPAA", included: true },
      { name: "Soporte multi-ubicación", included: true },
    ],
  },
};

export default function ProfilePage() {
  const { user, logout, isSuperAdmin } = useAuth();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const doctorName = user?.fullName || "Usuario";
  const email = user?.email || "Sin email";
  const currentTier = (user?.subscriptionTier || "free") as keyof typeof tierInfo;
  const subscriptionStatus = user?.subscriptionStatus || "trial";
  const [selectedTimezone, setSelectedTimezone] = useState(user?.timezone || "America/Mexico_City");

  // Mutation to update timezone
  const updateTimezoneMutation = useMutation({
    mutationFn: async (timezone: string) => {
      const response = await fetch("/api/user/timezone", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ timezone }),
        credentials: "include",
      });
      if (!response.ok) throw new Error("Failed to update timezone");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({
        title: "Zona horaria actualizada",
        description: "Tu zona horaria se ha actualizado correctamente",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar la zona horaria",
        variant: "destructive",
      });
    },
  });

  const handleTimezoneChange = (timezone: string) => {
    setSelectedTimezone(timezone);
    updateTimezoneMutation.mutate(timezone);
  };

  const settingsOptions = [
    { icon: CreditCard, label: "Configuración de Stripe", testId: "button-stripe-settings", href: "/configuracion" },
    { icon: User, label: "Información Personal", testId: "button-personal-info", href: "#" },
    { icon: Bell, label: "Notificaciones", testId: "button-notifications", href: "#" },
    { icon: Lock, label: "Privacidad y Seguridad", testId: "button-privacy", href: "#" },
    { icon: HelpCircle, label: "Ayuda y Soporte", testId: "button-help", href: "#" },
  ];

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <h1 className="text-xl font-semibold text-white" data-testid="text-page-title">
          Mi Perfil
        </h1>
        <p className="text-sm text-white/90 mt-1" data-testid="text-page-subtitle">
          Configuración y preferencias
        </p>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6">
        {/* Profile Card */}
        <Card className="rounded-xl shadow-md p-6 mb-6" data-testid="card-profile">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-primary/20 flex items-center justify-center">
              <User className="h-8 w-8 text-primary" />
            </div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold text-foreground" data-testid="text-doctor-name">
                {doctorName}
              </h2>
              <p className="text-sm text-muted-foreground" data-testid="text-email">
                {email}
              </p>
            </div>
          </div>
        </Card>

        {/* Timezone Card */}
        <Card className="rounded-xl shadow-md mb-6" data-testid="card-timezone">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Globe className="h-5 w-5 text-primary" />
              Zona Horaria
            </CardTitle>
            <CardDescription>
              Configura tu zona horaria para recibir notificaciones en tu hora local
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Select value={selectedTimezone} onValueChange={handleTimezoneChange}>
              <SelectTrigger className="w-full" data-testid="select-timezone">
                <SelectValue placeholder="Selecciona tu zona horaria" />
              </SelectTrigger>
              <SelectContent>
                {TIMEZONE_OPTIONS.map((group) => (
                  <SelectGroup key={group.label}>
                    <SelectLabel>{group.label}</SelectLabel>
                    {group.options.map((option) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                ))}
              </SelectContent>
            </Select>
            {updateTimezoneMutation.isPending && (
              <p className="text-sm text-muted-foreground mt-2">Actualizando...</p>
            )}
          </CardContent>
        </Card>

        {/* Subscription Card - Only for therapists */}
        {!isSuperAdmin && (
          <Card className="rounded-xl shadow-md mb-6" data-testid="card-subscription">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    {(() => {
                      const TierIcon = tierInfo[currentTier].icon;
                      return <TierIcon className={`h-5 w-5 ${tierInfo[currentTier].color}`} />;
                    })()}
                    Plan {tierInfo[currentTier].name}
                  </CardTitle>
                  <CardDescription className="mt-1">
                    <span className="font-medium">{tierInfo[currentTier].price}</span>
                    {subscriptionStatus === "trial" && (
                      <Badge variant="outline" className="ml-2">
                        Prueba Gratuita 30 días
                      </Badge>
                    )}
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <p className="text-sm font-medium text-muted-foreground">Funciones incluidas en tu plan:</p>
                <div className="space-y-1.5">
                  {tierInfo[currentTier].features.filter(f => f.included).map((feature, index) => (
                    <div key={index} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-green-600 flex-shrink-0" />
                      <span>{feature.name}</span>
                    </div>
                  ))}
                </div>
              </div>
              
              {/* Upgrade CTA - More prominent */}
              {currentTier !== "enterprise" && (
                <div className="border-t pt-4">
                  <div className={`p-5 rounded-lg ${tierInfo[currentTier === "free" ? "basic" : currentTier === "basic" ? "pro" : "enterprise"].bgColor} border-2 border-dashed ${
                    currentTier === "free" ? "border-blue-300" : currentTier === "basic" ? "border-purple-300" : "border-amber-300"
                  }`}>
                    <div className="flex items-start gap-3 mb-3">
                      {(() => {
                        const NextTierIcon = tierInfo[currentTier === "free" ? "basic" : currentTier === "basic" ? "pro" : "enterprise"].icon;
                        return <NextTierIcon className={`h-6 w-6 ${tierInfo[currentTier === "free" ? "basic" : currentTier === "basic" ? "pro" : "enterprise"].color}`} />;
                      })()}
                      <div>
                        <p className="text-base font-semibold mb-1">
                          Mejora tu plan
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {currentTier === "free" 
                            ? "Desbloquea videollamadas, Stripe, WhatsApp y más por $299/mes"
                            : currentTier === "basic"
                            ? "Usa tus llaves de Stripe sin comisión + transcripción AI por $599/mes"
                            : "Marca personalizada, integraciones dedicadas y soporte premium"
                          }
                        </p>
                      </div>
                    </div>
                    <Button size="lg" className="w-full" data-testid="button-upgrade">
                      Ver Todos los Planes
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Settings Options */}
        <Card className="rounded-xl shadow-md p-4 mb-6" data-testid="card-settings">
          <h3 className="text-md font-semibold text-foreground px-2 mb-3">Configuración</h3>
          <div className="space-y-2">
            {settingsOptions.map((option, index) => (
              option.href && option.href !== "#" ? (
                <Link key={index} href={option.href}>
                  <Button
                    variant="ghost"
                    className="w-full justify-start gap-3 h-12"
                    data-testid={option.testId}
                  >
                    <option.icon className="h-5 w-5 text-muted-foreground" />
                    <span className="text-foreground">{option.label}</span>
                  </Button>
                </Link>
              ) : (
                <Button
                  key={index}
                  variant="ghost"
                  className="w-full justify-start gap-3 h-12"
                  data-testid={option.testId}
                >
                  <option.icon className="h-5 w-5 text-muted-foreground" />
                  <span className="text-foreground">{option.label}</span>
                </Button>
              )
            ))}
          </div>
        </Card>

        {/* Logout Button */}
        <Card className="rounded-xl shadow-md p-4" data-testid="card-logout">
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 h-12 text-destructive hover:text-destructive"
            onClick={logout}
            data-testid="button-logout"
          >
            <LogOut className="h-5 w-5" />
            <span>Cerrar Sesión</span>
          </Button>
        </Card>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
