import { useState, useEffect, useRef } from "react";
import { useRoute } from "wouter";
import { MeetingProvider, useMeeting, useParticipant } from "@videosdk.live/react-sdk";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { 
  Video as VideoIcon, 
  VideoOff, 
  Mic, 
  MicOff, 
  PhoneOff, 
  Monitor,
  MonitorOff,
  Users
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

// Controls component for client
function MeetingControls({ onLeave, clientName }: { onLeave: () => void; clientName: string }) {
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
      console.log("Cliente se unió a la reunión");
    },
    onMeetingLeft: () => {
      console.log("Cliente salió de la reunión");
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
      {!isJoined ? (
        <div className="h-full flex items-center justify-center">
          <div className="text-center">
            <VideoIcon className="h-16 w-16 text-primary mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">¡Bienvenido {clientName}!</h3>
            <p className="text-muted-foreground mb-6">Tu terapeuta te está esperando</p>
            <Button onClick={handleJoin} size="lg" data-testid="button-join-call-client">
              Unirse a la Sesión
            </Button>
          </div>
        </div>
      ) : (
        <>
          {/* Video Grid */}
          <div className="flex-1 bg-gray-900 rounded-lg overflow-hidden mb-4">
            <div className="h-full grid grid-cols-1 md:grid-cols-2 gap-2 p-4">
              {/* Local participant video */}
              <LocalParticipantView clientName={clientName} />
              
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
                    <p className="text-gray-400">Esperando a que el terapeuta se una...</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-3" data-testid="controls-video-client">
            <Button
              size="icon"
              variant={localMicOn ? "default" : "destructive"}
              onClick={() => toggleMic()}
              data-testid="button-toggle-mic-client"
            >
              {localMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
            </Button>
            
            <Button
              size="icon"
              variant={localWebcamOn ? "default" : "destructive"}
              onClick={() => toggleWebcam()}
              data-testid="button-toggle-camera-client"
            >
              {localWebcamOn ? <VideoIcon className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
            </Button>
            
            <Button
              size="icon"
              variant={localScreenShareOn ? "default" : "secondary"}
              onClick={() => toggleScreenShare()}
              data-testid="button-toggle-screen-client"
            >
              {localScreenShareOn ? <Monitor className="h-4 w-4" /> : <MonitorOff className="h-4 w-4" />}
            </Button>
            
            <Button
              size="icon"
              variant="destructive"
              onClick={handleLeave}
              data-testid="button-leave-call-client"
            >
              <PhoneOff className="h-4 w-4" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

// Local participant video view
function LocalParticipantView({ clientName }: { clientName: string }) {
  const { localParticipant, localMicOn, localWebcamOn } = useMeeting();
  const participantData = useParticipant(localParticipant?.id || "");
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && participantData.webcamStream) {
      const mediaStream = new MediaStream();
      mediaStream.addTrack(participantData.webcamStream.track);
      videoRef.current.srcObject = mediaStream;
      videoRef.current.play().catch(err => console.error("Error playing video:", err));
    }
  }, [participantData.webcamStream]);

  return (
    <div className="relative bg-gray-800 rounded-lg overflow-hidden min-h-[300px] h-full" data-testid="video-local-client">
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
            <div className="w-20 h-20 bg-accent rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-semibold text-accent-foreground">
                {clientName.charAt(0).toUpperCase()}
              </span>
            </div>
            <p className="text-white font-medium">{clientName}</p>
          </div>
        </div>
      )}
      
      <div className="absolute bottom-3 left-3">
        {localMicOn ? (
          <Mic className="h-5 w-5 text-white" />
        ) : (
          <MicOff className="h-5 w-5 text-red-500" />
        )}
      </div>
      
      <div className="absolute bottom-3 right-3 bg-black/50 px-2 py-1 rounded">
        <span className="text-white text-sm">Tú ({clientName})</span>
      </div>
    </div>
  );
}

// Remote participant video view (therapist)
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
    <div className="relative bg-gray-800 rounded-lg overflow-hidden min-h-[300px] h-full" data-testid={`video-remote-client-${participantId}`}>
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
            <div className="w-20 h-20 bg-primary rounded-full flex items-center justify-center mx-auto mb-3">
              <span className="text-2xl font-semibold text-primary-foreground">
                {displayName?.charAt(0).toUpperCase() || 'T'}
              </span>
            </div>
            <p className="text-white font-medium">{displayName || 'Terapeuta'}</p>
          </div>
        </div>
      )}
      
      {/* Hidden audio element for remote audio */}
      <audio ref={audioRef} autoPlay />
      
      <div className="absolute bottom-3 left-3">
        {micOn ? (
          <Mic className="h-5 w-5 text-white" />
        ) : (
          <MicOff className="h-5 w-5 text-red-500" />
        )}
      </div>
      
      <div className="absolute bottom-3 right-3 bg-black/50 px-2 py-1 rounded">
        <span className="text-white text-sm">{displayName || 'Terapeuta'}</span>
      </div>
    </div>
  );
}

