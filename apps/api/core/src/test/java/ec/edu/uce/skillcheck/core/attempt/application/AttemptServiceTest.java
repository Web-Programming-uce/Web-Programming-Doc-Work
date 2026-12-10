package ec.edu.uce.skillcheck.core.attempt.application;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import ec.edu.uce.skillcheck.core.attempt.application.port.out.AttemptPersistencePort;
import ec.edu.uce.skillcheck.core.attempt.application.port.out.AudioStoragePort;
import ec.edu.uce.skillcheck.core.attempt.application.port.out.ChallengeCatalogPort;
import ec.edu.uce.skillcheck.core.attempt.domain.Attempt;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptAudioUploadedEvent;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.error.AttemptNotFoundException;
import ec.edu.uce.skillcheck.core.error.InvalidAttemptException;
import ec.edu.uce.skillcheck.core.error.PremiumPracticeRequiredException;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.EvaluationRepository;
import ec.edu.uce.skillcheck.core.user.Plan;
import ec.edu.uce.skillcheck.core.user.UserService;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

class AttemptServiceTest {

    private final AttemptPersistencePort persistence = mock(AttemptPersistencePort.class);
    private final AudioStoragePort storage = mock(AudioStoragePort.class);
    private final ChallengeCatalogPort catalog = mock(ChallengeCatalogPort.class);
    private final ApplicationEventPublisher publisher = mock(ApplicationEventPublisher.class);
    private final EvaluationRepository evaluation = mock(EvaluationRepository.class);
    private final UserService users = mock(UserService.class);
    private final AttemptService service =
            new AttemptService(persistence, storage, catalog, publisher, users, evaluation, 7);

    private static final byte[] WEBM = {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 0, 0, 0, 0, 0, 0, 0, 0};

    private static AudioUploadCommand webmCommand(int durationMs) {
        return new AudioUploadCommand(
                "audio/webm; codecs=opus",
                1024,
                WEBM,
                () -> new ByteArrayInputStream(new byte[] {1, 2, 3}),
                durationMs);
    }

    private static Attempt created() {
        return new Attempt("user-1", "intro", "ES", UUID.randomUUID(), Instant.now().plusSeconds(604_800));
    }

    @Test
    void createsAnAttemptWithTheChallengeLanguageAndRetentionDate() {
        when(catalog.findActiveLanguage("intro")).thenReturn(Optional.of("ES"));
        when(persistence.save(any(Attempt.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CreatedAttempt result = service.create("user-1", "intro", UUID.randomUUID());

        assertThat(result.created()).isTrue();
        assertThat(result.attempt().getStatus()).isEqualTo(AttemptStatus.CREATED);
        assertThat(result.attempt().getLanguage()).isEqualTo("ES");
        assertThat(result.attempt().getExpiresAt()).isAfter(Instant.now().plusSeconds(6 * 86_400));
    }

    @Test
    void replaysTheSameIdempotencyKeyWithoutCreatingAnotherRow() {
        Attempt existing = created();
        when(persistence.findByUserIdAndIdempotencyKey("user-1", existing.getIdempotencyKey()))
                .thenReturn(Optional.of(existing));

        CreatedAttempt result = service.create("user-1", "intro", existing.getIdempotencyKey());

        assertThat(result.created()).isFalse();
        assertThat(result.attempt()).isSameAs(existing);
        verify(persistence, never()).save(any());
    }

    @Test
    void recoversFromAConcurrentInsertOfTheSameKey() {
        Attempt winner = created();
        when(persistence.findByUserIdAndIdempotencyKey("user-1", winner.getIdempotencyKey()))
                .thenReturn(Optional.empty(), Optional.of(winner));
        when(catalog.findActiveLanguage("intro")).thenReturn(Optional.of("ES"));
        when(persistence.save(any(Attempt.class)))
                .thenThrow(new DataIntegrityViolationException("duplicate key"));

        CreatedAttempt result = service.create("user-1", "intro", winner.getIdempotencyKey());

        assertThat(result.created()).isFalse();
        assertThat(result.attempt()).isSameAs(winner);
    }

    @Test
    void rejectsAnUnknownChallenge() {
        when(catalog.findActiveLanguage("missing")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.create("user-1", "missing", UUID.randomUUID()))
                .isInstanceOf(InvalidAttemptException.class)
                .hasMessage("challengeId is unknown.");
        verify(persistence, never()).save(any());
    }

    @Test
    void rejectsEnglishPracticeWithoutTheDemoEntitlement() {
        when(catalog.findActiveLanguage("english-intro")).thenReturn(Optional.of("EN"));
        when(users.planFor("user-1")).thenReturn(Plan.FREE);

        assertThatThrownBy(() -> service.create("user-1", "english-intro", UUID.randomUUID()))
                .isInstanceOf(PremiumPracticeRequiredException.class);
        verify(persistence, never()).save(any());
    }

    @Test
    void letsAnEntitledUserCreateAnEnglishAttempt() {
        when(catalog.findActiveLanguage("english-intro")).thenReturn(Optional.of("EN"));
        when(users.planFor("user-1")).thenReturn(Plan.DEMO_PREMIUM);
        when(persistence.save(any(Attempt.class))).thenAnswer(invocation -> invocation.getArgument(0));

        assertThat(service.create("user-1", "english-intro", UUID.randomUUID()).attempt().getLanguage())
                .isEqualTo("EN");
    }

    @Test
    void cannotReadSomeoneElsesAttempt() {
        Attempt other = new Attempt("other", "intro", "ES", UUID.randomUUID(), Instant.now());
        when(persistence.findById(other.getId())).thenReturn(Optional.of(other));

        assertThatThrownBy(() -> service.getDetail("user-1", other.getId()))
                .isInstanceOf(AttemptNotFoundException.class);
        verifyNoInteractions(evaluation);
    }

    @Test
    void uploadsAudioOnlyOnceAndPublishesAfterUpload() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));
        when(persistence.save(attempt)).thenReturn(attempt);

        Attempt uploaded = service.uploadAudio("user-1", attempt.getId(), webmCommand(75_000));

        assertThat(uploaded.getStatus()).isEqualTo(AttemptStatus.UPLOADED);
        assertThat(uploaded.getDurationMs()).isEqualTo(75_000);
        assertThat(uploaded.getAudioObjectKey())
                .startsWith("attempts/" + attempt.getId() + "-")
                .endsWith(".webm");
        verify(storage).store(eq(uploaded.getAudioObjectKey()), any(), eq(1024L));
        verify(publisher).publishEvent(new AttemptAudioUploadedEvent(attempt.getId()));
    }

