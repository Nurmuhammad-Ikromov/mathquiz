
-- Quizzes
CREATE TABLE public.quizzes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  host_token TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  position INT NOT NULL,
  expression TEXT NOT NULL,
  options JSONB NOT NULL,
  correct_index INT NOT NULL,
  time_limit INT NOT NULL DEFAULT 20,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.questions(quiz_id, position);

CREATE TABLE public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  pin TEXT NOT NULL UNIQUE,
  host_token TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby',
  current_question_index INT NOT NULL DEFAULT -1,
  question_started_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ON public.game_sessions(pin);

CREATE TABLE public.players (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  score INT NOT NULL DEFAULT 0,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(session_id, name)
);

CREATE TABLE public.answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.game_sessions(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.questions(id) ON DELETE CASCADE,
  player_id UUID NOT NULL REFERENCES public.players(id) ON DELETE CASCADE,
  choice_index INT NOT NULL,
  response_ms INT NOT NULL,
  is_correct BOOLEAN NOT NULL,
  points_awarded INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(question_id, player_id)
);

-- Enable RLS with permissive public policies (anonymous Kahoot-style play)
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "public read quizzes" ON public.quizzes FOR SELECT USING (true);
CREATE POLICY "public insert quizzes" ON public.quizzes FOR INSERT WITH CHECK (true);
CREATE POLICY "public update quizzes" ON public.quizzes FOR UPDATE USING (true);
CREATE POLICY "public delete quizzes" ON public.quizzes FOR DELETE USING (true);

CREATE POLICY "public read questions" ON public.questions FOR SELECT USING (true);
CREATE POLICY "public insert questions" ON public.questions FOR INSERT WITH CHECK (true);
CREATE POLICY "public update questions" ON public.questions FOR UPDATE USING (true);
CREATE POLICY "public delete questions" ON public.questions FOR DELETE USING (true);

CREATE POLICY "public read sessions" ON public.game_sessions FOR SELECT USING (true);
CREATE POLICY "public insert sessions" ON public.game_sessions FOR INSERT WITH CHECK (true);
CREATE POLICY "public update sessions" ON public.game_sessions FOR UPDATE USING (true);
CREATE POLICY "public delete sessions" ON public.game_sessions FOR DELETE USING (true);

CREATE POLICY "public read players" ON public.players FOR SELECT USING (true);
CREATE POLICY "public insert players" ON public.players FOR INSERT WITH CHECK (true);
CREATE POLICY "public update players" ON public.players FOR UPDATE USING (true);
CREATE POLICY "public delete players" ON public.players FOR DELETE USING (true);

CREATE POLICY "public read answers" ON public.answers FOR SELECT USING (true);
CREATE POLICY "public insert answers" ON public.answers FOR INSERT WITH CHECK (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.game_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.players;
ALTER PUBLICATION supabase_realtime ADD TABLE public.answers;
ALTER TABLE public.game_sessions REPLICA IDENTITY FULL;
ALTER TABLE public.players REPLICA IDENTITY FULL;
ALTER TABLE public.answers REPLICA IDENTITY FULL;
