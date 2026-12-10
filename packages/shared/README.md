# SkillCheck shared content

`@skillcheck/shared` is a private, framework-neutral workspace package for Sprint 3 translation resources, auxiliary educational tips and rank presentation. It exports TypeScript source and JSON files and has no runtime dependencies.

## Installation

Use the repository's Node 24 and pnpm 12.25.1 toolchain. Run `pnpm install --frozen-lockfile` from the repository root. A consuming workspace app adds `"@skillcheck/shared": "workspace:*"` and bundles the source with its TypeScript-aware toolchain.

## Public exports

| Entry | Public API |
| --- | --- |
| `@skillcheck/shared` | `rankForScore`, `tips`, `getApplicableTips` and their public types |
| `@skillcheck/shared/rank` | `rankForScore` and `Rank` |
| `@skillcheck/shared/tips` | `tips`, `getApplicableTips`, `Tip`, `TipCategory`, `TipCondition`, `TipContext`, `TipStage`, `ClarityCriterion` and `ClarityMark` |
| `@skillcheck/shared/i18n/es.json` | Spanish dictionary |
| `@skillcheck/shared/i18n/en.json` | English dictionary |

### Labels and messages

```ts
import es from "@skillcheck/shared/i18n/es.json";
import en from "@skillcheck/shared/i18n/en.json";

const dictionaries = { ES: es, EN: en };
const label = dictionaries.ES.recording.start;
const durationLabel = dictionaries.EN.catalog.duration.replace("{seconds}", "75");
```

Each dictionary has 185 leaf messages with matching keys and placeholders. The consumer selects its locale and substitutes named placeholders, such as `{seconds}`, as plain text. Map `NetworkError` to `errors.network` and `TimeoutError` to `errors.timeout`. TypeScript consumers can use `resolveJsonModule`. Native Node ESM imports of JSON require the `with { type: "json" }` import attribute. The package supplies content without a locale router, formatter or UI dependency. The supplied accessible names are preserved. The original Jira section 0.2 was unavailable for comparison.

### Educational tips

```ts
import { getApplicableTips } from "@skillcheck/shared/tips";

const rehearsal = getApplicableTips({ stage: "preparation" });
const results = getApplicableTips({ durationSeconds: 55, clarity: { closing: 0 } });
const spanishTips = results.map(({ text }) => text.es);
```

The 25 tips have stable identifiers, bilingual text and typed conditions for duration, fillers, clarity, recovery or practice preparation. Missing, negative or nonfinite measurements do not activate metric-based advice. A clarity hint requires an explicitly assessed zero for its criterion. Recovery and preparation require an explicit UI stage. The helper only filters the auxiliary catalog, in catalog order. Present the official backend tip independently and use the auxiliary content as optional practice guidance.

### Rank presentation

```ts
import { rankForScore } from "@skillcheck/shared/rank";

rankForScore(19); // "iron"
rankForScore(20); // "bronze"
rankForScore(89); // "platinum"
rankForScore(90); // "diamond"
rankForScore(null); // null
rankForScore(89.5); // null
```

`rankForScore(score: number | null | undefined): Rank | null` accepts backend-issued integers from 0 to 100 inclusive. Ranges are Iron 0–19, Bronze 20–39, Silver 40–59, Gold 60–74, Platinum 75–89 and Diamond 90–100. Nonintegers, NaN, infinities, out-of-range values and missing scores return `null`. The mapper performs no clamping, rounding or score calculation.

The output union is compatible with [`RankBadge`](../ui/README.md) through the lowercase values `iron`, `bronze`, `silver`, `gold`, `platinum` and `diamond`. For a scored result, pass the valid official total to the mapper and render the badge only when the result is non-null. The backend remains authoritative. The OpenAPI rank enum uses uppercase wire values. Missing, review-required and failed results stay unranked in the UI.

## Verification and integration limits

```sh
pnpm --filter @skillcheck/shared lint
pnpm --filter @skillcheck/shared typecheck
pnpm --filter @skillcheck/shared test
pnpm --filter @skillcheck/shared check
```

Tests cover the exported entries, absence of runtime dependencies, translation keys and placeholders, tip applicability and score boundaries. App screens, rendering, official scoring and data retention are separate responsibilities. See the [Sprint 3 acceptance criteria](../../docs/product/acceptance-criteria-sprint-3.md) and [UX specifications](../../docs/product/ux-specs-sprint-3.md) for integration and pending verification.
