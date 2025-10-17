import { cn } from "../lib/utils";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function Logo({ size = "md", className }: LogoProps) {
  const sizeClasses = {
    sm: "h-36 w-40",
    md: "h-44 w-48",
    lg: "h-48 w-52",
  };

  return (
    <div className={cn("flex items-center justify-center", className)}>
      <img
        src="public/icons/icon-192.png"
        alt="Clube do Grito"
        className={cn("object-contain", sizeClasses[size])}
      />
    </div>
  );
}
