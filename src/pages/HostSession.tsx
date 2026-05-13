import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, Play, SkipForward, Users } from "lucide-react";
import { Leaderboard } from "@/components/quiz/Leaderboard";
import { Countdown } from "@/components/quiz/Countdown";
import { TILE_CLASSES, TILE_SHAPES } from "@/lib/quiz";
import { toast } from "sonner";

type Session = {
  id: string;
  pin: string;
  status: string;
  current_question_index: number;
  question_started_at: string | null;
  quiz_id: string;
};
type Question = {
  id: string;
  position: number;
  expression: string;
  options: string[];
  correct_index: number;
  time_limit: number;
};
type Player = { id: string; name: string; score: number };
type AnswerRow = { player_id: string; question_id: string; choice_index: number };

const HostSession = () => {
  const { id } = useParams();
  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [answers, setAnswers] = useState<AnswerRow[]>([]);

  // Initial load
  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data: s } = await supabase.from("game_sessions").select("*").eq("id", id).single();
      if (!s) return;
      setSession(s as Session);
      const { data: qs } = await supabase
        .from("questions")
        .select("*")
        .eq("quiz_id", s.quiz_id)
        .order("position");
      setQuestions((qs ?? []) as Question[]);
      const { data: ps } = await supabase.from("players").select("id,name,score").eq("session_id", id);
      setPlayers((ps ?? []) as Player[]);
    })();
  }, [id]);

  // Realtime
  useEffect(() => {
    if (!id) return;
    const ch = supabase
      .channel(`host-${id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "players", filter: `session_id=eq.${id}` }, (payload) => {
        setPlayers((prev) => {
          if (payload.eventType === "INSERT") return [...prev, payload.new as Player];
          if (payload.eventType === "UPDATE")
            return prev.map((p) => (p.id === (payload.new as Player).id ? (payload.new as Player) : p));
          if (payload.eventType === "DELETE")
            return prev.filter((p) => p.id !== (payload.old as Player).id);
          return prev;
        });
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "game_sessions", filter: `id=eq.${id}` }, (payload) => {
        if (payload.new) setSession(payload.new as Session);
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "answers", filter: `session_id=eq.${id}` }, (payload) => {
        setAnswers((prev) => [...prev, payload.new as AnswerRow]);
      })
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [id]);

  const currentQ = useMemo(() => {
    if (!session || session.current_question_index < 0) return null;
    return questions[session.current_question_index] ?? null;
  }, [session, questions]);

  const currentAnswers = useMemo(
    () => (currentQ ? answers.filter((a) => a.question_id === currentQ.id) : []),
    [answers, currentQ],
  );

  const startGame = async () => {
    if (!session || questions.length === 0) return toast.error("No questions");
    await supabase
      .from("game_sessions")
      .update({
        status: "question",
        current_question_index: 0,
        question_started_at: new Date().toISOString(),
      })
      .eq("id", session.id);
  };

  const showResults = async () => {
    if (!session) return;
    await supabase.from("game_sessions").update({ status: "results" }).eq("id", session.id);
  };

  const next = async () => {
    if (!session) return;
    const nextIdx = session.current_question_index + 1;
    if (nextIdx >= questions.length) {
      await supabase.from("game_sessions").update({ status: "ended" }).eq("id", session.id);
    } else {
      await supabase
        .from("game_sessions")
        .update({
          status: "question",
          current_question_index: nextIdx,
          question_started_at: new Date().toISOString(),
        })
        .eq("id", session.id);
    }
  };

  if (!session) return <main className="p-12 text-center text-muted-foreground">Loading…</main>;

  return (
    <main className="min-h-screen bg-[image:var(--gradient-hero)]">
      <div className="mx-auto max-w-5xl px-6 py-10">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Home
        </Link>

        {session.status === "lobby" && (
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="p-10 text-center">
              <p className="text-sm text-muted-foreground uppercase tracking-widest">Game PIN</p>
              <p className="text-7xl md:text-8xl font-bold tracking-[0.2em] font-mono mt-4">{session.pin}</p>
              <p className="mt-4 text-sm text-muted-foreground">Players join at this site by entering the PIN</p>
              <Button size="lg" className="mt-8 h-14 px-8 text-base" onClick={startGame} disabled={players.length === 0}>
                <Play /> Start Game
              </Button>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Users className="size-4" />
                <h3 className="font-semibold">{players.length} player{players.length === 1 ? "" : "s"}</h3>
              </div>
              {players.length === 0 ? (
                <p className="text-sm text-muted-foreground">Waiting for players to join…</p>
              ) : (
                <ul className="grid grid-cols-2 gap-2">
                  {players.map((p) => (
                    <li key={p.id} className="rounded-lg bg-secondary px-3 py-2 text-sm font-medium animate-in fade-in">
                      {p.name}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        )}

        {session.status === "question" && currentQ && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground uppercase tracking-widest">
                Question {session.current_question_index + 1} of {questions.length}
              </span>
              <span className="text-xs text-muted-foreground">
                {currentAnswers.length} / {players.length} answered
              </span>
            </div>
            {session.question_started_at && (
              <Countdown startedAt={session.question_started_at} limitSec={currentQ.time_limit} />
            )}
            <Card className="p-12 text-center">
              <h2 className="text-5xl md:text-6xl font-bold font-mono">{currentQ.expression} = ?</h2>
            </Card>
            <div className="grid grid-cols-2 gap-3">
              {currentQ.options.map((opt, i) => (
                <div
                  key={i}
                  className={`rounded-2xl ${TILE_CLASSES[i]} text-tile-foreground p-6 text-2xl font-semibold flex items-center justify-between`}
                  style={{ boxShadow: "var(--shadow-tile)" }}
                >
                  <span className="opacity-80 text-3xl">{TILE_SHAPES[i]}</span>
                  <span>{opt}</span>
                  <span className="opacity-80 font-mono tabular-nums text-base">
                    {currentAnswers.filter((a) => a.choice_index === i).length}
                  </span>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button onClick={showResults} variant="outline">
                Reveal results
              </Button>
            </div>
          </div>
        )}

        {session.status === "results" && currentQ && (
          <div className="space-y-6">
            <Card className="p-8">
              <p className="text-sm text-muted-foreground uppercase tracking-widest">Correct answer</p>
              <h2 className="text-4xl font-bold mt-2 font-mono">
                {currentQ.expression} = {currentQ.options[currentQ.correct_index]}
              </h2>
            </Card>
            <Leaderboard players={players} />
            <div className="flex justify-end">
              <Button onClick={next} size="lg">
                <SkipForward />
                {session.current_question_index + 1 >= questions.length ? "Show final" : "Next question"}
              </Button>
            </div>
          </div>
        )}

        {session.status === "ended" && (
          <div className="space-y-6">
            <Card className="p-12 text-center">
              <p className="text-sm text-muted-foreground uppercase tracking-widest">Winner</p>
              <h2 className="text-5xl font-bold mt-3">
                🏆 {[...players].sort((a, b) => b.score - a.score)[0]?.name ?? "—"}
              </h2>
            </Card>
            <Leaderboard players={players} title="Final ranking" />
          </div>
        )}
      </div>
    </main>
  );
};

export default HostSession;