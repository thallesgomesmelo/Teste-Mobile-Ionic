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

import Plans from "./pages/plans";
import AutoRedirect from "./components/AutoRedirect";
import NotFound from "./pages/not-found";

function Router() {
  const [location] = useLocation();

  return (
    <div className="w-full h-full bg-white">
      <AnimatePresence mode="sync">
        <PageTransition key={location}>
          <Switch>
            <Route path="/" component={Plans} />
            <Route path="/plans" component={Plans} />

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
