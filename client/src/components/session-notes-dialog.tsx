import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { sessionNoteFormSchema, type SessionNoteFormData, type SessionNote } from "@shared/schema";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { FileText } from "lucide-react";

interface SessionNotesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  appointmentId: string;
  clientId: string;
  clientName: string;
}

export function SessionNotesDialog({
  open,
  onOpenChange,
  appointmentId,
  clientId,
  clientName,
}: SessionNotesDialogProps) {
  const [isEditing, setIsEditing] = useState(false);

  const { data: existingNote, error } = useQuery<SessionNote>({
    queryKey: ["/api/notes/appointment", appointmentId],
    enabled: open,
    retry: false,
  });

  const form = useForm<SessionNoteFormData>({
    resolver: zodResolver(sessionNoteFormSchema),
    defaultValues: {
      appointmentId,
      clientId,
      notes: "",
      diagnosis: "",
      treatmentPlan: "",
      followUpNotes: "",
    },
  });

  useEffect(() => {
    if (open) {
      if (existingNote) {
        form.reset({
          appointmentId,
          clientId,
          notes: existingNote.notes || "",
          diagnosis: existingNote.diagnosis || "",
          treatmentPlan: existingNote.treatmentPlan || "",
          followUpNotes: existingNote.followUpNotes || "",
        });
        setIsEditing(false);
      } else {
        form.reset({
          appointmentId,
          clientId,
          notes: "",
          diagnosis: "",
          treatmentPlan: "",
          followUpNotes: "",
        });
        setIsEditing(true);
      }
    }
  }, [open, existingNote, appointmentId, clientId, form]);

  const createNoteMutation = useMutation({
    mutationFn: async (data: SessionNoteFormData) => {
      return await apiRequest("POST", "/api/notes", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notes/appointment", appointmentId] });
      setIsEditing(false);
      onOpenChange(false);
    },
  });

  const updateNoteMutation = useMutation({
    mutationFn: async (data: Partial<SessionNoteFormData>) => {
      if (!existingNote?.id) return;
      return await apiRequest("PATCH", `/api/notes/${existingNote.id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/notes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/notes/appointment", appointmentId] });
      setIsEditing(false);
      onOpenChange(false);
    },
  });

  const onSubmit = (data: SessionNoteFormData) => {
    if (existingNote) {
      updateNoteMutation.mutate(data);
    } else {
      createNoteMutation.mutate(data);
    }
  };

  const handleEdit = () => {
    setIsEditing(true);
    form.reset({
      appointmentId,
      clientId,
      notes: existingNote?.notes || "",
      diagnosis: existingNote?.diagnosis || "",
      treatmentPlan: existingNote?.treatmentPlan || "",
      followUpNotes: existingNote?.followUpNotes || "",
    });
  };

  const hasNotes = existingNote && !isEditing;
  const isPending = createNoteMutation.isPending || updateNoteMutation.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="dialog-session-notes">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <FileText className="h-5 w-5 text-primary" />
            Notas de Sesión - {clientName}
          </DialogTitle>
        </DialogHeader>

        {hasNotes ? (
          <div className="space-y-6">
            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">Notas Clínicas</h3>
              <p className="text-sm whitespace-pre-wrap" data-testid="text-notes-display">
                {existingNote.notes || "Sin notas"}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">Diagnóstico</h3>
              <p className="text-sm whitespace-pre-wrap" data-testid="text-diagnosis-display">
                {existingNote.diagnosis || "Sin diagnóstico"}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">Plan de Tratamiento</h3>
              <p className="text-sm whitespace-pre-wrap" data-testid="text-treatment-display">
                {existingNote.treatmentPlan || "Sin plan de tratamiento"}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-sm text-muted-foreground mb-2">Notas de Seguimiento</h3>
              <p className="text-sm whitespace-pre-wrap" data-testid="text-followup-display">
                {existingNote.followUpNotes || "Sin notas de seguimiento"}
              </p>
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => onOpenChange(false)} data-testid="button-close">
                Cerrar
              </Button>
              <Button onClick={handleEdit} data-testid="button-edit">
                Editar
              </Button>
            </div>
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notas Clínicas</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Observaciones de la sesión, comportamiento del paciente, temas discutidos..."
                        className="min-h-[120px]"
                        data-testid="input-notes"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="diagnosis"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Diagnóstico</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Diagnóstico clínico, evaluación del estado mental..."
                        className="min-h-[80px]"
                        data-testid="input-diagnosis"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="treatmentPlan"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Plan de Tratamiento</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Objetivos terapéuticos, intervenciones planificadas, estrategias..."
                        className="min-h-[80px]"
                        data-testid="input-treatment-plan"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="followUpNotes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notas de Seguimiento</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Tareas asignadas, próximos pasos, recordatorios para la siguiente sesión..."
                        className="min-h-[80px]"
                        data-testid="input-followup-notes"
                        {...field}
                        value={field.value || ""}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    if (existingNote) {
                      setIsEditing(false);
                    } else {
                      onOpenChange(false);
                    }
                  }}
                  disabled={isPending}
                  data-testid="button-cancel"
                >
                  Cancelar
                </Button>
                <Button type="submit" disabled={isPending} data-testid="button-save">
                  {isPending ? "Guardando..." : existingNote ? "Actualizar" : "Guardar"}
                </Button>
              </div>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}
