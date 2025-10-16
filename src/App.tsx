import { Switch, Route, useLocation } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";

import '@ionic/react/css/core.css';
import { setupIonicReact } from '@ionic/react';

import { Toaster } from "./components/ui/toaster";
import { TooltipProvider } from "./components/ui/tooltip";
import { AnimatePresence } from "framer-motion";
import { PageTransition } from "./components/PageTransition";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { setupGlobalErrorHandling } from "./utils/errorHandler";
import SplashScreen from "./pages/splash-screen";
import Plans from "./pages/plans";
import Register from "./pages/register";
import DonationFlow from "./pages/donation-flow";
import StripePayment from "./pages/stripe-payment";
import PaymentErrorDemo from "./pages/payment-error-demo";
import TermosServicos from "./pages/termos-servicos";
import Entrar from "./pages/entrar";
import Verify from "./pages/verify";
// Removed VerifyDonation import to maintain stability
import Welcome from "./pages/welcome";
import Sorteio from "./pages/sorteio";
import Noticias from "./pages/noticias";
import Perfil from "./pages/perfil";
import DadosCadastrais from "./pages/dados-cadastrais";
import Pagamentos from "./pages/pagamentos";
import Configuracoes from "./pages/configuracoes";
import Sobre from "./pages/sobre";
import Conselho from "./pages/conselho";

import LeoMartins from "./pages/leo-martins";
import AguardandoAprovacao from "./pages/aguardando-aprovacao";
import Professor from "./pages/professor";
import PecCoordenador from "./pages/pec-coordenador";
import Aluno from "./pages/aluno";
import DevPage from "./pages/dev";
import PatrocinadorDashboard from "./pages/patrocinador-dashboard";
import ChangePlan from "./pages/change-plan";
import CentralAjuda from "./pages/central-ajuda";
import Impacto from "./pages/impacto";
import SorteioAdmin from "./pages/sorteio-admin";
import BeneficiosOnboarding from "./pages/beneficios-onboarding";
import Beneficios from "./pages/beneficios";
import BeneficioDetalhes from "./pages/beneficio-detalhes";
import MissoesSemanais from "./pages/missoes-semanais";
import Missoes from "./pages/missoes";
import DevMarketing from "./pages/dev-marketing";
import CreditCardDemo from "./pages/credit-card-demo";
import MeusLances from "./pages/meus-lances";
import ProtectedRoute from "./components/ProtectedRoute";
import AutoRedirect from "./components/AutoRedirect";
import GritoIntro from "./pages/grito-intro";
import GritoSelection from "./pages/grito-selection";
import GestaoVista from "./pages/gestao-vista";

import NotFound from "./pages/not-found";

// Componente para redirecionamento
function RedirectComponent({ to }: { to: string }) {
  const [, setLocation] = useLocation();
  useEffect(() => {
    setLocation(to);
  }, [to, setLocation]);
  return null;
}

