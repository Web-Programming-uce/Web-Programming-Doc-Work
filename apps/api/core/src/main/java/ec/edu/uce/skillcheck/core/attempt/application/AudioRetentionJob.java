package ec.edu.uce.skillcheck.core.attempt.application;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Hourly retention job. It only delegates to the application service so the business rule stays in
 * one place and can be unit tested without the scheduler.
 */
@Component
public class AudioRetentionJob {

    private static final Logger log = LoggerFactory.getLogger(AudioRetentionJob.class);

    private final AttemptService attemptService;
    private String reconciliationCursor = "";

    public AudioRetentionJob(AttemptService attemptService) {
        this.attemptService = attemptService;
    }

    @Scheduled(cron = "0 0 * * * *")
    public void purgeExpiredAudio() {
        int removed = attemptService.deleteExpiredAudio();
        log.info("Audio retention job finished; {} attempt(s) had their audio removed.", removed);
    }

    @Scheduled(fixedDelay = 60_000, initialDelay = 60_000)
    public void purgeAbandonedUploads() {
        reconciliationCursor = attemptService.deleteAbandonedUploads(reconciliationCursor);
    }
}
