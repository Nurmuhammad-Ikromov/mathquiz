import { supabase } from "@/integrations/supabase/client";

export const BASE_POINTS = 1000;

export function generatePin(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function getOrCreateHostToken(): string {
  const key = "mathkahoot.hostToken";
  let token = localStorage.getItem(key);

  if (!token) {
    token = crypto.randomUUID();
    localStorage.setItem(key, token);
  }

  return token;
}

export function calcPoints(isCorrect: boolean, responseMs: number, timeLimitSec: number): number {
  if (!isCorrect) return 0;

  const maxTime = timeLimitSec * 1000;
  const safeResponse = Math.min(responseMs, maxTime);
  const ratio = 1 - safeResponse / maxTime;

  return Math.round(BASE_POINTS * (0.5 + 0.5 * ratio));
}

export async function createUniqueSession(quizId: string, hostToken: string) {
  const maxRetries = 10;

  for (let i = 0; i < maxRetries; i += 1) {
    const pin = generatePin();

    const { data, error } = await supabase
      .from("game_sessions")
      .insert({
        quiz_id: quizId,
        pin,
        host_token: hostToken,
      })
      .select()
      .single();

    if (!error && data) {
      return data;
    }

    if (error && error.code !== "23505") {
      throw error;
    }
  }

  throw new Error("Could not allocate unique PIN after retries");
}

export const TILE_CLASSES = ["bg-tile-1", "bg-tile-2", "bg-tile-3", "bg-tile-4"] as const;

export const TILE_SHAPES = ["A", "B", "C", "D"] as const;
