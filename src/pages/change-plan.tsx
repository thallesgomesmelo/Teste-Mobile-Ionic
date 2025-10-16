import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Badge } from "../components/ui/badge";
import Logo from "../components/logo";
import { ArrowLeft, Star, TrendingUp, Heart, ChevronLeft, ChevronRight } from "lucide-react";
import { useToast } from "../hooks/use-toast";
import { apiRequest } from "../lib/queryClient";
import ecoImage from "@assets/O GRITO_ilustracao_personagens-03_1752082053539.png";
import vozImage from "@assets/O GRITO_ilustracao_personagens-05_1752082064753.png";
import gritoImage from "@assets/O GRITO_ilustracao_personagens-06_1752082042712.png";
import platinumImage from "@assets/O GRITO_ilustracao_personagens-04_1754677391961.png";

export default function ChangePlan() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isChanging, setIsChanging] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Estados para o carrossel
  const [currentSlide, setCurrentSlide] = useState(0);
  const carouselRef = useRef<HTMLDivElement>(null);

  // Estados para o modal de valor customizado
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customValue, setCustomValue] = useState('');

  // Estado para modal de confirmação
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [planToChange, setPlanToChange] = useState<string | null>(null);

  useEffect(() => {
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      // Verificar se é acesso de desenvolvedor
      const urlParams = new URLSearchParams(window.location.search);
      const isDevAccess = urlParams.get('dev_access') === 'true';
      const isFromDevPanel = urlParams.get('origin') === 'dev_panel';
      const devSession = sessionStorage.getItem('dev_session') === 'active';
      const userPapel = localStorage.getItem('userPapel');

      // Se é acesso dev, criar dados mockados para demonstração
      if (isDevAccess || isFromDevPanel || devSession || userPapel === 'desenvolvedor') {
        setCurrentUser({
          id: 999,
          nome: "Desenvolvedor - Modo Demo",
          telefone: "+5511999999999",
          email: "dev@clubedogrito.com",
          plano: "eco",
          stripeSubscriptionId: "demo_subscription_id",
          stripeCustomerId: "demo_customer_id"
        });
        setIsLoading(false);
        return;
      }

      const userId = localStorage.getItem("userId");
      if (!userId) {
        setLocation("/");
        return;
      }

      const result = await apiRequest(`/api/users/${userId}`, {
        method: "GET",
      });

      setCurrentUser(result);

      // Debug: verificar status da subscription
      if (result?.stripe_subscription_id) {
        try {
          const statusResponse = await apiRequest("/api/check-subscription-status", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subscriptionId: result.stripe_subscription_id })
          });
          const statusData = await statusResponse.json();
          console.log("🔍 Status da subscription:", statusData);
        } catch (statusError) {
          console.log("❌ Erro ao verificar status:", statusError);
        }
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro ao carregar dados do usuário",
        variant: "destructive",
      });
      setLocation("/welcome");
    } finally {
      setIsLoading(false);
    }
  };

  const plans = [
    {
      id: "eco",
      name: "Eco",
      price: "R$ 9,90",
      description: "Seu Grito começa a se propagar!",
      features: [],
      color: "bg-orange-100 border-orange-500 text-orange-800",
      buttonColor: "bg-orange-600 hover:bg-orange-700",
      image: ecoImage,
    },
    {
      id: "voz",
      name: "Voz",
      price: "R$ 19,90",
      description: "Deixe seu Grito tomar força!",
      features: [],
      color: "bg-blue-100 border-blue-500 text-blue-800",
      buttonColor: "bg-blue-600 hover:bg-blue-700",
      image: vozImage,
    },
    {
      id: "grito",
      name: "O Grito",
      price: "R$ 29,90",
      description: "Seu Grito Ecoa por toda parte!",
      features: [],
      color: "bg-yellow-100 border-yellow-500 text-yellow-800",
      buttonColor: "bg-yellow-600 hover:bg-yellow-700",
      image: gritoImage,
    },
    {
      id: "platinum",
      name: "Platinum",
      price: "Personalizado",
      description: "Valor personalizado para maior impacto",
      features: [],
      color: "bg-purple-100 border-purple-500 text-purple-800",
      buttonColor: "bg-purple-600 hover:bg-purple-700",
      image: platinumImage,
    },
  ];

  const handleChangePlan = async (newPlanId: string) => {
    // Verificar se é modo desenvolvedor
    const urlParams = new URLSearchParams(window.location.search);
    const isDevAccess = urlParams.get('dev_access') === 'true';
    const isFromDevPanel = urlParams.get('origin') === 'dev_panel';
    const devSession = sessionStorage.getItem('dev_session') === 'active';
    const userPapel = localStorage.getItem('userPapel');

    if (isDevAccess || isFromDevPanel || devSession || userPapel === 'desenvolvedor') {
      toast({
        title: "Modo Desenvolvedor",
        description: `Simulação: Plano alterado para ${plans.find(p => p.id === newPlanId)?.name}. Esta é uma demonstração para desenvolvedores.`,
      });
      return;
    }

    // Verificar se usuário tem pelo menos um customer ID (já é doador)
    if (!currentUser?.stripeCustomerId && !currentUser?.stripeSubscriptionId) {
      toast({
        title: "Assinatura Necessária",
        description: "Você precisa fazer sua primeira doação para alterar planos.",
        variant: "destructive",
      });
      setTimeout(() => {
        setLocation("/plans");
      }, 2000);
      return;
    }

    if (newPlanId === currentUser.plano) {
      toast({
        title: "Informação",
        description: "Você já está neste plano!",
      });
      return;
    }

    if (newPlanId === "platinum") {
      setShowCustomModal(true);
      return;
    }

    // Mostrar confirmação antes de alterar plano
    setPlanToChange(newPlanId);
    setShowConfirmModal(true);
  };

  // Função para confirmar mudança de plano
  const confirmChangePlan = async () => {
    if (!planToChange) return;

    setShowConfirmModal(false);
    setIsChanging(true);

    try {
      // ETAPA 1: Agendar mudança de plano (CRÍTICO)
      const result = await apiRequest("/api/schedule-plan-change", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subscriptionId: currentUser.stripeSubscriptionId,
          newPlanId: planToChange,
          userId: currentUser.id,
        }),
      });

      // ✅ Se chegou aqui, o agendamento foi bem-sucedido!
      const effectiveDate = result.changeEffectiveDateFormatted || 'próximo ciclo de cobrança';

      toast({
        title: "Mudança de Plano Agendada!",
        description: `Seu plano será alterado para ${plans.find(p => p.id === planToChange)?.name} em ${effectiveDate}. Não há cobrança imediata.`,
      });

      // ETAPA 2: Atualizar dados do usuário (NÃO CRÍTICO)
      try {
        await apiRequest(`/api/users/${currentUser.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            nome: currentUser.nome,
            telefone: currentUser.telefone,
            plano: planToChange,
          }),
        });

        // Update localStorage only if user update succeeds
        localStorage.setItem("userPlan", planToChange);
      } catch (userUpdateError: any) {
        console.warn("Aviso: Erro ao atualizar dados do usuário (não crítico):", userUpdateError);
        // NÃO falha o processo principal - agendamento já foi feito com sucesso
      }

      setTimeout(() => {
        setLocation("/welcome");
      }, 2000);

    } catch (error: any) {
      console.error("Error changing plan:", error);

      if (error.message.includes("incomplete") || error.message.includes("deve estar ativa")) {
        toast({
          title: "Pagamento Pendente",
          description: "Complete o pagamento da sua assinatura atual antes de alterar o plano.",
          variant: "destructive",
        });
      } else if (error.message.includes("401") || error.message.includes("Unauthorized")) {
        toast({
          title: "Sessão Expirada",
          description: "Faça login novamente para alterar seu plano.",
          variant: "destructive",
        });
        setTimeout(() => {
          setLocation("/");
        }, 1500);
      } else {
        toast({
          title: "Erro ao alterar plano",
          description: "Ocorreu um erro ao alterar seu plano. Tente novamente.",
          variant: "destructive",
        });
      }
    } finally {
      setIsChanging(false);
      setPlanToChange(null);
    }
  };

  // Função para processar valor customizado
  const handleCustomValue = async () => {
    const value = parseFloat(customValue.replace(/[^\d,]/g, '').replace(',', '.'));

    if (value < 30) {
      toast({
        title: "Valor Mínimo",
        description: "Para valores abaixo de R$ 30,00, temos outros planos disponíveis.",
        variant: "destructive",
      });
      return;
    }


    setShowCustomModal(false);
    setIsChanging(true);

    try {
      // Agendar mudança de subscription com valor customizado
      const result = await apiRequest("/api/schedule-plan-change", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subscriptionId: currentUser.stripeSubscriptionId,
          newPlanId: "platinum",
          customAmount: Math.round(value * 100), // Converter para centavos
          userId: currentUser.id,
        }),
      });

      // Update user's plan in database
      await apiRequest(`/api/users/${currentUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          nome: currentUser.nome,
          telefone: currentUser.telefone,
          plano: "platinum",
          valorPersonalizado: value.toFixed(2)
        }),
      });

      // Update localStorage
      localStorage.setItem("userPlan", "platinum");
      localStorage.setItem("customAmount", value.toString());

      // Check if response has schedule information  
      const effectiveDate = result.changeEffectiveDateFormatted || 'próximo ciclo de cobrança';

      toast({
        title: "Mudança de Plano Agendada!",
        description: `Seu plano será alterado para Platinum (R$ ${value.toFixed(2).replace('.', ',')}/mês) em ${effectiveDate}. Não há cobrança imediata.`,
      });

      setTimeout(() => {
        setLocation("/welcome");
      }, 2000);

    } catch (error: any) {
      console.error("Error changing to platinum plan:", error);
      toast({
        title: "Erro ao alterar plano",
        description: "Ocorreu um erro ao alterar seu plano para Platinum. Tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsChanging(false);
    }
  };

  // Função para formatar valor em Real
  const formatCurrency = (value: string) => {
    const numbers = value.replace(/[^\d]/g, '');
    if (numbers === '') return '';

    const formatted = (parseInt(numbers) / 100).toFixed(2);
    return `R$ ${formatted.replace('.', ',')}`;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Logo size="lg" className="mx-auto mb-4" />
          <p className="text-gray-600">Carregando...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header - Clean */}
      <header className="bg-gray-50 py-4">
        <div className="max-w-6xl mx-auto px-4 flex items-center justify-between">
          <Button
            variant="ghost"
            onClick={() => {
              const urlParams = new URLSearchParams(window.location.search);
              const isDevAccess = urlParams.get('dev_access') === 'true';
              const isFromDevPanel = urlParams.get('origin') === 'dev_panel';
              if (isDevAccess || isFromDevPanel) {
                window.close();
              } else {
                setLocation("/welcome");
              }
            }}
            className="p-2"
          >
            <ArrowLeft className="w-5 h-5" />
          </Button>

          <Logo size="md" />

          <div className="w-12"></div> {/* Spacer for centering */}
        </div>
        {currentUser?.nome?.includes("Desenvolvedor") && (
          <div className="text-center mt-2">
            <div className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded inline-block">
              🔧 Modo Desenvolvedor - Demonstração
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Current Plan */}
        <div className="text-center mb-8">
          <h2 className="text-3xl font-bold text-black mb-2">
            Alterar seu Plano
          </h2>
          <p className="text-lg text-gray-600 mb-4">
            Plano atual: <span className="font-semibold">{plans.find(p => p.id === currentUser?.plano)?.name || "Eco"}</span>
          </p>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-2xl mx-auto">
            <div className="flex items-center justify-center text-blue-800">
              <TrendingUp className="w-5 h-5 mr-2" />
              <span className="font-medium">A mudança será aplicada na próxima cobrança</span>
            </div>
          </div>
        </div>

        {/* Plans Carousel */}
        <div className="relative max-w-4xl mx-auto">
          {/* Carousel Navigation Buttons */}
          <button
            onClick={() => {
              const newIndex = Math.max(0, currentSlide - 1);
              setCurrentSlide(newIndex);
              carouselRef.current?.scrollTo({
                left: newIndex * 320,
                behavior: 'smooth'
              });
            }}
            disabled={currentSlide === 0}
            className={`absolute left-0 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg rounded-full p-2 border ${currentSlide === 0 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'
              }`}
          >
            <ChevronLeft className="w-6 h-6" />
          </button>

          <button
            onClick={() => {
              const newIndex = Math.min(plans.length - 1, currentSlide + 1);
              setCurrentSlide(newIndex);
              carouselRef.current?.scrollTo({
                left: newIndex * 320,
                behavior: 'smooth'
              });
            }}
            disabled={currentSlide === plans.length - 1}
            className={`absolute right-0 top-1/2 transform -translate-y-1/2 z-10 bg-white shadow-lg rounded-full p-2 border ${currentSlide === plans.length - 1 ? 'text-gray-300 cursor-not-allowed' : 'text-gray-700 hover:bg-gray-50'
              }`}
          >
            <ChevronRight className="w-6 h-6" />
          </button>

          {/* Carousel Container */}
          <div
            ref={carouselRef}
            className="flex overflow-x-auto scrollbar-hide space-x-4 px-12 py-4"
            style={{ scrollSnapType: 'x mandatory' }}
            onScroll={(e) => {
              const scrollLeft = e.currentTarget.scrollLeft;
              const newIndex = Math.round(scrollLeft / 320);
              setCurrentSlide(newIndex);
            }}
          >
            {plans.map((plan, index) => {
              const isCurrentPlan = plan.id === currentUser?.plano;
              const isPlatinum = plan.id === "platinum";

              // Definir cores específicas baseadas no que foi solicitado
              const cardColors = isCurrentPlan
                ? "bg-gray-100 border-gray-400 text-gray-600" // Plano atual → Cinza
                : plan.color; // Usar as cores específicas definidas nos planos

              const buttonColors = isCurrentPlan
                ? "bg-gray-400 hover:bg-gray-400 cursor-not-allowed" // Plano atual → Cinza
                : plan.buttonColor; // Usar as cores específicas dos botões

              return (
                <Card
                  key={plan.id}
                  className={`relative transition-all duration-200 border-2 flex-shrink-0 w-72 ${cardColors} ${isCurrentPlan ? "" : "hover:shadow-lg hover:scale-105"
                    }`}
                  style={{ scrollSnapAlign: 'start' }}
                >
                  {isCurrentPlan && (
                    <Badge className="absolute -top-2 left-1/2 transform -translate-x-1/2 bg-gray-500">
                      Plano Atual
                    </Badge>
                  )}

                  <CardHeader className="text-center">
                    <div className={`w-20 h-20 rounded-full overflow-hidden mx-auto mb-4 ${isCurrentPlan ? "opacity-60" : ""
                      }`}>
                      <img
                        src={plan.image}
                        alt={`${plan.name} plan`}
                        className={`w-full h-full object-cover ${isCurrentPlan ? "grayscale" : ""
                          }`}
                      />
                    </div>
                    <CardTitle className={`text-xl font-bold ${isCurrentPlan ? "text-gray-500" : ""
                      }`}>{plan.name}</CardTitle>
                    <div className={`text-3xl font-bold ${isCurrentPlan ? "text-gray-500" : "text-black"
                      }`}>{plan.price}</div>
                    {!isPlatinum && <div className={`text-sm ${isCurrentPlan ? "text-gray-400" : "text-gray-600"
                      }`}>/mês</div>}
                    <p className={`text-sm mt-2 ${isCurrentPlan ? "text-gray-400" : "text-gray-600"
                      }`}>{plan.description}</p>
                  </CardHeader>

                  <CardContent>
                    <Button
                      onClick={() => handleChangePlan(plan.id)}
                      disabled={isCurrentPlan || isChanging}
                      className={`w-full ${buttonColors} ${isCurrentPlan ? "opacity-60" : ""
                        }`}
                    >
                      {isChanging ? (
                        "Alterando..."
                      ) : isCurrentPlan ? (
                        "Plano Atual"
                      ) : isPlatinum ? (
                        "Definir Valor"
                      ) : (
                        `Alterar para ${plan.name}`
                      )}
                    </Button>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Carousel Indicators */}
          <div className="flex justify-center mt-6 space-x-2">
            {plans.map((_, index) => (
              <button
                key={index}
                onClick={() => {
                  setCurrentSlide(index);
                  carouselRef.current?.scrollTo({
                    left: index * 320,
                    behavior: 'smooth'
                  });
                }}
                className={`w-3 h-3 rounded-full transition-colors ${index === currentSlide ? 'bg-gray-600' : 'bg-gray-300'
                  }`}
              />
            ))}
          </div>
        </div>

        {/* Modal para Valor Customizado */}
        {showCustomModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex items-center justify-center mb-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden">
                    <img
                      src={platinumImage}
                      alt="Platinum plan"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-center mb-2">Plano Platinum</h3>
                <p className="text-gray-600 text-center mb-6">
                  Defina o valor da sua contribuição mensal personalizada
                </p>

                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Valor mensal
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={customValue}
                      onChange={(e) => setCustomValue(formatCurrency(e.target.value))}
                      placeholder=""
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl text-lg font-semibold text-center focus:border-purple-500 focus:outline-none"
                    />
                  </div>
                  <p className="text-xs text-gray-500 text-center mt-2">
                    Seu valor personalizado para maior impacto social
                  </p>
                </div>

                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowCustomModal(false);
                      setCustomValue('');
                    }}
                    className="flex-1"
                    disabled={isChanging}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={handleCustomValue}
                    disabled={!customValue || isChanging}
                    className="flex-1 bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    {isChanging ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Processando...
                      </div>
                    ) : (
                      "Confirmar Plano"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal de Confirmação */}
        {showConfirmModal && planToChange && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full mx-4">
              <div className="p-6">
                <div className="flex items-center justify-center mb-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden">
                    <img
                      src={plans.find(p => p.id === planToChange)?.image}
                      alt={`${plans.find(p => p.id === planToChange)?.name} plan`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>

                <h3 className="text-2xl font-bold text-center mb-2">Alterar Plano</h3>
                <p className="text-gray-600 text-center mb-6">
                  Tem certeza que deseja alterar seu plano para <strong>{plans.find(p => p.id === planToChange)?.name}</strong>?
                </p>

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-6">
                  <p className="text-sm text-blue-800 text-center">
                    💡 A alteração será aplicada na próxima cobrança
                  </p>
                </div>

                <div className="flex space-x-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowConfirmModal(false);
                      setPlanToChange(null);
                    }}
                    className="flex-1"
                    disabled={isChanging}
                  >
                    Cancelar
                  </Button>
                  <Button
                    onClick={confirmChangePlan}
                    disabled={isChanging}
                    className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                  >
                    {isChanging ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                        Alterando...
                      </div>
                    ) : (
                      "Sim, alterar plano"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Information */}
        <div className="mt-12 max-w-4xl mx-auto">
          <Card className="bg-gradient-to-r from-yellow-50 to-red-50 border-yellow-200">
            <CardHeader>
              <CardTitle className="flex items-center text-gray-900">
                <Heart className="w-5 h-5 mr-2 text-red-500" />
                Como funciona a mudança de plano?
              </CardTitle>
            </CardHeader>
            <CardContent className="text-gray-700">
              <ul className="space-y-2">
                <li className="flex items-start">
                  <Star className="w-4 h-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                  <span><strong>Upgrade:</strong> A diferença será cobrada proporcionalmente hoje</span>
                </li>
                <li className="flex items-start">
                  <Star className="w-4 h-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                  <span><strong>Downgrade:</strong> Você receberá crédito na próxima fatura</span>
                </li>
                <li className="flex items-start">
                  <Star className="w-4 h-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                  <span><strong>Data de cobrança:</strong> Mantém a mesma data do seu plano atual</span>
                </li>
                <li className="flex items-start">
                  <Star className="w-4 h-4 text-yellow-500 mr-2 mt-1 flex-shrink-0" />
                  <span><strong>Cancelamento:</strong> Você pode alterar ou cancelar a qualquer momento</span>
                </li>
              </ul>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}