import { cn } from "@/lib/utils";
import { TILE_CLASSES, TILE_SHAPES } from "@/lib/quiz";

type Props = {
  index: number;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  state?: "idle" | "selected" | "correct" | "wrong";
  showLabel?: boolean;
};

export const AnswerTile = ({ index, label, onClick, disabled, state = "idle", showLabel = true }: Props) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "relative w-full min-h-[120px] md:min-h-[140px] rounded-2xl text-tile-foreground",
        "flex items-center justify-center px-6 text-2xl md:text-3xl font-semibold",
        "transition-all duration-200 active:translate-y-0.5",
        "disabled:opacity-60",
        TILE_CLASSES[index],
        state === "selected" && "ring-4 ring-foreground/40 scale-[0.98]",
        state === "correct" && "ring-4 ring-success",
        state === "wrong" && "opacity-40 grayscale",
      )}
      style={{ boxShadow: "var(--shadow-tile)" }}
    >
      <span className="absolute left-5 top-4 text-3xl opacity-80">{TILE_SHAPES[index]}</span>
      {showLabel && <span>{label}</span>}
    </button>
  );
};