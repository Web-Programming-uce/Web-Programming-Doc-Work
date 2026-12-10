import { componentClass } from "./className";

const ranks = {
  iron: { label: "Iron", icon: "M4 4h12v12H4z" },
  bronze: { label: "Bronze", icon: "m10 3 7 4v6l-7 4-7-4V7z" },
  silver: { label: "Silver", icon: "M10 3 3 16h14z" },
  gold: { label: "Gold", icon: "m10 2 2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z" },
  platinum: { label: "Platinum", icon: "M10 2 3 10l7 8 7-8zM3 10h14" },
  diamond: { label: "Diamond", icon: "M5 3h10l4 6-9 9-9-9zM1 9h18M7 9l3 9 3-9" },
};

export type Rank = keyof typeof ranks;

export interface RankBadgeProps {
  rank: Rank;
  label?: string;
  className?: string;
}

export function RankBadge({ rank, label, className }: RankBadgeProps) {
  const { label: rankName, icon } = ranks[rank];
  return (
    <span className={componentClass("sc-ui-badge sc-ui-rank", className)} data-rank={rank}>
      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <path d={icon} />
      </svg>
      {label ?? rankName}
    </span>
  );
}
