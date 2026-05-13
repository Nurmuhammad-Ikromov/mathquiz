import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getOrCreateHostToken, createUniqueSession } from "@/lib/quiz";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Plus, Play, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

type Quiz = { id: string; title: string; created_at: string };

const HostQuizzes = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getOrCreateHostToken();
    supabase
      .from("quizzes")
      .select("id,title,created_at")
      .eq("host_token", token)
      .order("created_at", { ascending: false })
      .then(({ data }) => {
        setQuizzes(data ?? []);
        setLoading(false);
      });
  }, []);

  const startGame = async (quizId: string) => {
    try {
      const session = await createUniqueSession(quizId, getOrCreateHostToken());
      navigate(`/host/session/${session.id}`);
    } catch {
      toast.error("Could not start game");
    }
  };

  return (
    <main className="min-h-screen bg-[image:var(--gradient-hero)]">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Home
        </Link>
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-semibold">My Quizzes</h1>
          <Button onClick={() => navigate("/host/new")}><Plus /> New</Button>
        </div>
        {loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : quizzes.length === 0 ? (
          <Card className="p-10 text-center">
            <p className="text-muted-foreground mb-4">No quizzes yet.</p>
            <Button onClick={() => navigate("/host/new")}>Create your first quiz</Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {quizzes.map((q) => (
              <Card key={q.id} className="p-5 flex items-center justify-between">
                <div>
                  <h3 className="font-medium">{q.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {new Date(q.created_at).toLocaleDateString()}
                  </p>
                </div>
                <Button onClick={() => startGame(q.id)}>
                  <Play /> Host
                </Button>
              </Card>
            ))}
          </div>
        )}
      </div>
    </main>
  );
};

export default HostQuizzes;