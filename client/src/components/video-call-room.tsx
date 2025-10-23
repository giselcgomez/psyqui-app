import { useState, useEffect, useRef } from "react";
import { MeetingProvider, useMeeting, useParticipant, Constants } from "@videosdk.live/react-sdk";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { 
  Video as VideoIcon, 
  VideoOff, 
  Mic, 
  MicOff, 
  PhoneOff, 
  Monitor,
  MonitorOff,
  Users,
  Copy,
  Check,
  MessageCircle
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

interface VideoCallRoomProps {
  appointmentId: string;
  clientName: string;
  clientPhone?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Controls component inside MeetingProvider
function MeetingControls({ onLeave }: { onLeave: () => void }) {
  const { toast } = useToast();
  const { 
    join, 
    leave, 
    toggleMic, 
    toggleWebcam, 
    toggleScreenShare,
    localMicOn,
    localWebcamOn,
    localScreenShareOn,
    localParticipant,
    participants
  } = useMeeting({
    onMeetingJoined: () => {
      console.log("Meeting joined successfully");
    },
    onMeetingLeft: () => {
      console.log("Meeting left");
      onLeave();
    },
    onError: (error) => {
      console.error("VideoSDK Error:", error);
      if (error.code === "MEDIA_DEVICE_ERROR" || error.code === "PERMISSION_DENIED") {
        toast({
          title: "Permisos requeridos",
          description: "Por favor permite el acceso a tu cámara y micrófono en tu navegador",
          variant: "destructive",
        });
      }
    },
  });

  const [isJoined, setIsJoined] = useState(false);

  const handleJoin = () => {
    join();
    setIsJoined(true);
  };

  const handleLeave = () => {
    leave();
    setIsJoined(false);
  };

  const participantIds = Array.from(participants.keys());

  return (
    <div className="flex flex-col h-full">
      {/* Video Grid */}
      <div className="flex-1 bg-gray-900 rounded-lg overflow-hidden mb-4">
        {!isJoined ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <VideoIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-white mb-2">Sala de Videollamada</h3>
              <p className="text-gray-400 mb-6">Presiona "Unirse" para comenzar la sesión</p>
              <Button onClick={handleJoin} size="lg" data-testid="button-join-call">
                Unirse a la Llamada
              </Button>
            </div>
          </div>
        ) : (
          <div className="h-full grid grid-cols-1 md:grid-cols-2 gap-2 p-4">
            {/* Local participant video */}
            <LocalParticipantView />
            
            {/* Remote participants only (exclude local participant) */}
            {participantIds
              .filter((participantId) => participantId !== localParticipant?.id)
              .map((participantId) => (
                <ParticipantView key={participantId} participantId={participantId} />
              ))}
            
            {participantIds.filter((participantId) => participantId !== localParticipant?.id).length === 0 && (
              <div className="flex items-center justify-center bg-gray-800 rounded-lg">
                <div className="text-center">
                  <Users className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-gray-400">Esperando a que el cliente se una...</p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Controls */}
      {isJoined && (
        <div className="flex items-center justify-center gap-3" data-testid="controls-video">
          <Button
            size="icon"
            variant={localMicOn ? "default" : "destructive"}
            onClick={() => toggleMic()}
            data-testid="button-toggle-mic"
          >
            {localMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </Button>
          
          <Button
            size="icon"
            variant={localWebcamOn ? "default" : "destructive"}
            onClick={() => toggleWebcam()}
            data-testid="button-toggle-camera"
          >
            {localWebcamOn ? <VideoIcon className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
          </Button>
          
          <Button
            size="icon"
            variant={localScreenShareOn ? "default" : "secondary"}
            onClick={() => toggleScreenShare()}
            data-testid="button-toggle-screen"
          >
            {localScreenShareOn ? <Monitor className="h-4 w-4" /> : <MonitorOff className="h-4 w-4" />}
          </Button>
          
          <Button
            size="lg"
            variant="destructive"
            onClick={handleLeave}
            data-testid="button-leave-call"
            className="px-6"
          >
            <PhoneOff className="h-5 w-5 mr-2" />
            <span className="font-semibold">Terminar Sesión</span>
          </Button>
        </div>
      )}
    </div>
  );
}

// Local participant video view
function LocalParticipantView() {
  const { localParticipant, localMicOn, localWebcamOn } = useMeeting();
  const participantData = useParticipant(localParticipant?.id || "");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && participantData.webcamStream) {
      const mediaStream = new MediaStream();
      mediaStream.addTrack(participantData.webcamStream.track);
      videoRef.current.srcObject = mediaStream;
      videoRef.current.play().catch(err => console.error("Error playing local video:", err));
    }
  }, [participantData.webcamStream]);

  return (
    <div className="relative bg-gray-800 rounded-lg overflow-hidden min-h-[300px] h-full" data-testid="video-local">
      {localWebcamOn ? (
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-semibold text-primary-foreground">
                T
              </span>
            </div>
            <p className="text-white font-medium">Terapeuta</p>
          </div>
        </div>
      )}
      
      {/* Mic indicator */}
      <div className="absolute bottom-3 left-3">
        {localMicOn ? (
          <Mic className="h-5 w-5 text-white" />
        ) : (
          <MicOff className="h-5 w-5 text-red-500" />
        )}
      </div>
      
      {/* Name tag */}
      <div className="absolute bottom-3 right-3 bg-black/50 px-2 py-1 rounded">
        <span className="text-white text-sm">Tú</span>
      </div>
    </div>
  );
}

// Remote participant video view
function ParticipantView({ participantId }: { participantId: string }) {
  const { webcamStream, micStream, micOn, webcamOn, displayName } = useParticipant(participantId);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  // Handle video stream
  useEffect(() => {
    if (videoRef.current && webcamStream) {
      const mediaStream = new MediaStream();
      mediaStream.addTrack(webcamStream.track);
      videoRef.current.srcObject = mediaStream;
      videoRef.current.play().catch(err => console.error("Error playing remote video:", err));
    }
  }, [webcamStream]);

  // Handle audio stream - THIS IS THE KEY FOR AUDIO!
  useEffect(() => {
    if (audioRef.current && micStream) {
      const mediaStream = new MediaStream();
      mediaStream.addTrack(micStream.track);
      audioRef.current.srcObject = mediaStream;
      audioRef.current.play().catch(err => console.error("Error playing remote audio:", err));
    }
  }, [micStream]);

  return (
    <div className="relative bg-gray-800 rounded-lg overflow-hidden min-h-[300px] h-full" data-testid={`video-remote-${participantId}`}>
      {webcamOn ? (
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center">
          <div className="text-center">
            <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-semibold text-accent-foreground">
                {displayName?.charAt(0).toUpperCase() || 'C'}
              </span>
            </div>
            <p className="text-white font-medium">{displayName || 'Cliente'}</p>
          </div>
        </div>
      )}
      
      {/* Hidden audio element for remote audio */}
      <audio ref={audioRef} autoPlay />
      
      {/* Mic indicator */}
      <div className="absolute bottom-3 left-3">
        {micOn ? (
          <Mic className="h-5 w-5 text-white" />
        ) : (
          <MicOff className="h-5 w-5 text-red-500" />
        )}
      </div>
      
      {/* Name tag */}
      <div className="absolute bottom-3 right-3 bg-black/50 px-2 py-1 rounded">
        <span className="text-white text-sm">{displayName || 'Cliente'}</span>
      </div>
    </div>
  );
}

// Main VideoCallRoom component
export function VideoCallRoom({ appointmentId, clientName, clientPhone, open, onOpenChange }: VideoCallRoomProps) {
  const [meetingId, setMeetingId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const { toast } = useToast();

  const getClientLink = () => {
    if (!meetingId) return "";
    const baseUrl = window.location.origin;
    return `${baseUrl}/join/${meetingId}`;
  };

  const copyLinkToClipboard = async () => {
    const link = getClientLink();
    try {
      await navigator.clipboard.writeText(link);
      setLinkCopied(true);
      toast({
        title: "Link copiado",
        description: "El enlace de la videollamada se copió al portapapeles",
      });
      setTimeout(() => setLinkCopied(false), 3000);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo copiar el enlace",
        variant: "destructive",
      });
    }
  };

  const getWhatsAppMessage = () => {
    const link = getClientLink();
    return `Hola ${clientName}!

¡Tu sesión de terapia está lista!

Para unirte a la videollamada, haz clic en este enlace:
${link}

Te espero en la sala. Si tienes algún problema para conectarte, escríbeme.

Saludos!`;
  };

  const sendViaWhatsApp = () => {
    if (!clientPhone) {
      toast({
        title: "Teléfono no disponible",
        description: "El cliente no tiene un número de teléfono registrado",
        variant: "destructive",
      });
      return;
    }

    const phoneNumber = clientPhone.replace(/\D/g, '');
    const message = getWhatsAppMessage();
    const encodedMessage = encodeURIComponent(message);
    
    const whatsappUrl = `https://api.whatsapp.com/send?phone=${phoneNumber}&text=${encodedMessage}`;
    
    window.open(whatsappUrl, '_blank');
    
    toast({
      title: "Abriendo WhatsApp...",
      description: "Si no abre, usa el botón 'Copiar Link'",
    });
  };

  useEffect(() => {
    if (open && !meetingId) {
      initializeMeeting();
    }
  }, [open]);

  const initializeMeeting = async () => {
    setIsLoading(true);
    try {
      // Get token
      const tokenResponse = await apiRequest("POST", "/api/videosdk/token");
      const { token: newToken } = await tokenResponse.json();
      
      // Create room
      const roomResponse = await apiRequest("POST", "/api/videosdk/create-room");
      const { roomId } = await roomResponse.json();
      
      setToken(newToken);
      setMeetingId(roomId);
      
      toast({
        title: "Sala creada",
        description: `ID de sala: ${roomId}`,
      });
    } catch (error) {
      console.error("Error initializing meeting:", error);
      toast({
        title: "Error",
        description: "No se pudo iniciar la videollamada. Por favor, intenta nuevamente.",
        variant: "destructive",
      });
      onOpenChange(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setMeetingId(null);
    setToken(null);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl h-[80vh]" data-testid="dialog-video-call">
        <DialogHeader>
          <DialogTitle>Sesión con {clientName}</DialogTitle>
          <DialogDescription>
            {meetingId && (
              <div className="space-y-2 mt-2">
                <p className="text-sm">Comparte este enlace con tu cliente para que se una:</p>
                <div className="flex items-center gap-2">
                  <code className="flex-1 bg-muted px-3 py-2 rounded text-xs break-all">
                    {getClientLink()}
                  </code>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copyLinkToClipboard}
                    data-testid="button-copy-link"
                  >
                    {linkCopied ? (
                      <>
                        <Check className="h-4 w-4 mr-1" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4 mr-1" />
                        Copiar
                      </>
                    )}
                  </Button>
                  {clientPhone && (
                    <Button
                      size="sm"
                      className="bg-green-600 hover:bg-green-700 text-white"
                      onClick={sendViaWhatsApp}
                      data-testid="button-send-whatsapp"
                    >
                      <MessageCircle className="h-4 w-4 mr-1" />
                      WhatsApp
                    </Button>
                  )}
                </div>
              </div>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          {isLoading ? (
            <div className="h-full flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-muted-foreground">Iniciando videollamada...</p>
              </div>
            </div>
          ) : meetingId && token ? (
            <MeetingProvider
              config={{
                meetingId,
                micEnabled: true,
                webcamEnabled: true,
                name: "Terapeuta",
                debugMode: false,
              }}
              token={token}
            >
              <MeetingControls onLeave={handleClose} />
            </MeetingProvider>
          ) : (
            <div className="h-full flex items-center justify-center">
              <p className="text-muted-foreground">Preparando sala de videollamada...</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
