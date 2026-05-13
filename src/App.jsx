import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import HostNewQuiz from "./pages/HostNewQuiz.tsx";
import HostQuizzes from "./pages/HostQuizzes.tsx";
import HostSession from "./pages/HostSession.tsx";
import Play from "./pages/Play.tsx";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/host/new" element={<HostNewQuiz />} />
          <Route path="/host/quizzes" element={<HostQuizzes />} />
          <Route path="/host/session/:id" element={<HostSession />} />
          <Route path="/play/:pin" element={<Play />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
