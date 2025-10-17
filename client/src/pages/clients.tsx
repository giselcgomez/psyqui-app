import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, UserPlus, Phone, Mail, Calendar, AlertTriangle } from "lucide-react";
import { useState } from "react";
import type { Client } from "@shared/schema";
import { Link } from "wouter";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { BottomNav } from "@/components/bottom-nav";

export default function ClientsPage() {
  const [searchQuery, setSearchQuery] = useState("");

  const { data: clients, isLoading, error } = useQuery<Client[]>({
    queryKey: ["/api/clients"],
  });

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
            <Button size="icon" variant="default" data-testid="button-add-client">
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
              <Link key={client.id} href={`/clientes/${client.id}`}>
                <Card 
                  className="rounded-xl shadow-sm p-4 hover-elevate active-elevate-2 cursor-pointer"
                  data-testid={`card-client-${client.id}`}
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

                    {/* Notes Badge */}
                    {client.notes && (
                      <Badge variant="secondary" className="flex-shrink-0">
                        Notas
                      </Badge>
                    )}
                  </div>
                </Card>
              </Link>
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

      {/* Bottom Navigation */}
      <BottomNav />
    </div>
  );
}