// Main Join Call Page
export default function JoinCallPage() {
  const [, params] = useRoute("/join/:roomId");
  const roomId = params?.roomId;
  const [clientName, setClientName] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [hasJoinedSetup, setHasJoinedSetup] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handleJoinSetup = async () => {
    if (!clientName.trim()) {
      toast({
        title: "Nombre requerido",
        description: "Por favor ingresa tu nombre para unirte",
        variant: "destructive",
      });
      return;
    }

    if (!roomId) {
      toast({
        title: "Error",
        description: "ID de sala no válido",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      // Get token from backend (public endpoint for clients)
      const response = await fetch("/api/videosdk/token/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: clientName }),
      });

      if (!response.ok) {
        throw new Error("No se pudo obtener el token");
      }

      const { token: newToken } = await response.json();
      setToken(newToken);
      setHasJoinedSetup(true);
    } catch (error) {
      console.error("Error joining:", error);
      toast({
        title: "Error",
        description: "No se pudo unir a la sesión. Verifica el enlace e intenta nuevamente.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!roomId) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="p-6 max-w-md w-full text-center">
          <h2 className="text-xl font-semibold mb-2">Enlace no válido</h2>
          <p className="text-muted-foreground">
            El enlace de videollamada no es válido. Por favor solicita un nuevo enlace a tu terapeuta.
          </p>
        </Card>
      </div>
    );
  }

  if (!hasJoinedSetup) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="p-6 max-w-md w-full" data-testid="card-join-setup">
          <div className="text-center mb-6">
            <VideoIcon className="h-12 w-12 text-primary mx-auto mb-3" />
            <h2 className="text-2xl font-semibold mb-2">Unirse a la Sesión</h2>
            <p className="text-muted-foreground">
              Tu terapeuta te invitó a una sesión de videollamada
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label htmlFor="clientName" className="block text-sm font-medium mb-2">
                Tu nombre
              </label>
              <Input
                id="clientName"
                type="text"
                placeholder="Ej: María López"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleJoinSetup()}
                disabled={isLoading}
                data-testid="input-client-name"
              />
            </div>

            <Button
              onClick={handleJoinSetup}
              className="w-full"
              disabled={isLoading || !clientName.trim()}
              data-testid="button-join-setup"
            >
              {isLoading ? "Conectando..." : "Unirse Ahora"}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              Al unirte, aceptas que tu cámara y micrófono puedan activarse
            </p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-4">
      <div className="max-w-6xl mx-auto h-[calc(100vh-2rem)]">
        {token && (
          <MeetingProvider
            config={{
              meetingId: roomId,
              micEnabled: true,
              webcamEnabled: true,
              name: clientName,
              debugMode: false,
            }}
            token={token}
          >
            <MeetingControls onLeave={() => window.location.href = "/"} clientName={clientName} />
          </MeetingProvider>
        )}
      </div>
    </div>
  );
}
