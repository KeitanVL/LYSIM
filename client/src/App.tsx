import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AppShell } from "@/components/AppShell";
import { useAuth } from "@/hooks/useAuth";

import NotFound from "@/pages/not-found";
import Auth from "@/pages/Auth";
import Dashboard from "@/pages/Dashboard";
import Realtime from "@/pages/Realtime";
import Attendance from "@/pages/Attendance";
import StudentsManagement from "@/pages/StudentsManagement";
import Devices from "@/pages/Devices";
import Rules from "@/pages/Rules";
import Alerts from "@/pages/Alerts";
import Reports from "@/pages/Reports";
import Settings from "@/pages/Settings";
import Audit from "@/pages/Audit";
import UserManagement from "@/pages/UserManagement";
import GuardianPortal from "@/pages/GuardianPortal";
import DeviceSimulator from "@/pages/DeviceSimulator";

function Router() {
  const { isAuthenticated, isLoading, user } = useAuth();

  return (
    <Switch>
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Auth} />
      ) : user?.role === 'responsavel' ? (
        // Portal específico para responsáveis
        <Route path="/" component={GuardianPortal} />
      ) : (
        // Interface completa para funcionários da escola
        <AppShell>
          <Route path="/" component={Dashboard} />
          <Route path="/realtime" component={Realtime} />
          <Route path="/attendance" component={Attendance} />
          <Route path="/alunos" component={StudentsManagement} />
          <Route path="/devices" component={Devices} />
          <Route path="/rules" component={Rules} />
          <Route path="/alerts" component={Alerts} />
          <Route path="/reports" component={Reports} />
          <Route path="/settings" component={Settings} />
          <Route path="/audit" component={Audit} />
          <Route path="/usuarios" component={UserManagement} />
          <Route path="/simulator" component={DeviceSimulator} />
        </AppShell>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