function Router() {
  const [location] = useLocation();

  return (
    <div className="w-full h-full bg-white">
      <AnimatePresence mode="sync">
        <PageTransition key={location}>
          <Switch>
            <Route path="/" component={SplashScreen} />
            <Route path="/splash" component={SplashScreen} />
            <Route path="/plans" component={Plans} />
            <Route path="/register" component={Register} />
            <Route path="/donation-flow" component={DonationFlow} />
            <Route path="/stripe-payment" component={StripePayment} />
            <Route path="/payment-error" component={PaymentErrorDemo} />
            <Route path="/termos-servicos" component={TermosServicos} />
            <Route path="/entrar" component={Entrar} />
            <Route path="/verify" component={Verify} />
            {/* Removed verify-donation route to maintain stability */}

            {/* Novas rotas com proteção */}
            <Route path="/tdoador">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user', 'leo']} routeName="/tdoador">
                  <Welcome />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/educacao">
              {() => (
                <ProtectedRoute allowedRoles={['professor', 'lider', 'professor_lider']} routeName="/educacao">
                  <Professor />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/pec-coordenador">
              {() => (
                <ProtectedRoute allowedRoles={['coordenador_pec']} routeName="/pec-coordenador">
                  <PecCoordenador />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/pec">
              {() => (
                <ProtectedRoute allowedRoles={['coordenador_pec']} routeName="/pec">
                  <PecCoordenador />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/pec/projetos/:projectId">
              {() => (
                <ProtectedRoute allowedRoles={['coordenador_pec']} routeName="/pec/projetos/:projectId">
                  <PecCoordenador />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/pec/atividades/:activityId">
              {() => (
                <ProtectedRoute allowedRoles={['coordenador_pec']} routeName="/pec/atividades/:activityId">
                  <PecCoordenador />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/pec/turmas/:instanceId">
              {() => (
                <ProtectedRoute allowedRoles={['coordenador_pec']} routeName="/pec/turmas/:instanceId">
                  <PecCoordenador />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/administrador">
              {() => (
                <ProtectedRoute allowedRoles={['super_admin', 'leo']} routeName="/administrador">
                  <LeoMartins demoMode={false} />
                </ProtectedRoute>
              )}
            </Route>

            {/* Redirecionamentos das rotas antigas para as novas */}
            <Route path="/welcome">
              {() => <RedirectComponent to="/tdoador" />}
            </Route>
            <Route path="/professor">
              {() => <RedirectComponent to="/educacao" />}
            </Route>
            <Route path="/leo-martins">
              {() => <RedirectComponent to="/administrador" />}
            </Route>

            {/* Rotas protegidas do doador */}
            <Route path="/change-plan">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/change-plan">
                  <ChangePlan />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/beneficios-onboarding">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user', 'leo']} routeName="/beneficios-onboarding">
                  <BeneficiosOnboarding />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/credit-card-demo" component={CreditCardDemo} />

            {/* Fluxo do Grito - após confirmação de pagamento */}
            <Route path="/grito-intro" component={GritoIntro} />
            <Route path="/grito-selection" component={GritoSelection} />

            <Route path="/beneficios">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user', 'leo']} routeName="/beneficios">
                  <Beneficios />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/meus-lances">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/meus-lances">
                  <MeusLances />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/beneficio-detalhes/:id">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user', 'leo']} routeName="/beneficio-detalhes">
                  <BeneficioDetalhes />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/missoes-semanais">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/missoes-semanais">
                  <MissoesSemanais />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/missoes">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/missoes">
                  <Missoes />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/dev-marketing">
              {() => (
                <ProtectedRoute allowedRoles={['super_admin', 'leo', 'dev']} routeName="/dev-marketing">
                  <DevMarketing />
                </ProtectedRoute>
              )}
            </Route>

            {/* Gestão à Vista - Monday.com Integration */}
            <Route path="/gestao-vista">
              {() => (
                <ProtectedRoute allowedRoles={['super_admin', 'leo', 'desenvolvedor', 'conselho']} routeName="/gestao-vista">
                  <GestaoVista />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/sorteio">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/sorteio">
                  <Sorteio />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/noticias" component={Noticias} />

            {/* Redirecionamento temporário de /pedidos para /noticias */}
            <Route path="/pedidos">
              {() => <RedirectComponent to="/noticias" />}
            </Route>
            <Route path="/perfil">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user', 'professor', 'aluno', 'conselho', 'super_admin', 'leo', 'desenvolvedor']} routeName="/perfil">
                  <Perfil />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/dados-cadastrais">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/dados-cadastrais">
                  <DadosCadastrais />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/pagamentos">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/pagamentos">
                  <Pagamentos />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/configuracoes">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/configuracoes">
                  <Configuracoes />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/sobre">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user']} routeName="/sobre">
                  <Sobre />
                </ProtectedRoute>
              )}
            </Route>
            <Route path="/conselho">
              {() => (
                <ProtectedRoute allowedRoles={['conselho', 'conselheiro']} routeName="/conselho">
                  <Conselho />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/aguardando-aprovacao" component={AguardandoAprovacao} />

            <Route path="/aluno">
              {() => (
                <ProtectedRoute allowedRoles={['aluno']} routeName="/aluno">
                  <Aluno />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/patrocinador-dashboard">
              {() => (
                <ProtectedRoute allowedRoles={['patrocinador']} routeName="/patrocinador-dashboard">
                  <PatrocinadorDashboard />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/central-ajuda">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user', 'professor', 'lider', 'aluno', 'conselho', 'super_admin', 'leo', 'admin', 'patrocinador']} routeName="/central-ajuda">
                  <CentralAjuda />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/impacto">
              {() => (
                <ProtectedRoute allowedRoles={['doador', 'user', 'leo']} routeName="/impacto">
                  <Impacto />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/sorteio-admin">
              {() => (
                <ProtectedRoute allowedRoles={['super_admin', 'leo', 'admin']} routeName="/sorteio-admin">
                  <SorteioAdmin />
                </ProtectedRoute>
              )}
            </Route>

            <Route path="/dev" component={DevPage} />
            <Route component={NotFound} />
          </Switch>
        </PageTransition>
      </AnimatePresence>
    </div>
  );
}

setupIonicReact();
function App() {
  useEffect(() => {
    setupGlobalErrorHandling();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ErrorBoundary>
          <AutoRedirect />
          <Toaster />
          <Router />
        </ErrorBoundary>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
