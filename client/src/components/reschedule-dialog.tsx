import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Calendar } from "lucide-react";
import type { Appointment } from "@shared/schema";

interface RescheduleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointment: Appointment;
}

export function RescheduleDialog({ open, onOpenChange, appointment }: RescheduleDialogProps) {
  const { toast } = useToast();
  const [newDate, setNewDate] = useState(appointment.date);
  const [newTime, setNewTime] = useState(appointment.time);

  const rescheduleMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("PATCH", `/api/appointments/${appointment.id}`, {
        date: newDate,
        time: newTime,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/stats"] });
      toast({
        title: "Cita reprogramada",
        description: `Nueva fecha: ${format(new Date(newDate + 'T00:00:00'), "d 'de' MMMM", { locale: require("date-fns/locale/es") })} a las ${newTime}`,
      });
      onOpenChange(false);
    },
    onError: () => {
      toast({
        title: "Error",
        description: "No se pudo reprogramar la cita. Intenta nuevamente",
        variant: "destructive",
      });
    },
  });

  const handleReschedule = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate that date and time are set
    if (!newDate || !newTime) {
      toast({
        title: "Error",
        description: "Debes seleccionar fecha y hora",
        variant: "destructive",
      });
      return;
    }

    rescheduleMutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]" data-testid="dialog-reschedule">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-primary" />
            Reprogramar Cita
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleReschedule} className="space-y-4">
          <div className="space-y-2">
            <div className="p-3 bg-muted rounded-lg">
              <p className="text-sm font-medium text-foreground">
                {appointment.clientName}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Fecha actual: {format(new Date(appointment.date + 'T00:00:00'), "d 'de' MMMM, yyyy", { locale: require("date-fns/locale/es") })} a las {appointment.time}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-date">Nueva Fecha</Label>
            <Input
              id="new-date"
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              data-testid="input-reschedule-date"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="new-time">Nueva Hora</Label>
            <Input
              id="new-time"
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              data-testid="input-reschedule-time"
              required
            />
          </div>

          <div className="flex gap-2 pt-4">
            <Button 
              type="button" 
              variant="outline" 
              onClick={() => onOpenChange(false)}
              className="flex-1"
              data-testid="button-reschedule-cancel"
            >
              Cancelar
            </Button>
            <Button 
              type="submit" 
              className="flex-1"
              disabled={rescheduleMutation.isPending}
              data-testid="button-reschedule-confirm"
            >
              {rescheduleMutation.isPending ? "Guardando..." : "Reprogramar"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
