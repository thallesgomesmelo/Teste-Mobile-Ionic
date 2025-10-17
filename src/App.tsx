import { IonPage, IonRouterOutlet, setupIonicReact } from '@ionic/react';

import '@ionic/react/css/core.css';
import "@ionic/react/css/structure.css";

import { Switch, Route, useLocation } from "wouter";
import { useEffect } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";


import { Toaster } from "./components/ui/toaster";
import { TooltipProvider } from "./components/ui/tooltip";
import { AnimatePresence } from "framer-motion";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { setupGlobalErrorHandling } from "./utils/errorHandler";

import Plans from "./pages/plans";
import AutoRedirect from "./components/AutoRedirect";
import NotFound from "./pages/not-found";
import DonationFlow from './pages/donation-flow';
import { PageTransition } from './components/PageTransition';

function Router() {
  const [location] = useLocation();

  return (
    <IonRouterOutlet>
      <AnimatePresence mode="sync">
        <PageTransition key={location}>
          <Switch>
            <Route path="/" component={Plans} />
            <Route path="/plans" component={Plans} />
            <Route path="/donation-flow" component={DonationFlow} />

            <Route component={NotFound} />
          </Switch>
        </PageTransition>
      </AnimatePresence>
    </IonRouterOutlet>
  );
}

setupIonicReact();

function App() {
  useEffect(() => {
    setupGlobalErrorHandling();
  }, []);

  return (
    <IonPage>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ErrorBoundary>
            <AutoRedirect />
            <Toaster />
            <Router />
          </ErrorBoundary>
        </TooltipProvider>
      </QueryClientProvider>
    </IonPage>
  );
}

export default App;