    @Test
    void cleansUpItsOwnFileAfterRollbackAndDoesNotPublishAnEvent() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));
        when(persistence.save(attempt)).thenThrow(new DataIntegrityViolationException("test rollback"));

        TransactionSynchronizationManager.initSynchronization();
        try {
            assertThatThrownBy(() -> service.uploadAudio("user-1", attempt.getId(), webmCommand(75_000)))
                    .isInstanceOf(DataIntegrityViolationException.class);
            for (TransactionSynchronization synchronization : TransactionSynchronizationManager.getSynchronizations()) {
                synchronization.afterCompletion(TransactionSynchronization.STATUS_ROLLED_BACK);
            }
        } finally {
            TransactionSynchronizationManager.clearSynchronization();
        }

        verify(storage).delete(attempt.getAudioObjectKey());
        verifyNoInteractions(publisher);
    }

    @Test
    void returnsCurrentStatusForASecondUploadWithoutReplacingAudio() {
        Attempt attempt = created();
        attempt.audioUploaded("attempts/user-1/existing.webm", 60_000, attempt.getExpiresAt());
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));

        assertThat(service.uploadAudio("user-1", attempt.getId(), webmCommand(60_000)).getStatus())
                .isEqualTo(AttemptStatus.UPLOADED);
        verifyNoInteractions(publisher);
        verifyNoInteractions(storage);
    }

    @Test
    void rejectsAudioOutsideTheAllowedDuration() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));

        assertThatThrownBy(() -> service.uploadAudio("user-1", attempt.getId(), webmCommand(999)))
                .isInstanceOf(InvalidAttemptException.class)
                .hasMessageContaining("durationMs");
        verifyNoInteractions(storage);
    }

    @Test
    void rejectsAnUnsupportedSignature() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));
        AudioUploadCommand command = new AudioUploadCommand(
                "audio/webm", 100, new byte[] {'n', 'o', 'p', 'e'},
                () -> new ByteArrayInputStream(new byte[] {1}), 60_000);

        assertThatThrownBy(() -> service.uploadAudio("user-1", attempt.getId(), command))
                .isInstanceOf(InvalidAttemptException.class)
                .hasMessage("Unsupported audio format.");
        verifyNoInteractions(storage);
    }

    @Test
    void rejectsAContentTypeThatDoesNotMatchTheSignature() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));
        AudioUploadCommand command = new AudioUploadCommand(
                "audio/mp4", 100, WEBM, () -> new ByteArrayInputStream(new byte[] {1}), 60_000);

        assertThatThrownBy(() -> service.uploadAudio("user-1", attempt.getId(), command))
                .isInstanceOf(InvalidAttemptException.class)
                .hasMessageContaining("Content-Type");
        verifyNoInteractions(storage);
    }

    @Test
    void readsTheUsersCurrentRetentionPreferenceWhenUploading() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));
        when(persistence.save(attempt)).thenReturn(attempt);
        when(users.audioRetentionDays("user-1")).thenReturn(java.util.OptionalInt.of(2));

        Instant before = Instant.now();
        Attempt uploaded = service.uploadAudio("user-1", attempt.getId(), webmCommand(75_000));

        assertThat(uploaded.getExpiresAt()).isBetween(
                before.plusSeconds(2 * 86_400), Instant.now().plusSeconds(2 * 86_400));
    }

    @Test
    void reportsMissingScoresWithoutLookingUpNonScoredAttempts() {
        Attempt attempt = created();
        attempt.changeStatus(AttemptStatus.REVIEW_REQUIRED);
        when(persistence.findById(attempt.getId())).thenReturn(Optional.of(attempt));

        assertThat(service.getDetail("user-1", attempt.getId()).score()).isNull();
        verifyNoInteractions(evaluation);
    }

    @Test
    void rejectsFilesOverTenMegabytes() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));
        AudioUploadCommand command = new AudioUploadCommand(
                "audio/webm", AttemptService.MAX_FILE_BYTES + 1, WEBM,
                () -> new ByteArrayInputStream(new byte[] {1}), 60_000);

        assertThatThrownBy(() -> service.uploadAudio("user-1", attempt.getId(), command))
                .isInstanceOf(InvalidAttemptException.class)
                .hasMessageContaining("10 MB");
        verifyNoInteractions(storage);
    }

    @Test
    void wrapsIOExceptionFromTheUploadStream() {
        Attempt attempt = created();
        when(persistence.findOwnedForUpdate("user-1", attempt.getId())).thenReturn(Optional.of(attempt));
        AudioUploadCommand command = new AudioUploadCommand(
                "audio/webm", 100, WEBM,
                () -> {
                    throw new IOException("disk gone");
                },
                60_000);

        assertThatThrownBy(() -> service.uploadAudio("user-1", attempt.getId(), command))
                .isInstanceOf(AudioStorageException.class)
                .hasMessage("The uploaded audio could not be read.");
    }

    @Test
    void listsOnlyTheAttemptsOfTheUserWithTheContractEnvelope() {
        Attempt attempt = created();
        Page<Attempt> page = new PageImpl<>(List.of(attempt), PageRequest.of(0, 10), 1);
        when(persistence.findByUserId(eq("user-1"), eq("intro"), eq("ES"), eq(AttemptStatus.SCORED), any(Pageable.class)))
                .thenReturn(page);

        Page<Attempt> result = service.list("user-1", "intro", "ES", AttemptStatus.SCORED, 0, 10);

        assertThat(result.getContent()).containsExactly(attempt);
        assertThat(result.getTotalElements()).isEqualTo(1);
    }

    @Test
    void rejectsAnInvalidPageSize() {
        assertThatThrownBy(() -> service.list("user-1", null, null, null, 0, 0))
                .isInstanceOf(InvalidAttemptException.class)
                .hasMessageContaining("size");
    }

    @Test
    void retentionJobDeletesExpiredAudioAndKeepsTheAttempt() {
        Attempt attempt = created();
        attempt.audioUploaded("attempts/user-1/expired.webm", 60_000, attempt.getExpiresAt());
        when(persistence.findWithExpiredAudio(any(Instant.class))).thenReturn(List.of(attempt));
        when(persistence.save(attempt)).thenReturn(attempt);

        int removed = service.deleteExpiredAudio();

        assertThat(removed).isEqualTo(1);
        assertThat(attempt.getAudioObjectKey()).isNull();
        verify(storage).delete("attempts/user-1/expired.webm");
        verify(persistence).save(attempt);
    }

    @Test
    void retentionJobKeepsTheKeyWhenStorageDeletionFails() {
        Attempt attempt = created();
        attempt.audioUploaded("attempts/user-1/expired.webm", 60_000, attempt.getExpiresAt());
        when(persistence.findWithExpiredAudio(any(Instant.class))).thenReturn(List.of(attempt));
        org.mockito.Mockito.doThrow(new AudioStorageException("boom"))
                .when(storage).delete(anyString());

        int removed = service.deleteExpiredAudio();

        assertThat(removed).isZero();
        assertThat(attempt.getAudioObjectKey()).isEqualTo("attempts/user-1/expired.webm");
        verify(persistence, never()).save(any());
        verify(persistence, never()).save(attempt);
    }
}
