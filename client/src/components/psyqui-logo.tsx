import { Brain } from "lucide-react";

interface PsyquiLogoProps {
  variant?: "full" | "icon" | "text";
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function PsyquiLogo({ variant = "full", size = "md", className = "" }: PsyquiLogoProps) {
  const sizeClasses = {
    sm: {
      icon: "h-5 w-5",
      text: "text-lg",
      container: "gap-1.5",
    },
    md: {
      icon: "h-6 w-6",
      text: "text-xl",
      container: "gap-2",
    },
    lg: {
      icon: "h-8 w-8",
      text: "text-2xl",
      container: "gap-2.5",
    },
  };

  if (variant === "icon") {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <Brain className={`${sizeClasses[size].icon} text-primary`} />
      </div>
    );
  }

  if (variant === "text") {
    return (
      <span className={`font-semibold ${sizeClasses[size].text} ${className}`}>
        Psyqui
      </span>
    );
  }

  return (
    <div className={`flex items-center ${sizeClasses[size].container} ${className}`}>
      <Brain className={`${sizeClasses[size].icon} text-primary`} />
      <span className={`font-semibold ${sizeClasses[size].text}`}>
        Psyqui
      </span>
    </div>
  );
}
