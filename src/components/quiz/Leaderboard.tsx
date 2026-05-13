import { Card } from "@/components/ui/card";
import { Trophy } from "lucide-react";

type Player = { id: string; name: string; score: number };

export const Leaderboard = ({ players, title = "Leaderboard" }: { players: Player[]; title?: string }) => {
  const sorted = [...players].sort((a, b) => b.score - a.score);
  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="size-4" />
        <h3 className="font-semibold">{title}</h3>
      </div>
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">No players yet.</p>
      ) : (
        <ol className="space-y-2">
          {sorted.slice(0, 10).map((p, i) => (
            <li key={p.id} className="flex items-center justify-between rounded-lg bg-secondary px-4 py-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono text-muted-foreground w-5">#{i + 1}</span>
                <span className="font-medium">{p.name}</span>
              </div>
              <span className="font-mono tabular-nums">{p.score}</span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
};