import { useQuery, useMutation } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, UserPlus, Phone, Mail, Calendar, AlertTriangle, Crown, Edit2, Trash2, Library } from "lucide-react";
import { useState } from "react";
import type { Client, InsertClient } from "@shared/schema";
import { Link, useLocation } from "wouter";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BottomNav } from "@/components/bottom-nav";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PhoneInput } from "@/components/ui/phone-input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { apiRequest } from "@/lib/queryClient";
import { queryClient } from "@/lib/queryClient";

export default function ClientsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [upgradeDialogOpen, setUpgradeDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [formData, setFormData] = useState<Omit<InsertClient, "therapistId">>({
    name: "",
    phone: "",
    email: "",
    notes: "",
    notificationPreferences: "both",
  });
  const { toast } = useToast();
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  const { data: clients, isLoading, error } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });
  
  // Free tier limit: 5 clients
  const FREE_TIER_CLIENT_LIMIT = 5;
  const isFreeTier = user?.subscriptionTier === "free";
  const clientCount = clients?.length || 0;
  const hasReachedLimit = isFreeTier && clientCount >= FREE_TIER_CLIENT_LIMIT;
  
  const handleAddClientClick = () => {
    if (hasReachedLimit) {
      setUpgradeDialogOpen(true);
    } else {
      setDialogOpen(true);
    }
  };

  const createClientMutation = useMutation({
    mutationFn: async (data: Omit<InsertClient, "therapistId">) => {
      const response = await apiRequest("POST", "/api/clients", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setDialogOpen(false);
      setFormData({ name: "", phone: "", email: "", notes: "", notificationPreferences: "both" });
      toast({
        title: "Cliente agregado",
        description: "El cliente ha sido agregado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateClientMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<InsertClient> }) => {
      const response = await apiRequest("PATCH", `/api/clients/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      setEditDialogOpen(false);
      setSelectedClient(null);
      toast({
        title: "Cliente actualizado",
        description: "Los datos del cliente han sido actualizados exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteClientMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/clients/${id}`, undefined);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/clients"] });
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] }); // Also invalidate appointments cache for cascade delete
      setDeleteDialogOpen(false);
      setSelectedClient(null);
      toast({
        title: "Cliente eliminado",
        description: "El cliente ha sido eliminado exitosamente",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast({
        title: "Error",
        description: "El nombre es requerido",
        variant: "destructive",
      });
      return;
    }
    createClientMutation.mutate(formData);
  };

  const handleEditClick = (e: React.MouseEvent, client: Client) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedClient(client);
    setEditDialogOpen(true);
  };

  const handleDeleteClick = (e: React.MouseEvent, client: Client) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedClient(client);
    setDeleteDialogOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient) return;
    updateClientMutation.mutate({
      id: selectedClient.id,
      data: {
        name: selectedClient.name,
        phone: selectedClient.phone,
        email: selectedClient.email,
        notes: selectedClient.notes,
        notificationPreferences: selectedClient.notificationPreferences,
      },
    });
  };

  const handleDeleteConfirm = () => {
    if (!selectedClient) return;
    deleteClientMutation.mutate(selectedClient.id);
  };

  const filteredClients = clients?.filter(client =>
    client.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    client.phone?.toLowerCase().includes(searchQuery.toLowerCase())
  ) || [];

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map(n => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      {/* Header */}
      <header className="gradient-header pt-12 pb-8 px-4">
        <h1 className="text-xl font-semibold text-white" data-testid="text-page-title">
          Mis Clientes
        </h1>
        <p className="text-sm text-white/90 mt-1">
          {clients?.length || 0} clientes activos
        </p>
      </header>

      {/* Main content */}
      <div className="px-4 -mt-6">
        {/* Search and Add */}
        <Card className="rounded-xl shadow-md mb-6 p-4" data-testid="card-search">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, email o teléfono..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
                data-testid="input-search"
              />
            </div>
            <Button 
              size="icon" 
              variant="default" 
              onClick={handleAddClientClick}
              data-testid="button-add-client"
            >
              <UserPlus className="h-4 w-4" />
            </Button>
          </div>
        </Card>

        {/* Clients List */}
        {error ? (
          <Card className="rounded-xl shadow-md p-8">
            <div className="text-center">
              <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-3" />
              <p className="text-destructive font-medium mb-1">Error al cargar los clientes</p>
              <p className="text-muted-foreground text-sm">Por favor, intenta nuevamente más tarde</p>
            </div>
          </Card>
        ) : isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="rounded-xl shadow-sm p-4 animate-pulse">
                <div className="h-16 bg-muted rounded"></div>
              </Card>
            ))}
          </div>
        ) : filteredClients.length > 0 ? (
          <div className="space-y-3">
            {filteredClients.map((client) => (
              <Card 
                key={client.id}
                className="rounded-xl shadow-sm p-4 hover-elevate cursor-pointer"
                data-testid={`card-client-${client.id}`}
                onClick={() => setLocation(`/clientes/${client.id}`)}
              >
                <div className="flex items-start gap-4">
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <span className="text-primary font-semibold text-sm">
                      {getInitials(client.name)}
                    </span>
                  </div>

                  {/* Client Info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-base text-foreground" data-testid={`text-client-name-${client.id}`}>
                      {client.name}
                    </h3>
                    
                    <div className="mt-2 space-y-1">
                      {client.email && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Mail className="h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{client.email}</span>
                        </div>
                      )}
                      {client.phone && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Phone className="h-3 w-3 flex-shrink-0" />
                          <span>{client.phone}</span>
                        </div>
                      )}
                      {client.createdAt && (
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="h-3 w-3 flex-shrink-0" />
                          <span>
                            Cliente desde {format(new Date(client.createdAt), "MMMM yyyy", { locale: es })}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-col gap-2 flex-shrink-0">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        // Store client info in sessionStorage for resources page
                        sessionStorage.setItem('shareWithClient', JSON.stringify({
                          clientName: client.name,
                          clientPhone: client.phone || '',
                          appointmentDate: 'Próxima cita',
                          appointmentTime: '--:--'
                        }));
                        setLocation("/recursos");
                      }}
                      data-testid={`button-library-${client.id}`}
                      className="h-8 w-8 text-blue-600 hover:text-blue-700 dark:text-blue-500 dark:hover:text-blue-400"
                    >
                      <Library className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => handleEditClick(e, client)}
                      data-testid={`button-edit-${client.id}`}
                      className="h-8 w-8"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={(e) => handleDeleteClick(e, client)}
                      data-testid={`button-delete-${client.id}`}
                      className="h-8 w-8 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="rounded-xl shadow-md p-8">
            <div className="text-center">
              <UserPlus className="h-12 w-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-foreground font-medium mb-1">
                {searchQuery ? "No se encontraron clientes" : "No hay clientes registrados"}
              </p>
              <p className="text-muted-foreground text-sm">
                {searchQuery 
                  ? "Intenta con otro término de búsqueda" 
                  : "Agrega tu primer cliente para comenzar"}
              </p>
            </div>
          </Card>
        )}
      </div>

      {/* Add Client Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Agregar Nuevo Cliente</DialogTitle>
            <DialogDescription>
              Ingresa la información del nuevo cliente
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name">Nombre completo *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Ej: Juan Pérez"
                data-testid="input-client-name"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Teléfono</Label>
              <PhoneInput
                value={formData.phone || ""}
                onChange={(value) => setFormData({ ...formData, phone: value })}
                placeholder="5551234567"
                data-testid="input-client-phone"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                value={formData.email || ""}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Ej: juan@example.com"
                data-testid="input-client-email"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="notificationPreferences">Preferencia de Notificaciones</Label>
              <Select
                value={formData.notificationPreferences || "both"}
                onValueChange={(value) => setFormData({ ...formData, notificationPreferences: value })}
              >
                <SelectTrigger id="notificationPreferences" data-testid="select-notification-preferences">
                  <SelectValue placeholder="Selecciona preferencia" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="both">Email + WhatsApp</SelectItem>
                  <SelectItem value="email">Solo Email</SelectItem>
                  <SelectItem value="whatsapp">Solo WhatsApp</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Cómo prefieres recibir recordatorios de citas
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notas médicas</Label>
              <Textarea
                id="notes"
                value={formData.notes || ""}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="Información médica relevante..."
                rows={3}
                data-testid="input-client-notes"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogOpen(false)}
                className="flex-1"
                data-testid="button-cancel"
              >
                Cancelar
              </Button>
              <Button
                type="submit"
                className="flex-1"
                disabled={createClientMutation.isPending}
                data-testid="button-submit"
              >
                {createClientMutation.isPending ? "Guardando..." : "Agregar Cliente"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Client Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Cliente</DialogTitle>
            <DialogDescription>
              Actualiza la información del cliente
            </DialogDescription>
          </DialogHeader>
          {selectedClient && (
            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nombre completo *</Label>
                <Input
                  id="edit-name"
                  value={selectedClient.name}
                  onChange={(e) => setSelectedClient({ ...selectedClient, name: e.target.value })}
                  placeholder="Ej: Juan Pérez"
                  data-testid="input-edit-name"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-phone">Teléfono</Label>
                <PhoneInput
                  value={selectedClient.phone || ""}
                  onChange={(value) => setSelectedClient({ ...selectedClient, phone: value })}
                  placeholder="5551234567"
                  data-testid="input-edit-phone"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={selectedClient.email || ""}
                  onChange={(e) => setSelectedClient({ ...selectedClient, email: e.target.value })}
                  placeholder="Ej: juan@example.com"
                  data-testid="input-edit-email"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-notificationPreferences">Preferencia de Notificaciones</Label>
                <Select
                  value={selectedClient.notificationPreferences || "both"}
                  onValueChange={(value) => setSelectedClient({ ...selectedClient, notificationPreferences: value })}
                >
                  <SelectTrigger id="edit-notificationPreferences" data-testid="select-edit-notification-preferences">
                    <SelectValue placeholder="Selecciona preferencia" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="both">Email + WhatsApp</SelectItem>
                    <SelectItem value="email">Solo Email</SelectItem>
                    <SelectItem value="whatsapp">Solo WhatsApp</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">
                  Cómo prefieres recibir recordatorios de citas
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-notes">Notas médicas</Label>
                <Textarea
                  id="edit-notes"
                  value={selectedClient.notes || ""}
                  onChange={(e) => setSelectedClient({ ...selectedClient, notes: e.target.value })}
                  placeholder="Información médica relevante..."
                  rows={3}
                  data-testid="input-edit-notes"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditDialogOpen(false);
                    setSelectedClient(null);
                  }}
                  className="flex-1"
                  data-testid="button-edit-cancel"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={updateClientMutation.isPending}
                  data-testid="button-edit-submit"
                >
                  {updateClientMutation.isPending ? "Guardando..." : "Guardar Cambios"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Client Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Eliminar cliente?</AlertDialogTitle>
            <AlertDialogDescription>
              Estás a punto de eliminar a <strong>{selectedClient?.name}</strong>.
              Esta acción no se puede deshacer y se eliminarán todas las citas y notas asociadas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-delete-cancel">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-delete-confirm"
            >
              {deleteClientMutation.isPending ? "Eliminando..." : "Eliminar"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Upgrade Dialog */}
      <AlertDialog open={upgradeDialogOpen} onOpenChange={setUpgradeDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-2 mb-2">
              <Crown className="h-6 w-6 text-amber-500" />
              <AlertDialogTitle>Límite Alcanzado - Plan Gratis</AlertDialogTitle>
            </div>
            <AlertDialogDescription className="space-y-3">
              <p>
                Has alcanzado el límite de <strong>{FREE_TIER_CLIENT_LIMIT} clientes</strong> en el plan Gratis.
              </p>
              <p>
                Actualiza a un plan superior para agregar más clientes y desbloquear características premium:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-sm">
                <li><strong>Básico ($299/mes):</strong> 50 clientes + Video llamadas</li>
                <li><strong>Pro ($599/mes):</strong> Clientes ilimitados + AI Co-Terapeuta</li>
                <li><strong>Enterprise ($999/mes):</strong> Multi-terapeuta + Personalización</li>
              </ul>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-upgrade">Cancelar</AlertDialogCancel>
            <AlertDialogAction data-testid="button-upgrade">
              Actualizar Plan
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
