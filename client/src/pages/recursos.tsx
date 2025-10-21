import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FileText, Music, Search, Share2, Clock } from "lucide-react";
import type { Resource } from "@shared/schema";

export default function RecursosPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { data: resources = [], isLoading } = useQuery<Resource[]>({
    queryKey: ["/api/resources"],
  });

  const filteredResources = resources.filter(resource => {
    const matchesSearch = resource.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         resource.description.toLowerCase().includes(searchTerm.toLowerCase());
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

  const getTierBadge = (tier: string) => {
    const tierConfig = {
      free: { label: "Gratis", variant: "default" as const },
      basic: { label: "Básico", variant: "secondary" as const },
      pro: { label: "Pro", variant: "default" as const },
    };
    const config = tierConfig[tier as keyof typeof tierConfig] || tierConfig.free;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const handleShareWhatsApp = (resource: Resource) => {
    const message = `Hola! Te comparto este recurso: *${resource.title}*\n\n${resource.description}\n\n${resource.fileUrl}`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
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
        <h1 className="text-3xl font-bold mb-2">Biblioteca de Recursos</h1>
        <p className="text-muted-foreground">
          Comparte ejercicios, meditaciones y material educativo con tus clientes
        </p>
      </div>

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
                    {getTierBadge(resource.tier)}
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
                <Button
                  data-testid={`button-share-${resource.id}`}
                  variant="default"
                  className="w-full"
                  onClick={() => handleShareWhatsApp(resource)}
                >
                  <Share2 className="h-4 w-4 mr-2" />
                  Compartir por WhatsApp
                </Button>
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
    </div>
  );
}
