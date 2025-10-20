import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreditCard, Eye, EyeOff, AlertCircle, CheckCircle2 } from "lucide-react";
import { BottomNav } from "@/components/bottom-nav";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useState } from "react";

interface StripeConfig {
  hasStripeConfigured: boolean;
  stripePublishableKey: string | null;
  stripeSecretKeyMasked: string | null;
}

export default function SettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showSecretKey, setShowSecretKey] = useState(false);
  const [secretKey, setSecretKey] = useState("");
  const [publishableKey, setPublishableKey] = useState("");

  // Fetch current Stripe config
  const { data: config, isLoading } = useQuery<StripeConfig>({
    queryKey: ["/api/therapist/stripe-config"],
  });

  // Mutation to save Stripe config
  const saveConfigMutation = useMutation({
    mutationFn: async (data: { stripeSecretKey: string; stripePublishableKey: string }) => {
      const res = await apiRequest("POST", "/api/therapist/stripe-config", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/therapist/stripe-config"] });
      toast({
        title: "Configuración guardada",
        description: "Tus credenciales de Stripe han sido guardadas exitosamente.",
      });
      setSecretKey("");
      setPublishableKey("");
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "No se pudo guardar la configuración de Stripe",
        variant: "destructive",
      });
    },
  });

  const handleSave = () => {
    if (!secretKey || !publishableKey) {
      toast({
        title: "Campos requeridos",
        description: "Por favor completa ambos campos",
        variant: "destructive",
      });
      return;
    }

    if (!secretKey.startsWith("sk_")) {
      toast({
        title: "Secret Key inválida",
        description: "La Secret Key debe comenzar con 'sk_'",
        variant: "destructive",
      });
      return;
    }

    if (!publishableKey.startsWith("pk_")) {
      toast({
        title: "Publishable Key inválida",
        description: "La Publishable Key debe comenzar con 'pk_'",
        variant: "destructive",
      });
      return;
    }

    saveConfigMutation.mutate({
      stripeSecretKey: secretKey,
      stripePublishableKey: publishableKey,
    });
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <h1 className="text-xl font-semibold text-white" data-testid="text-page-title">
          Configuración de Stripe
        </h1>
        <p className="text-sm text-white/90 mt-1" data-testid="text-page-subtitle">
          Conecta tu cuenta de Stripe para recibir pagos
        </p>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6">
        {/* Status Card */}
        {!isLoading && (
          <Card className="rounded-xl shadow-md p-4 mb-6" data-testid="card-stripe-status">
            {config?.hasStripeConfigured ? (
              <div className="flex items-center gap-3 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="h-5 w-5" />
                <div>
                  <p className="font-medium">Stripe Configurado</p>
                  <p className="text-sm text-muted-foreground">
                    Ya puedes generar links de pago
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-orange-600 dark:text-orange-400">
                <AlertCircle className="h-5 w-5" />
                <div>
                  <p className="font-medium">Stripe No Configurado</p>
                  <p className="text-sm text-muted-foreground">
                    Configura Stripe para poder cobrar a tus pacientes
                  </p>
                </div>
              </div>
            )}
          </Card>
        )}

        {/* Instructions Card */}
        <Card className="rounded-xl shadow-md p-6 mb-6" data-testid="card-instructions">
          <div className="flex items-start gap-3 mb-4">
            <CreditCard className="h-6 w-6 text-primary mt-0.5" />
            <div>
              <h3 className="text-md font-semibold text-foreground mb-2">
                ¿Cómo obtener tus keys de Stripe?
              </h3>
              <ol className="space-y-2 text-sm text-muted-foreground">
                <li>1. Crea una cuenta en <a href="https://stripe.com" target="_blank" rel="noopener noreferrer" className="text-primary underline">stripe.com</a></li>
                <li>2. Ve a Dashboard → Developers → API keys</li>
                <li>3. Copia tu "Secret key" y "Publishable key"</li>
                <li>4. Pega las keys aquí abajo</li>
              </ol>
            </div>
          </div>
        </Card>

        {/* Current Configuration */}
        {config?.hasStripeConfigured && (
          <Card className="rounded-xl shadow-md p-6 mb-6" data-testid="card-current-config">
            <h3 className="text-md font-semibold text-foreground mb-4">Configuración Actual</h3>
            <div className="space-y-3">
              <div>
                <Label className="text-sm text-muted-foreground">Publishable Key</Label>
                <p className="text-sm font-mono text-foreground mt-1" data-testid="text-current-publishable-key">
                  {config.stripePublishableKey}
                </p>
              </div>
              <div>
                <Label className="text-sm text-muted-foreground">Secret Key</Label>
                <p className="text-sm font-mono text-foreground mt-1" data-testid="text-current-secret-key">
                  {config.stripeSecretKeyMasked}
                </p>
              </div>
            </div>
          </Card>
        )}

        {/* Configuration Form */}
        <Card className="rounded-xl shadow-md p-6" data-testid="card-stripe-form">
          <h3 className="text-md font-semibold text-foreground mb-4">
            {config?.hasStripeConfigured ? "Actualizar Keys" : "Configurar Stripe"}
          </h3>
          <div className="space-y-4">
            {/* Publishable Key */}
            <div>
              <Label htmlFor="publishable-key">Publishable Key</Label>
              <Input
                id="publishable-key"
                type="text"
                placeholder="pk_test_..."
                value={publishableKey}
                onChange={(e) => setPublishableKey(e.target.value)}
                className="font-mono text-sm"
                data-testid="input-publishable-key"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Comienza con "pk_"
              </p>
            </div>

            {/* Secret Key */}
            <div>
              <Label htmlFor="secret-key">Secret Key</Label>
              <div className="relative">
                <Input
                  id="secret-key"
                  type={showSecretKey ? "text" : "password"}
                  placeholder="sk_test_..."
                  value={secretKey}
                  onChange={(e) => setSecretKey(e.target.value)}
                  className="font-mono text-sm pr-10"
                  data-testid="input-secret-key"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowSecretKey(!showSecretKey)}
                  data-testid="button-toggle-secret-key"
                >
                  {showSecretKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Comienza con "sk_"
              </p>
            </div>

            {/* Save Button */}
            <Button
              onClick={handleSave}
              disabled={saveConfigMutation.isPending}
              className="w-full"
              data-testid="button-save-stripe-config"
            >
              {saveConfigMutation.isPending ? "Guardando..." : "Guardar Configuración"}
            </Button>
          </div>
        </Card>
      </div>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
