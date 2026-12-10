BEGIN;
SET LOCAL bi.source_schema = :'source_schema';
SET LOCAL bi.salt = :'salt';
DO $views$
DECLARE
    src text := current_setting('bi.source_schema');
    salt text := current_setting('bi.salt');
BEGIN
    IF salt = '' THEN RAISE EXCEPTION 'BI salt is required'; END IF;
    EXECUTE format($sql$
        CREATE OR REPLACE VIEW bi.v_attempts_daily AS
        select created_at::date as day, language, count(*) as attempts
        from %1$I.attempts group by 1,2
    $sql$, src, salt);

    EXECUTE format($sql$
        CREATE OR REPLACE VIEW bi.v_funnel AS
        with counts as (select count(*) as created, count(*) filter(where status in ('UPLOADED','PROCESSING','SCORED','REVIEW_REQUIRED') or audio_object_key is not null) as uploaded, count(*) filter(where status in ('PROCESSING','SCORED','REVIEW_REQUIRED')) as processing, count(*) filter(where status='SCORED') as scored
        from %1$I.attempts), stages as (select stage, label, attempts
        from counts cross join lateral (values (1,'CREATED',created),(2,'UPLOADED',uploaded),(3,'PROCESSING',processing),(4,'SCORED',scored)) s(stage,label,attempts)) select *, round(100.0*(1-attempts::numeric/nullif(lag(attempts) over(order by stage),0)),2) as drop_off_pct
        from stages
    $sql$, src, salt);

    EXECUTE format($sql$
        CREATE OR REPLACE VIEW bi.v_score_components AS
        select a.created_at::date as day, a.language, md5(a.user_id::text || %2$L) as learner_hash, s.total,s.duration_score,s.filler_score,s.clarity_score
        from %1$I.attempts a join %1$I.scores s on s.attempt_id=a.id
    $sql$, src, salt);

    EXECUTE format($sql$
        CREATE OR REPLACE VIEW bi.v_rank_distribution AS
        select a.language,s.rank,count(*) as attempts
        from %1$I.attempts a join %1$I.scores s on s.attempt_id=a.id group by 1,2
    $sql$, src, salt);

    EXECUTE format($sql$
        CREATE OR REPLACE VIEW bi.v_filler_per_language AS
        select a.created_at::date as day,a.language,round(sum(s.fillers_per_100*s.word_count)/nullif(sum(s.word_count),0),2) as fillers_per_100
        from %1$I.attempts a join %1$I.scores s on s.attempt_id=a.id group by 1,2
    $sql$, src, salt);

    EXECUTE format($sql$
        CREATE OR REPLACE VIEW bi.v_failure_rate AS
        select created_at::date as day,language,100.0*count(*) filter(where status='FAILED')/count(*) as failed_pct,100.0*count(*) filter(where status='REVIEW_REQUIRED')/count(*) as review_pct
        from %1$I.attempts group by 1,2
    $sql$, src, salt);
END
$views$;
GRANT SELECT ON bi.v_attempts_daily, bi.v_funnel, bi.v_score_components, bi.v_rank_distribution, bi.v_filler_per_language, bi.v_failure_rate TO bi_reader;
COMMIT;
