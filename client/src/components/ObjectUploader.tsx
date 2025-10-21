// Reference: blueprint:javascript_object_storage
import { useState, useRef } from "react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Upload, X, Loader2 } from "lucide-react";

interface ObjectUploaderProps {
  maxNumberOfFiles?: number;
  maxFileSize?: number;
  allowedFileTypes?: string[];
  onGetUploadParameters: () => Promise<{
    method: "PUT";
    url: string;
  }>;
  onComplete?: (result: any) => void;
  buttonClassName?: string;
  buttonVariant?: "default" | "outline" | "ghost" | "secondary";
  children: ReactNode;
}

/**
 * A simple file upload component with drag-and-drop support
 */
export function ObjectUploader({
  maxNumberOfFiles = 1,
  maxFileSize = 104857600, // 100MB default
  allowedFileTypes,
  onGetUploadParameters,
  onComplete,
  buttonClassName,
  buttonVariant = "default",
  children,
}: ObjectUploaderProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    // Validate file size
    if (file.size > maxFileSize) {
      alert(`El archivo es demasiado grande. Máximo: ${Math.round(maxFileSize / 1024 / 1024)}MB`);
      return;
    }

    // Validate file type
    if (allowedFileTypes && allowedFileTypes.length > 0) {
      const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!allowedFileTypes.includes(fileExt)) {
        alert(`Tipo de archivo no permitido. Permitidos: ${allowedFileTypes.join(', ')}`);
        return;
      }
    }

    setSelectedFile(file);
    setUploading(true);

    try {
      // Get upload URL
      const { url } = await onGetUploadParameters();

      // Upload file
      const response = await fetch(url, {
        method: "PUT",
        body: file,
        headers: {
          "Content-Type": file.type || "application/octet-stream",
        },
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      // Call onComplete with success
      onComplete?.({
        successful: [{
          response: { uploadURL: url },
          name: file.name,
          size: file.size,
        }],
        failed: [],
      });
    } catch (error) {
      console.error("Upload error:", error);
      alert("Error al subir el archivo");
      setSelectedFile(null);
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      handleFile(files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      handleFile(files[0]);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        accept={allowedFileTypes?.join(',')}
        onChange={handleChange}
        disabled={uploading}
      />

      <Button 
        type="button"
        onClick={() => inputRef.current?.click()}
        className={buttonClassName}
        variant={buttonVariant}
        data-testid="button-upload-resource"
        disabled={uploading}
      >
        {uploading ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Subiendo...
          </>
        ) : (
          children
        )}
      </Button>

      {selectedFile && !uploading && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted p-2 rounded-md">
          <Upload className="h-4 w-4" />
          <span className="flex-1 truncate">{selectedFile.name}</span>
          <span className="text-xs">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</span>
        </div>
      )}

      <div
        onDrop={handleDrop}
        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
        onDragLeave={() => setDragActive(false)}
        className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
          dragActive ? 'border-primary bg-primary/5' : 'border-border'
        } ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
      >
        <p className="text-sm text-muted-foreground">
          O arrastra y suelta un archivo aquí
        </p>
      </div>
    </div>
  );
}
