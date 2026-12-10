# SkillCheck BI sandbox (DEV only)

The seed matches the V1/V3 challenge and V5/V6 attempt and score columns on develop `2a116bb`. Existing sandbox volumes created by the old seed require `bash scripts/bi-sandbox.sh down` before upgrading. This deletes the disposable sandbox data.

Local verification on 9 December 2026 used PostgreSQL 16.16 and Grafana 11.6.5 on Windows. Running the seed twice retained 300 attempts across 30 days and six statuses. Comparing column names, order, types, lengths, precision, nullability and defaults against Flyway found zero differences. All six dashboard queries returned data as bi_reader. On the migrated public schema three evaluated attempts appeared as PLATINUM. Docker Compose configuration and Bash syntax were checked; container startup and volume removal still require a Linux container engine. [Dashboard capture](dashboard-preview.png)

From the repository root in Bash, export GRAFANA_ADMIN_PASSWORD, BI_DB_PASSWORD, BI_READER_PASSWORD and BI_SALT. Use distinct generated values. Run `bash scripts/bi-sandbox.sh up`, sign in as admin at http://127.0.0.1:3001 and open SkillCheck. Run `bash scripts/bi-sandbox.sh down` to remove this sandbox and its database volume.

| View | Grain and measure |
| --- | --- |
| v_attempts_daily | Attempts by creation day and language |
| v_funnel | Cumulative stage counts and loss from the preceding stage. First stage has no drop-off. Upload is inferred from status or stored object, processing from processing/scored/review status. Failed attempts without stage history can undercount processing. |
| v_score_components | One scored attempt, language, date, salted learner hash, total and component points |
| v_rank_distribution | Scored attempts by language and rank |
| v_filler_per_language | Daily word-count-weighted fillers per 100 words by language |
| v_failure_rate | Daily percentages failed or awaiting review, by language, denominator all attempts |

After V5/V6 exist, run 000_roles.sql then 001_bi_views.sql with psql as the trusted view owner on the target database, using `-v ON_ERROR_STOP=1`, `-v reader_password=...`, `-v source_schema=public` and `-v salt=...` as applicable. Use a dedicated bi_reader without inherited source-table grants. Point Grafana at BI_DB_ADDRESS (host:port) and BI_DATABASE, supply BI_READER_PASSWORD and set BI_SSLMODE for the target TLS policy. The sandbox seed is only for the disposable database.
