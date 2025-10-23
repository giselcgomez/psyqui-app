import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { FileText, Music, Search, Share2, Clock, Eye, Edit, Trash2, Plus, Upload, MessageCircle, User, X, Copy, MoreVertical } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { BottomNav } from "@/components/bottom-nav";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { ObjectUploader } from "@/components/ObjectUploader";
import type { Resource } from "@shared/schema";

interface ClientInfo {
  clientName: string;
  clientPhone: string;
  appointmentDate: string;
  appointmentTime: string;
}

export default function RecursosPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [previewResource, setPreviewResource] = useState<Resource | null>(null);
  const [editResource, setEditResource] = useState<Resource | null>(null);
  const [deleteResource, setDeleteResource] = useState<Resource | null>(null);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [clientInfo, setClientInfo] = useState<ClientInfo | null>(null);
  const [sharedResource, setSharedResource] = useState<Resource | null>(null);
  const { toast } = useToast();

  // Load client info from sessionStorage on mount
  useEffect(() => {
    const storedClient = sessionStorage.getItem('shareWithClient');
    if (storedClient) {
      setClientInfo(JSON.parse(storedClient));
    }
  }, []);

  // Clear client info
  const clearClientInfo = () => {
    setClientInfo(null);
    setSharedResource(null);
    sessionStorage.removeItem('shareWithClient');
  };

  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ["/api/resources"],
  });

  const { data: user } = useQuery<{ id: string; role: string; subscriptionTier: string }>({
    queryKey: ["/api/auth/me"],
  });

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; updates: Partial<Resource> }) => {
      return await apiRequest("PATCH", `/api/resources/${data.id}`, data.updates);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      toast({
        title: "Recurso actualizado",
        description: "El recurso se actualizó exitosamente",
      });
      setEditResource(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo actualizar el recurso",
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/resources/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      toast({
        title: "Recurso eliminado",
        description: "El recurso se eliminó exitosamente",
      });
      setDeleteResource(null);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo eliminar el recurso",
        variant: "destructive",
      });
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: {
      title: string;
      description: string;
      type: string;
      category: string;
      tier: string;
      fileUrl: string;
      durationMinutes?: number;
    }) => {
      return await apiRequest("POST", "/api/resources", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/resources"] });
      toast({
        title: "Recurso creado",
        description: "El recurso se creó exitosamente",
      });
      setShowAddDialog(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo crear el recurso",
        variant: "destructive",
      });
    },
  });

  const filteredResources = resources.filter(resource => {
    const lowerSearchTerm = searchTerm.toLowerCase();
    
    // Check if searching for "exclusivo" and resource is exclusive (isSystemWide = 0)
    const matchesExclusivo = lowerSearchTerm.includes("exclusivo") && resource.isSystemWide === 0;
    
    const matchesSearch = resource.title.toLowerCase().includes(lowerSearchTerm) ||
                         resource.description.toLowerCase().includes(lowerSearchTerm) ||
                         matchesExclusivo;
    const matchesCategory = selectedCategory === "all" || resource.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = [
    { value: "all", label: "Todos" },
    { value: "respiracion", label: "Respiración" },
    { value: "meditacion", label: "Meditación" },
    { value: "ejercicios", label: "Ejercicios" },
    { value: "psicoeducacion", label: "Psicoeducación" },
  ];

  const getResourceIcon = (type: string) => {
    return type === "pdf" ? <FileText className="h-5 w-5" /> : <Music className="h-5 w-5" />;
  };

  const getTierBadge = (tier: string, isSystemWide?: number) => {
    // Show "Exclusivo" badge for therapist-owned resources (isSystemWide = 0)
    if (isSystemWide === 0) {
      return <Badge variant="outline" className="bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700">Exclusivo</Badge>;
    }
    
    const tierConfig = {
      free: { label: "Gratis", variant: "default" as const },
      basic: { label: "Básico", variant: "secondary" as const },
      pro: { label: "Pro", variant: "default" as const },
    };
    const config = tierConfig[tier as keyof typeof tierConfig] || tierConfig.free;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleCopyLink = (resource: Resource) => {
    const fullUrl = `${window.location.origin}${resource.fileUrl}`;
    const message = `Hola! Te comparto este recurso: *${resource.title}*\n\n${resource.description}\n\n${fullUrl}`;
    
    navigator.clipboard.writeText(message).then(() => {
      // Store shared resource to show WhatsApp button
      setSharedResource(resource);
      
      toast({
        title: "¡Link copiado!",
        description: clientInfo 
          ? "Clic en 'Copiar para WhatsApp' para mensaje personalizado"
          : "El enlace ha sido copiado al portapapeles.",
      });
    }).catch(() => {
      toast({
        title: "Error",
        description: "No se pudo copiar el enlace",
        variant: "destructive",
      });
    });
  };

  const getWhatsAppMessage = () => {
    if (!sharedResource || !clientInfo) return '';

    const fullUrl = `${window.location.origin}${sharedResource.fileUrl}`;
    const clientName = clientInfo.clientName;
    
    return `Hola ${clientName}!

Te comparto este recurso que puede ser de ayuda para ti:

*${sharedResource.title}*

${sharedResource.description}

Puedes acceder aquí: ${fullUrl}

Cualquier duda, me escribes!

Saludos!`;
  };

  const sendViaWhatsApp = () => {
    if (!sharedResource || !clientInfo) return;

    const clientPhone = clientInfo.clientPhone?.replace(/\D/g, '');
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
    
    // Use api.whatsapp.com (official WhatsApp Web API)
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${clientPhone}&text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
    
    toast({
      title: "Abriendo WhatsApp...",
      description: "Si no abre, usa el botón 'Copiar Mensaje'",
    });
  };

  const copyWhatsAppMessage = async () => {
    if (!sharedResource || !clientInfo) return;

    const message = getWhatsAppMessage();

    try {
      await navigator.clipboard.writeText(message);
      toast({
        title: "¡Mensaje copiado!",
        description: "Ahora puedes pegarlo en WhatsApp y enviarlo a " + clientInfo.clientName,
      });
      
      // Clear after copying
      setTimeout(() => {
        setSharedResource(null);
      }, 2000);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo copiar el mensaje",
        variant: "destructive",
      });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Cargando recursos...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <div className="mb-6">
        <div className="flex items-start justify-between mb-2">
          <div>
            <h1 className="text-3xl font-bold">Biblioteca de Recursos</h1>
            <p className="text-muted-foreground mt-2">
              Comparte ejercicios, meditaciones y material educativo con tus clientes
            </p>
          </div>
          <Button
            data-testid="button-add-resource"
            onClick={() => setShowAddDialog(true)}
            className="flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Agregar Recurso
          </Button>
        </div>
      </div>

      {/* Client Info Banner */}
      {clientInfo && (
        <Alert className="mb-6" data-testid="alert-sharing-with-client">
          <User className="h-4 w-4" />
          <AlertDescription className="flex items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <span className="font-medium">Compartiendo con: {clientInfo.clientName}</span>
              <span className="text-muted-foreground ml-2 text-sm">
                • Cita: {clientInfo.appointmentDate} a las {clientInfo.appointmentTime}
              </span>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              {sharedResource && (
                <>
                  <Button
                    className="bg-green-600 hover:bg-green-700 text-white"
                    size="sm"
                    onClick={sendViaWhatsApp}
                    data-testid="button-send-whatsapp"
                  >
                    <MessageCircle className="h-4 w-4 mr-2" />
                    Enviar WhatsApp
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={copyWhatsAppMessage}
                    data-testid="button-copy-whatsapp-message"
                  >
                    <Copy className="h-4 w-4 mr-2" />
                    Copiar Mensaje
                  </Button>
                </>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={clearClientInfo}
                data-testid="button-clear-client"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}


      <div className="mb-6 space-y-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            data-testid="input-search-resources"
            placeholder="Buscar recursos..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
          <TabsList className="w-full justify-start overflow-x-auto">
            {categories.map((cat) => (
              <TabsTrigger
                key={cat.value}
                value={cat.value}
                data-testid={`tab-category-${cat.value}`}
              >
                {cat.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {filteredResources.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground">
              No se encontraron recursos con los filtros seleccionados
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredResources.map((resource) => (
            <Card key={resource.id} data-testid={`card-resource-${resource.id}`} className="hover-elevate">
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    {getResourceIcon(resource.type)}
                    {getTierBadge(resource.tier, resource.isSystemWide)}
                  </div>
                  {resource.durationMinutes && (
                    <div className="flex items-center gap-1 text-sm text-muted-foreground">
                      <Clock className="h-3 w-3" />
                      <span>{resource.durationMinutes} min</span>
                    </div>
                  )}
                </div>
                <CardTitle className="text-lg">{resource.title}</CardTitle>
                <CardDescription className="line-clamp-3">
                  {resource.description}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-2">
                  {/* Primary Action - Compartir */}
                  <Button
                    data-testid={`button-share-${resource.id}`}
                    variant="default"
                    className="flex-1"
                    onClick={() => handleCopyLink(resource)}
                  >
                    <Share2 className="h-4 w-4 mr-2" />
                    Compartir
                  </Button>
                  
                  {/* Overflow Menu */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="icon"
                        data-testid={`button-menu-${resource.id}`}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem
                        onClick={() => setPreviewResource(resource)}
                        data-testid={`button-preview-${resource.id}`}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Ver
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setEditResource(resource)}
                        data-testid={`button-edit-${resource.id}`}
                      >
                        <Edit className="h-4 w-4 mr-2" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeleteResource(resource)}
                        data-testid={`button-delete-${resource.id}`}
                        className="text-red-600 focus:text-red-600"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Eliminar
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {filteredResources.length > 0 && (
        <div className="mt-6 text-center text-sm text-muted-foreground">
          Mostrando {filteredResources.length} de {resources.length} recursos
        </div>
      )}

      {/* Preview Dialog */}
      {previewResource && (
        <Dialog open={!!previewResource} onOpenChange={(open) => !open && setPreviewResource(null)}>
          <DialogContent className="sm:max-w-4xl max-h-[90vh]" data-testid="dialog-resource-preview">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                {getResourceIcon(previewResource.type)}
                {previewResource.title}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">{previewResource.description}</p>
              <div className="flex items-center gap-2 flex-wrap">
                {getTierBadge(previewResource.tier, previewResource.isSystemWide)}
                {previewResource.durationMinutes && (
                  <Badge variant="outline" className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    {previewResource.durationMinutes} min
                  </Badge>
                )}
              </div>
              
              {/* Preview Content */}
              <div className="border rounded-lg overflow-hidden bg-muted/20" style={{ minHeight: "400px" }}>
                {previewResource.type === "pdf" ? (
                  <iframe
                    src={previewResource.fileUrl}
                    className="w-full h-[500px]"
                    title={previewResource.title}
                    data-testid="preview-pdf"
                  />
                ) : (
                  <div className="p-8 flex flex-col items-center justify-center h-[400px]">
                    <Music className="h-16 w-16 text-primary mb-4" />
                    <p className="text-sm text-muted-foreground mb-4">Reproductor de Audio</p>
                    <audio
                      controls
                      className="w-full max-w-md"
                      src={previewResource.fileUrl}
                      data-testid="preview-audio"
                    >
                      Tu navegador no soporta el elemento de audio.
                    </audio>
                  </div>
                )}
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => window.open(previewResource.fileUrl, '_blank')}
                  data-testid="button-download"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Abrir en Nueva Pestaña
                </Button>
                <Button
                  variant="default"
                  className="flex-1"
                  onClick={() => {
                    handleCopyLink(previewResource);
                    setPreviewResource(null);
                  }}
                  data-testid="button-share-from-preview"
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Copiar Link
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Dialog */}
      {editResource && (
        <EditResourceDialog
          resource={editResource}
          open={!!editResource}
          onOpenChange={(open) => !open && setEditResource(null)}
          onSave={(updates) => {
            updateMutation.mutate({ id: editResource.id, updates });
          }}
          isPending={updateMutation.isPending}
          userRole={user?.role || "therapist"}
        />
      )}

      {/* Delete Confirmation Dialog */}
      {deleteResource && (
        <AlertDialog open={!!deleteResource} onOpenChange={(open) => !open && setDeleteResource(null)}>
          <AlertDialogContent data-testid="dialog-delete-resource">
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar recurso?</AlertDialogTitle>
              <AlertDialogDescription>
                Esta acción no se puede deshacer. El recurso "{deleteResource.title}" será eliminado permanentemente.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel data-testid="button-cancel-delete">Cancelar</AlertDialogCancel>
              <AlertDialogAction
                data-testid="button-confirm-delete"
                onClick={() => deleteMutation.mutate(deleteResource.id)}
                disabled={deleteMutation.isPending}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleteMutation.isPending ? "Eliminando..." : "Eliminar"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}

      {/* Add Resource Dialog */}
      {showAddDialog && (
        <AddResourceDialog
          open={showAddDialog}
          onOpenChange={setShowAddDialog}
          onSave={(data) => createMutation.mutate(data)}
          isPending={createMutation.isPending}
          userRole={user?.role || "therapist"}
        />
      )}

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}

function EditResourceDialog({
  resource,
  open,
  onOpenChange,
  onSave,
  isPending,
  userRole,
}: {
  resource: Resource;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (updates: Partial<Resource>) => void;
  isPending: boolean;
  userRole: string;
}) {
  const isAdmin = userRole === "superadmin";
  const [formData, setFormData] = useState({
    title: resource.title,
    description: resource.description,
    category: resource.category,
    tier: resource.tier,
    durationMinutes: resource.durationMinutes?.toString() || "",
    fileUrl: resource.fileUrl,
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Determine file type from extension if file was changed
    let updates: Partial<Resource> = {
      title: formData.title,
      description: formData.description,
      category: formData.category,
      tier: formData.tier,
      durationMinutes: formData.durationMinutes ? parseInt(formData.durationMinutes) : null,
    };

    // If file URL changed, update it and determine new type
    if (formData.fileUrl !== resource.fileUrl) {
      const extension = formData.fileUrl.split('.').pop()?.toLowerCase() || "";
      let type = "pdf";
      if (["mp3", "wav", "ogg"].includes(extension)) {
        type = "audio";
      } else if (["mp4", "webm", "mov"].includes(extension)) {
        type = "video";
      } else if (["jpg", "jpeg", "png", "gif", "webp"].includes(extension)) {
        type = "image";
      }
      updates.fileUrl = formData.fileUrl;
      updates.type = type;
    }

    onSave(updates);
  };

  const handleFileUpload = async () => {
    const response = await fetch("/api/object-storage/get-presigned-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      throw new Error("Failed to get upload URL");
    }

    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.url,
    };
  };

  const handleFileComplete = (result: any) => {
    if (result.successful && result.successful[0]) {
      const uploadedFile = result.successful[0];
      const objectPath = uploadedFile.response?.uploadURL?.split("?")[0] || "";
      setFormData(prev => ({ ...prev, fileUrl: objectPath }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg" data-testid="dialog-edit-resource">
        <DialogHeader>
          <DialogTitle>Editar Recurso</DialogTitle>
          <DialogDescription>
            Actualiza la información del recurso
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-title">Título</Label>
            <Input
              id="edit-title"
              data-testid="input-edit-title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-description">Descripción</Label>
            <Textarea
              id="edit-description"
              data-testid="input-edit-description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              required
              rows={3}
            />
          </div>

          <div className="space-y-2">
            <Label>Archivo (opcional - solo si quieres cambiarlo)</Label>
            <ObjectUploader
              maxNumberOfFiles={1}
              maxFileSize={104857600}
              allowedFileTypes={[
                ".pdf",
                ".jpg", ".jpeg", ".png", ".gif", ".webp",
                ".mp3", ".wav", ".ogg",
                ".mp4", ".webm", ".mov"
              ]}
              onGetUploadParameters={handleFileUpload}
              onComplete={handleFileComplete}
              buttonVariant="outline"
            >
              <Upload className="h-4 w-4 mr-2" />
              {formData.fileUrl !== resource.fileUrl ? "Nuevo archivo cargado ✓" : "Cambiar archivo"}
            </ObjectUploader>
            <p className="text-xs text-muted-foreground">
              Archivo actual: {resource.fileUrl.split('/').pop()}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="edit-category">Categoría</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger id="edit-category" data-testid="select-edit-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="respiracion">Respiración</SelectItem>
                  <SelectItem value="meditacion">Meditación</SelectItem>
                  <SelectItem value="ejercicios">Ejercicios</SelectItem>
                  <SelectItem value="psicoeducacion">Psicoeducación</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-tier">Nivel de Acceso</Label>
              <Select
                value={formData.tier}
                onValueChange={(value) => setFormData(prev => ({ ...prev, tier: value }))}
                disabled={!isAdmin}
              >
                <SelectTrigger id="edit-tier" data-testid="select-edit-tier" className={!isAdmin ? "opacity-60 cursor-not-allowed" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Gratis</SelectItem>
                  <SelectItem value="basic">Básico</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                </SelectContent>
              </Select>
              {!isAdmin && (
                <p className="text-xs text-muted-foreground">
                  Tus recursos son exclusivos y solo tú los puedes ver
                </p>
              )}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="edit-duration">Duración (minutos)</Label>
            <Input
              id="edit-duration"
              data-testid="input-edit-duration"
              type="number"
              value={formData.durationMinutes}
              onChange={(e) => setFormData(prev => ({ ...prev, durationMinutes: e.target.value }))}
              placeholder="Opcional"
            />
          </div>
          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              data-testid="button-cancel-edit"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={isPending}
              data-testid="button-save-edit"
            >
              {isPending ? "Guardando..." : "Guardar Cambios"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddResourceDialog({
  open,
  onOpenChange,
  onSave,
  isPending,
  userRole,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (data: {
    title: string;
    description: string;
    type: string;
    category: string;
    tier: string;
    fileUrl: string;
    durationMinutes?: number;
  }) => void;
  isPending: boolean;
  userRole: string;
}) {
  // Therapists create exclusive resources with tier="basic" (grayed out)
  // Make isAdmin reactive to userRole changes
  const isAdmin = userRole === "superadmin";
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    category: "respiracion",
    tier: "free", // Will be updated by useEffect
    durationMinutes: "",
    fileUrl: "",
  });

  // Update tier when isAdmin changes
  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      tier: isAdmin ? "free" : "basic"
    }));
  }, [isAdmin]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fileUrl) {
      alert("Por favor, sube un archivo primero");
      return;
    }

    // Determine file type from extension
    const extension = formData.fileUrl.split('.').pop()?.toLowerCase() || "";
    let type = "pdf";
    if (["mp3", "wav", "ogg"].includes(extension)) {
      type = "audio";
    } else if (["mp4", "webm", "mov"].includes(extension)) {
      type = "video";
    } else if (["jpg", "jpeg", "png", "gif", "webp"].includes(extension)) {
      type = "image";
    }

    onSave({
      title: formData.title,
      description: formData.description,
      category: formData.category,
      tier: formData.tier,
      type,
      fileUrl: formData.fileUrl,
      durationMinutes: formData.durationMinutes ? parseInt(formData.durationMinutes) : undefined,
    });
  };

  const handleFileUpload = async () => {
    const response = await fetch("/api/object-storage/get-presigned-url", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      throw new Error("Failed to get upload URL");
    }

    const data = await response.json();
    return {
      method: "PUT" as const,
      url: data.url,
    };
  };

  const handleFileComplete = (result: any) => {
    if (result.successful && result.successful[0]) {
      const uploadedFile = result.successful[0];
      const objectPath = uploadedFile.response?.uploadURL?.split("?")[0] || "";
      setFormData(prev => ({ ...prev, fileUrl: objectPath }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto" data-testid="dialog-add-resource">
        <DialogHeader>
          <DialogTitle>Agregar Recurso</DialogTitle>
          <DialogDescription>
            Sube un archivo (PDF, imagen, audio o video) y completa la información
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Archivo</Label>
            <ObjectUploader
              maxNumberOfFiles={1}
              maxFileSize={104857600}
              allowedFileTypes={[
                ".pdf",
                ".jpg", ".jpeg", ".png", ".gif", ".webp",
                ".mp3", ".wav", ".ogg",
                ".mp4", ".webm", ".mov"
              ]}
              onGetUploadParameters={handleFileUpload}
              onComplete={handleFileComplete}
              buttonVariant="outline"
            >
              <Upload className="h-4 w-4 mr-2" />
              {formData.fileUrl ? "Archivo cargado ✓" : "Seleccionar archivo"}
            </ObjectUploader>
            {formData.fileUrl && (
              <p className="text-xs text-muted-foreground">
                Archivo: {formData.fileUrl.split('/').pop()}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="add-title">Título *</Label>
            <Input
              id="add-title"
              data-testid="input-add-title"
              value={formData.title}
              onChange={(e) => setFormData(prev => ({ ...prev, title: e.target.value }))}
              required
              placeholder="Ejercicio de respiración 4-7-8"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="add-description">Descripción *</Label>
            <Textarea
              id="add-description"
              data-testid="input-add-description"
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              required
              rows={3}
              placeholder="Técnica de respiración para reducir ansiedad..."
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="add-category">Categoría *</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger id="add-category" data-testid="select-add-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="respiracion">Respiración</SelectItem>
                  <SelectItem value="meditacion">Meditación</SelectItem>
                  <SelectItem value="ejercicios">Ejercicios</SelectItem>
                  <SelectItem value="psicoeducacion">Psicoeducación</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="add-tier">Nivel de Acceso *</Label>
              <Select
                value={formData.tier}
                onValueChange={(value) => setFormData(prev => ({ ...prev, tier: value }))}
                disabled={!isAdmin}
              >
                <SelectTrigger id="add-tier" data-testid="select-add-tier" className={!isAdmin ? "opacity-60 cursor-not-allowed" : ""}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="free">Gratis</SelectItem>
                  <SelectItem value="basic">Básico</SelectItem>
                  <SelectItem value="pro">Pro</SelectItem>
                </SelectContent>
              </Select>
              {!isAdmin && (
                <p className="text-xs text-muted-foreground">
                  Tus recursos son exclusivos y solo tú los puedes ver
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="add-duration">Duración (minutos)</Label>
            <Input
              id="add-duration"
              data-testid="input-add-duration"
              type="number"
              value={formData.durationMinutes}
              onChange={(e) => setFormData(prev => ({ ...prev, durationMinutes: e.target.value }))}
              placeholder="Opcional - ej: 10"
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
              data-testid="button-cancel-add"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={isPending || !formData.fileUrl}
              data-testid="button-save-add"
            >
              {isPending ? "Creando..." : "Crear Recurso"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
