import { useState } from 'react';
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../lib/queryClient";

interface CheckinCardProps {
  userId: number | null;
  onCheckinComplete?: () => void;
}

export function CheckinCard({ userId, onCheckinComplete }: CheckinCardProps) {
  const [showCheckinModal, setShowCheckinModal] = useState(false);
  const [checkinResult, setCheckinResult] = useState<{ gritosGanhos: number, isDay7: boolean } | null>(null);

  // Query para verificar se pode fazer check-in
  const { data: checkinData, refetch } = useQuery({
    queryKey: ["checkin-status", userId],
    queryFn: async () => {
      if (!userId) return { canCheckin: false };
      try {
        return await apiRequest(`/api/users/${userId}/can-checkin`, {
          method: "GET",
        });
      } catch (error) {
        return { canCheckin: false };
      }
    },
    enabled: !!userId,
    refetchInterval: 2000, // Verificar a cada 2 segundos
    refetchOnMount: true,
  });

  const podeCheckin = checkinData?.canCheckin || false;

  const handleCheckin = async () => {
    if (!userId || !podeCheckin) return;

    try {
      // Executar o check-in
      const result = await apiRequest(`/api/users/${userId}/checkin`, {
        method: "POST",
      });

      if (result.success) {
        refetch();

        // Salvar resultado do checkin para usar na mensagem
        setCheckinResult({
          gritosGanhos: result.gritosGanhos,
          isDay7: result.isDay7
        });

        // Mostrar modal de parabéns
        setShowCheckinModal(true);

        // Fechar automaticamente após 4 segundos
        setTimeout(() => {
          setShowCheckinModal(false);
        }, 4000);

        // Chamar callback se fornecido
        onCheckinComplete?.();
      }
    } catch (error) {
      console.error("Erro ao fazer check-in:", error);
      alert("Erro ao fazer check-in. Tente novamente.");
    }
  };

  return (
    <>
      {/* Card de progresso do check-in - Design unificado */}
      <div className="bg-gradient-to-br from-orange-400 to-yellow-400 rounded-2xl p-4 text-white mb-6">
        <h2 className="text-lg font-bold mb-1 text-white">Progresso do check-in diário</h2>
        <p className="text-xs mb-3 opacity-90">
          Você ganhará pontos extras na sétima vez que fizer check-in a cada semana.
        </p>

        {/* 7 círculos para os dias - Baseado na data de cadastro do usuário */}
        <div className="flex justify-between items-center mb-4 px-1">
          {[1, 2, 3, 4, 5, 6, 7].map((dia) => {
            const diasConsecutivos = checkinData?.diasConsecutivos || 0;
            const diaAtualNoCiclo = checkinData?.diaAtual || 1;
            const isCompleted = dia <= diasConsecutivos;
            const isToday = dia === diaAtualNoCiclo && podeCheckin;
            const isDay7 = dia === 7;

            // Mostrar o dia baseado no progresso personalizado
            const labelDia = (() => {
              if (isToday) return 'Hoje';
              if (dia <= diaAtualNoCiclo) return `Dia ${dia}`;
              return `Dia ${dia}`;
            })();

            return (
              <div key={dia} className="flex flex-col items-center min-w-0 flex-1">
                <div className={`w-10 h-10 rounded-2xl flex flex-col items-center justify-center text-xs font-bold mb-1 ${isCompleted
                    ? 'bg-white/90 text-orange-500'
                    : 'bg-white/30 text-white'
                  }`}>
                  <span className="text-xs">{isDay7 ? '+20' : '+10'}</span>
                </div>
                <span className={`text-xs font-medium truncate ${isToday ? 'text-yellow-200 font-bold' : 'text-white'
                  }`}>
                  {isToday ? 'Hoje' : `Dia ${dia}`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Botão de check-in */}
        <button
          className="w-full bg-white text-orange-500 font-bold py-3 rounded-full text-base"
          onClick={handleCheckin}
          disabled={!podeCheckin}
        >
          {podeCheckin ? "Fazer Check-in" : "Check-in realizado hoje"}
        </button>
      </div>

      {/* Modal de check-in animado - Exatamente igual à imagem */}
      {showCheckinModal && checkinResult && (
        <div className="fixed inset-0 bg-white flex items-center justify-center p-4 z-50">
          <div className="bg-white w-full max-w-sm mx-auto text-center px-6 py-12">
            {/* Logo do Clube do Grito */}
            <div className="mb-6">
              <div className="flex items-center justify-center mb-2">
                <span className="text-2xl font-bold text-red-500">Clube</span>
                <span className="text-2xl font-bold text-yellow-500 ml-1"> do</span>
                <span className="text-2xl font-bold text-red-500 ml-1"> Grito</span>
                <span className="text-2xl ml-2">📢</span>
              </div>
            </div>

            {/* Emoji de fogo */}
            <div className="text-5xl mb-4">🔥</div>

            {/* Título principal */}
            <h2 className="text-2xl font-bold text-black mb-2">Mandou bem!</h2>

            {/* Mensagem do check-in */}
            <p className="text-base text-gray-700 mb-8">
              Check-in feito e<br />
              +{checkinResult.gritosGanhos} Gritos na conta.
            </p>

            {/* Ilustração das pessoas fazendo high-five - Imagem profissional */}
            <div className="mb-8 flex justify-center">
              <img
                src="/attached_assets/HIFH FIVE_Prancheta 1 1_1757421141870.png"
                alt="Pessoas comemorando high-five"
                className="w-48 h-48 object-contain"
                onLoad={() => console.log('High-five image loaded successfully!')}
                onError={(e) => console.log('Error loading high-five image:', e)}
              />
            </div>

            {/* Mensagem final */}
            <p className="text-lg text-gray-700 font-medium">
              Cada passo seu faz barulho!
            </p>
          </div>
        </div>
      )}
    </>
  );
}