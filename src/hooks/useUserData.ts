import { useQuery, useMutation } from '@tanstack/react-query';
import { queryClient } from '../lib/queryClient';

interface UserData {
  nome: string;
  sobrenome: string;
  email: string;
  telefone: string;
  plano: string;
  fotoPerfil?: string;
  role?: string;
}

export function useUserData() {
  // ⭐ VERIFICAR SE É ACESSO DEV PRIMEIRO
  const urlParams = new URLSearchParams(window.location.search);
  const isDevAccess = urlParams.get('dev_access') === 'true';
  const isFromDevPanel = urlParams.get('origin') === 'dev_panel';
  const devPanelActive = localStorage.getItem('dev_panel_active') === 'true';
  const devPanelTimestamp = localStorage.getItem('dev_panel_timestamp');
  const isRecentDevPanel = devPanelTimestamp && (Date.now() - parseInt(devPanelTimestamp)) < 60000;
  
  const isDevMode = (isDevAccess && isFromDevPanel) || (devPanelActive && isRecentDevPanel);
  
  const userId = localStorage.getItem("userId");
  
  const { data: apiUserData, isLoading, error } = useQuery({
    queryKey: [`/api/users/${userId}`],
    enabled: !!userId && !isDevMode, // Desabilitar query se for dev mode
    staleTime: 30000, // Cache for 30 seconds
    retry: 1,
  });

  // Process the API data into our UserData format
  const userData: UserData = (() => {
    // Se é dev mode, retornar dados mock do Leo
    if (isDevMode) {
      console.log('✅ [useUserData] Modo dev detectado - usando dados do Leo');
      return {
        nome: "Leo",
        sobrenome: "Martins",
        email: "leomarttins@institutoogrito.com.br",
        telefone: "31986631203",
        plano: "platinum",
        fotoPerfil: undefined,
        role: "leo"
      };
    }
    
    if (apiUserData && typeof apiUserData === 'object') {
      const data = apiUserData as any;
      // Split the nome field into nome and sobrenome
      const fullName = data.nome || "";
      const nameParts = fullName.split(" ");
      const nome = nameParts[0] || "";
      const sobrenome = nameParts.slice(1).join(" ") || "";
      
      return {
        nome,
        sobrenome,
        email: data.email || "",
        telefone: data.telefone || "",
        plano: data.plano || "eco", // Buscar plano real da API
        fotoPerfil: data.fotoPerfil || undefined,
        role: data.role || undefined
      };
    }
    
    // Fallback to localStorage if API fails or loading
    const userName = localStorage.getItem("userName") || "";
    const nome = userName.split(" ")[0] || "";
    const sobrenome = userName.split(" ").slice(1).join(" ") || "";
    const email = localStorage.getItem("userEmail") || "";
    const telefone = localStorage.getItem("userPhone") || "";
    const plano = localStorage.getItem("userPlan") || "eco";
    const role = localStorage.getItem("userPapel") || undefined;

    return { nome, sobrenome, email, telefone, plano, role };
  })();

  // Update user data mutation
  const updateUserDataMutation = useMutation({
    mutationFn: async (data: Partial<UserData>) => {
      const fullName = `${data.nome || ''} ${data.sobrenome || ''}`.trim();
      
      const response = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: fullName,
          email: data.email,
          telefone: data.telefone
        })
      });

      if (!response.ok) {
        throw new Error('Erro ao atualizar dados');
      }

      return response.json();
    },
    onSuccess: (data, variables) => {
      // Update localStorage
      const fullName = `${variables.nome || ''} ${variables.sobrenome || ''}`.trim();
      localStorage.setItem("userName", fullName);
      if (variables.email) localStorage.setItem("userEmail", variables.email);
      if (variables.telefone) localStorage.setItem("userPhone", variables.telefone);
      
      // Invalidate user query to refetch
      queryClient.invalidateQueries({ queryKey: [`/api/users/${userId}`] });
    }
  });

  const updateUserData = async (data: Partial<UserData>) => {
    await updateUserDataMutation.mutateAsync(data);
  };

  return { userData, isLoading, error, updateUserData };
}