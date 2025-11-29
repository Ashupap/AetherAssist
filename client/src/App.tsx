import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Login from "@/pages/login";
import Register from "@/pages/register";
import ForgotPassword from "@/pages/forgot-password";
import ResetPassword from "@/pages/reset-password";
import VerifyEmail from "@/pages/verify-email";
import Dashboard from "@/pages/dashboard";
import BotBuilder from "@/pages/bot-builder";
import KnowledgeBase from "@/pages/knowledge-base";
import LiveChat from "@/pages/live-chat";
import Analytics from "@/pages/analytics";
import Escalations from "@/pages/escalations";
import ConversationHistory from "@/pages/conversation-history";
import Settings from "@/pages/settings";
import Teams from "@/pages/teams";

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <Switch>
      <Route path="/verify-email" component={VerifyEmail} />
      {!isAuthenticated ? (
        <>
          <Route path="/" component={Landing} />
          <Route path="/login" component={Login} />
          <Route path="/register" component={Register} />
          <Route path="/forgot-password" component={ForgotPassword} />
          <Route path="/reset-password" component={ResetPassword} />
        </>
      ) : (
        <>
          <Route path="/" component={Dashboard} />
          <Route path="/bot-builder" component={BotBuilder} />
          <Route path="/knowledge-base" component={KnowledgeBase} />
          <Route path="/live-chat" component={LiveChat} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/escalations" component={Escalations} />
          <Route path="/conversation-history" component={ConversationHistory} />
          <Route path="/teams" component={Teams} />
          <Route path="/settings" component={Settings} />
        </>
      )}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
