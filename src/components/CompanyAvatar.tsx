import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";

interface CompanyAvatarProps {
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
  onClick?: () => void;
  clickable?: boolean;
  companyName?: string;
}

export function CompanyAvatar({
  size = "md",
  className = "",
  onClick,
  clickable = true,
  companyName = "Empresa"
}: CompanyAvatarProps) {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [imageVersion, setImageVersion] = useState<number>(Date.now());

  const userId = localStorage.getItem("userId");

  // Buscar dados do usuário da API para ter fotoPerfil atualizado
  const { data: apiUserData } = useQuery({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId,
    staleTime: 5000, // Cache curto de 5s
    refetchOnMount: true,
  });

  // Função para atualizar a imagem
  const updateLogoUrl = () => {
    // Tentar buscar da API primeiro
    if (apiUserData && typeof apiUserData === 'object') {
      const data = apiUserData as any;
      if (data.fotoPerfil && userId) {
        const timestamp = Date.now();
        const localImageUrl = `/api/users/${userId}/profile-image?v=${timestamp}`;
        console.log('🖼️ [COMPANY AVATAR] Carregando logo da API:', localImageUrl);
        setLogoUrl(localImageUrl);
        setImageVersion(timestamp);
        return;
      }
    }

    // Fallback para localStorage (caso a API falhe)
    const userData = JSON.parse(localStorage.getItem("userData") || "{}");
    if (userData?.user?.fotoPerfil && userId) {
      const timestamp = Date.now();
      const localImageUrl = `/api/users/${userId}/profile-image?v=${timestamp}`;
      console.log('🖼️ [COMPANY AVATAR] Carregando logo do localStorage:', localImageUrl);
      setLogoUrl(localImageUrl);
      setImageVersion(timestamp);
    } else {
      console.log('🖼️ [COMPANY AVATAR] Nenhuma logo encontrada');
      setLogoUrl(null);
    }
  };

  useEffect(() => {
    updateLogoUrl();
  }, [userId, apiUserData]);

  useEffect(() => {
    // Escutar evento de atualização do profile
    const handleUserDataUpdate = () => {
      console.log('🔄 [COMPANY AVATAR] Recebido evento de atualização');
      setTimeout(updateLogoUrl, 300); // Pequeno delay para garantir que o localStorage foi atualizado
    };

    window.addEventListener('userDataUpdate', handleUserDataUpdate);

    return () => {
      window.removeEventListener('userDataUpdate', handleUserDataUpdate);
    };
  }, []);

  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-16 w-16",
    xl: "h-24 w-24"
  };

  const getInitials = () => {
    if (!companyName.trim()) return "E";

    return companyName
      .split(' ')
      .filter(name => name.length > 0)
      .map(name => name[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const avatarClasses = `${sizeClasses[size]} ${className} ${clickable ? 'cursor-pointer hover:opacity-80 transition-opacity' : ''}`;

  return (
    <Avatar
      className={avatarClasses}
      onClick={onClick}
      data-testid="company-avatar"
    >
      {logoUrl && (
        <AvatarImage
          key={imageVersion}
          src={logoUrl}
          alt={`Logo ${companyName}`}
          className="object-cover"
        />
      )}
      <AvatarFallback className="bg-purple-100 text-purple-600">
        {getInitials()}
      </AvatarFallback>
    </Avatar>
  );
}
