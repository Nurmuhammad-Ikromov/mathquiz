import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { getOrCreateHostToken, createUniqueSession } from "@/lib/quiz";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft, Plus, Trash2, Play } from "lucide-react";
import { toast } from "sonner";

type Q = {
  expression: string;
  options: string[];
  correct_index: number;
  time_limit: number;
};

const blank = (): Q => ({ expression: "", options: ["", "", "", ""], correct_index: 0, time_limit: 20 });

const HostNewQuiz = () => {
  const navigate = useNavigate();
  const [title, setTitle] = useState("Math Quiz");
  const [questions, setQuestions] = useState<Q[]>([blank()]);
  const [saving, setSaving] = useState(false);

  const update = (i: number, patch: Partial<Q>) => {
    setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...patch } : q)));
  };

  const updateOption = (i: number, oi: number, value: string) => {
    setQuestions((qs) =>
      qs.map((q, idx) =>
        idx === i ? { ...q, options: q.options.map((o, j) => (j === oi ? value : o)) } : q,
      ),
    );
  };

  const validate = () => {
    if (!title.trim()) return "Add a title";
    if (questions.length === 0) return "Add at least one question";
    for (const [i, q] of questions.entries()) {
      if (!q.expression.trim()) return `Question ${i + 1}: missing expression`;
      if (q.options.some((o) => !o.trim())) return `Question ${i + 1}: all 4 options required`;
      if (q.time_limit < 5 || q.time_limit > 60) return `Question ${i + 1}: time 5–60s`;
    }
    return null;
  };

  const save = async (alsoStart: boolean) => {
    const err = validate();
    if (err) return toast.error(err);
    setSaving(true);
    const token = getOrCreateHostToken();
    const { data: quiz, error } = await supabase
      .from("quizzes")
      .insert({ title: title.trim(), host_token: token })
      .select()
      .single();
    if (error || !quiz) {
      setSaving(false);
      return toast.error("Save failed");
    }
    const rows = questions.map((q, i) => ({
      quiz_id: quiz.id,
      position: i,
      expression: q.expression.trim(),
      options: q.options,
      correct_index: q.correct_index,
      time_limit: q.time_limit,
    }));
    const { error: qErr } = await supabase.from("questions").insert(rows);
    if (qErr) {
      setSaving(false);
      return toast.error("Failed to save questions");
    }
    toast.success("Quiz saved");
    if (alsoStart) {
      try {
        const session = await createUniqueSession(quiz.id, token);
        navigate(`/host/session/${session.id}`);
        return;
      } catch {
        toast.error("Could not start game");
      }
    }
    navigate("/host/quizzes");
  };

  return (
    <main className="min-h-screen bg-[image:var(--gradient-hero)]">
      <div className="mx-auto max-w-3xl px-6 py-12">
        <Link to="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-6">
          <ArrowLeft className="size-4" /> Home
        </Link>
        <h1 className="text-3xl font-semibold mb-8">New Quiz</h1>

        <Card className="p-6 mb-6">
          <Label htmlFor="title">Title</Label>
          <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} className="mt-2" />
        </Card>

        <div className="space-y-4">
          {questions.map((q, i) => (
            <Card key={i} className="p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                  Question {i + 1}
                </span>
                {questions.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => setQuestions((qs) => qs.filter((_, idx) => idx !== i))}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
              <Label>Math expression</Label>
              <Input
                placeholder="e.g. 5 + 7"
                value={q.expression}
                onChange={(e) => update(i, { expression: e.target.value })}
                className="mt-2 mb-4 text-lg font-mono"
              />
              <Label>Answer options (tap to mark correct)</Label>
              <div className="grid grid-cols-2 gap-3 mt-2">
                {q.options.map((opt, oi) => (
                  <div key={oi} className="flex gap-2">
                    <Input
                      placeholder={`Option ${oi + 1}`}
                      value={opt}
                      onChange={(e) => updateOption(i, oi, e.target.value)}
                    />
                    <Button
                      type="button"
                      variant={q.correct_index === oi ? "default" : "outline"}
                      size="sm"
                      onClick={() => update(i, { correct_index: oi })}
                    >
                      {q.correct_index === oi ? "✓" : "Set"}
                    </Button>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center gap-3">
                <Label htmlFor={`tl-${i}`} className="m-0">Time limit (s)</Label>
                <Input
                  id={`tl-${i}`}
                  type="number"
                  min={5}
                  max={60}
                  value={q.time_limit}
                  onChange={(e) => update(i, { time_limit: Number(e.target.value) })}
                  className="w-24"
                />
              </div>
            </Card>
          ))}
        </div>

        <Button type="button" variant="outline" className="mt-4" onClick={() => setQuestions((qs) => [...qs, blank()])}>
          <Plus /> Add question
        </Button>

        <div className="flex gap-3 mt-8">
          <Button onClick={() => save(false)} variant="outline" disabled={saving}>Save</Button>
          <Button onClick={() => save(true)} disabled={saving}><Play /> Save & Host</Button>
        </div>
      </div>
    </main>
  );
};

export default HostNewQuiz;