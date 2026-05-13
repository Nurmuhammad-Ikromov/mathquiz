import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Loader2 } from "lucide-react";
import { AnswerTile } from "@/components/quiz/AnswerTile";
import { Countdown } from "@/components/quiz/Countdown";
import { Leaderboard } from "@/components/quiz/Leaderboard";
import { calcPoints } from "@/lib/quiz";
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

const Play = () => {
  const { pin } = useParams();
  const [session, setSession] = useState<Session | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [players, setPlayers] = useState<Player[]>([]);
  const [me, setMe] = useState<Player | null>(null);
  const [name, setName] = useState("");
  const [joining, setJoining] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const lastQuestionId = useRef<string | null>(null);
  const playerKey = `mathkahoot.player.${pin}`;

  // Load session by pin
  useEffect(() => {
    if (!pin) return;
    (async () => {
      const { data } = await supabase.from("game_sessions").select("*").eq("pin", pin).maybeSingle();
      if (!data) {
        toast.error("Game not found");
        return;
      }
      setSession(data as Session);
      const stored = localStorage.getItem(playerKey);
      if (stored) {
        const { data: p } = await supabase.from("players").select("id,name,score").eq("id", stored).maybeSingle();
        if (p) setMe(p as Player);
      }
    })();
  }, [pin, playerKey]);

  // Load questions when session known and after game started
  useEffect(() => {
    if (!session) return;
    if (questions.length > 0) return;
    if (session.status === "lobby") return;
    supabase
      .from("questions")
      .select("*")
      .eq("quiz_id", session.quiz_id)
      .order("position")
      .then(({ data }) => setQuestions((data ?? []) as Question[]));
  }, [session, questions.length]);

  // Realtime: session + players + my score
  useEffect(() => {
    if (!session) return;
    const ch = supabase
      .channel(`play-${session.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "game_sessions", filter: `id=eq.${session.id}` }, (payload) => {
        if (payload.new) setSession(payload.new as Session);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "players", filter: `session_id=eq.${session.id}` }, (payload) => {
        setPlayers((prev) => {
          if (payload.eventType === "INSERT") return [...prev, payload.new as Player];
          if (payload.eventType === "UPDATE") {
            const np = payload.new as Player;
            if (me && np.id === me.id) setMe(np);
            return prev.map((p) => (p.id === np.id ? np : p));
          }
          if (payload.eventType === "DELETE") return prev.filter((p) => p.id !== (payload.old as Player).id);
          return prev;
        });
      })
      .subscribe();
    // initial players load
    supabase.from("players").select("id,name,score").eq("session_id", session.id).then(({ data }) => {
      setPlayers((data ?? []) as Player[]);
    });
    return () => {
      supabase.removeChannel(ch);
    };
  }, [session?.id, me?.id]); // eslint-disable-line

  // Reset selection when question changes
  const currentQ = useMemo(() => {
    if (!session || session.current_question_index < 0) return null;
    return questions[session.current_question_index] ?? null;
  }, [session, questions]);

  useEffect(() => {
    if (currentQ && currentQ.id !== lastQuestionId.current) {
      lastQuestionId.current = currentQ.id;
      setSelected(null);
    }
  }, [currentQ]);

  const join = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session) return;
    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 20) return toast.error("Name 1–20 chars");
    setJoining(true);
    const { data, error } = await supabase
      .from("players")
      .insert({ session_id: session.id, name: trimmed })
      .select()
      .single();
    setJoining(false);
    if (error) {
      if (error.code === "23505") return toast.error("Name already taken");
      return toast.error("Could not join");
    }
    localStorage.setItem(playerKey, data.id);
    setMe(data as Player);
  };

  const submitAnswer = async (choice: number) => {
    if (!me || !currentQ || !session?.question_started_at || selected !== null) return;
    setSelected(choice);
    const elapsed = Date.now() - new Date(session.question_started_at).getTime();
    if (elapsed > currentQ.time_limit * 1000) return; // late
    const isCorrect = choice === currentQ.correct_index;
    const points = calcPoints(isCorrect, elapsed, currentQ.time_limit);
    const { error } = await supabase.from("answers").insert({
      session_id: session.id,
      question_id: currentQ.id,
      player_id: me.id,
      choice_index: choice,
      response_ms: Math.round(elapsed),
      is_correct: isCorrect,
      points_awarded: points,
    });
    if (error) {
      if (error.code !== "23505") toast.error("Could not submit");
      return;
    }
    if (points > 0) {
      await supabase.from("players").update({ score: me.score + points }).eq("id", me.id);
    }
  };

  if (!session) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <Card className="p-8 text-center">
          <Loader2 className="size-6 animate-spin mx-auto mb-3 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Looking up game…</p>
        </Card>
      </main>
    );
  }

  // Join screen
  if (!me) {
    return (
      <main className="min-h-screen bg-[image:var(--gradient-hero)]">
        <div className="mx-auto max-w-md px-6 py-16">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
            <ArrowLeft className="size-4" /> Back
          </Link>
          <Card className="p-8">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Game PIN</p>
            <h1 className="text-3xl font-bold font-mono tracking-[0.3em] mt-1">{session.pin}</h1>
            <form onSubmit={join} className="mt-6 space-y-4">
              <Label htmlFor="name">Your name</Label>
              <Input id="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={20} placeholder="e.g. Alex" autoFocus />
              <Button type="submit" className="w-full h-12" disabled={joining}>
                {joining ? <Loader2 className="animate-spin" /> : "Join game"}
              </Button>
            </form>
          </Card>
        </div>
      </main>
    );
  }

  // Lobby waiting
  if (session.status === "lobby") {
    return (
      <main className="min-h-screen bg-[image:var(--gradient-hero)] flex items-center justify-center p-6">
        <Card className="p-10 text-center max-w-md w-full">
          <Loader2 className="size-6 animate-spin mx-auto mb-4 text-muted-foreground" />
          <p className="text-xs text-muted-foreground uppercase tracking-widest">You're in</p>
          <h2 className="text-3xl font-bold mt-2">{me.name}</h2>
          <p className="mt-4 text-sm text-muted-foreground">Waiting for the host to start…</p>
          <p className="mt-6 text-xs text-muted-foreground">{players.length} player{players.length === 1 ? "" : "s"} in lobby</p>
        </Card>
      </main>
    );
  }

  // Question
  if (session.status === "question" && currentQ) {
    const elapsed = session.question_started_at
      ? Date.now() - new Date(session.question_started_at).getTime()
      : 0;
    const expired = elapsed > currentQ.time_limit * 1000;
    return (
      <main className="min-h-screen bg-[image:var(--gradient-hero)]">
        <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{me.name}</span>
            <span className="font-mono tabular-nums">{me.score} pts</span>
          </div>
          {session.question_started_at && (
            <Countdown startedAt={session.question_started_at} limitSec={currentQ.time_limit} />
          )}
          <Card className="p-8 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">
              Question {session.current_question_index + 1}
            </p>
            <h2 className="text-4xl md:text-5xl font-bold font-mono mt-2">{currentQ.expression} = ?</h2>
          </Card>
          {selected !== null ? (
            <Card className="p-8 text-center">
              <p className="text-sm text-muted-foreground">Answer locked in</p>
              <p className="text-2xl font-semibold mt-2">{currentQ.options[selected]}</p>
              <p className="text-xs text-muted-foreground mt-3">Waiting for others…</p>
            </Card>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {currentQ.options.map((opt, i) => (
                <AnswerTile
                  key={i}
                  index={i}
                  label={opt}
                  disabled={expired}
                  onClick={() => submitAnswer(i)}
                />
              ))}
            </div>
          )}
        </div>
      </main>
    );
  }

  // Results / between
  if (session.status === "results" && currentQ) {
    const wasCorrect = selected === currentQ.correct_index;
    return (
      <main className="min-h-screen bg-[image:var(--gradient-hero)]">
        <div className="mx-auto max-w-2xl px-4 py-6 space-y-4">
          <Card className={`p-8 text-center ${wasCorrect ? "bg-success text-success-foreground" : ""}`}>
            <p className="text-xs uppercase tracking-widest opacity-80">{wasCorrect ? "Correct!" : selected === null ? "No answer" : "Incorrect"}</p>
            <p className="mt-2 text-3xl font-bold font-mono">
              {currentQ.expression} = {currentQ.options[currentQ.correct_index]}
            </p>
          </Card>
          <Card className="p-6 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Your score</p>
            <p className="text-4xl font-bold mt-1 font-mono">{me.score}</p>
          </Card>
          <Leaderboard players={players} />
        </div>
      </main>
    );
  }

  // Ended
  if (session.status === "ended") {
    const sorted = [...players].sort((a, b) => b.score - a.score);
    const myRank = sorted.findIndex((p) => p.id === me.id) + 1;
    return (
      <main className="min-h-screen bg-[image:var(--gradient-hero)]">
        <div className="mx-auto max-w-2xl px-4 py-10 space-y-4">
          <Card className="p-10 text-center">
            <p className="text-xs text-muted-foreground uppercase tracking-widest">Game over</p>
            <p className="mt-3 text-5xl font-bold">#{myRank}</p>
            <p className="mt-2 text-muted-foreground">{me.name} • {me.score} pts</p>
          </Card>
          <Leaderboard players={players} title="Final ranking" />
          <Link to="/" className="block text-center text-sm text-muted-foreground hover:text-foreground">
            Back to home
          </Link>
        </div>
      </main>
    );
  }

  return null;
};

export default Play;