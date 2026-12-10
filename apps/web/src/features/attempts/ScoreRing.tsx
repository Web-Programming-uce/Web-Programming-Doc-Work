import { ProgressRing } from "@skillcheck/ui";

export function ScoreRing({ score, label }: { score: number; label: string }) {
  return <ProgressRing label={label} value={score} valueText={`${score} de 100`} />;
}
