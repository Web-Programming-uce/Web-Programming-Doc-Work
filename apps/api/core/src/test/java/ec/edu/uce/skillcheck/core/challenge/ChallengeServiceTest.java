package ec.edu.uce.skillcheck.core.challenge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import ec.edu.uce.skillcheck.core.error.DuplicateChallengeException;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class ChallengeServiceTest {

    private final ChallengeRepository repository = mock(ChallengeRepository.class);
    private final ChallengeService service = new ChallengeService(repository);

    @Test
    void mapsRepositoryEntitiesToResponses() {
        when(repository.findAllByActiveTrueAndLanguageOrderByIdAsc("ES")).thenReturn(List.of(
                new Challenge("intro", "Title", "Description", "ES", 60)));

        List<ChallengeResponse> result = service.listChallenges();

        assertThat(result).containsExactly(new ChallengeResponse(
                "intro", "Title", "Description", "ES", 60, Difficulty.EASY, Objective.PRESENTATION, true));
    }

    @Test
    void createRejectsDuplicateIdentifiers() {
        when(repository.insertIfAbsent("intro", "Title", "Description", "ES", 60, "EASY", "PRESENTATION"))
                .thenReturn(0);

        assertThatThrownBy(() -> service.create(new ChallengeRequest(
                "intro", "Title", "Description", "ES", 60, Difficulty.EASY, Objective.PRESENTATION)))
                .isInstanceOf(DuplicateChallengeException.class);

        verify(repository, never()).save(any());
    }

    @Test
    void createDefaultsOptionalFields() {
        when(repository.insertIfAbsent("new-challenge", "Title", "", "EN", 75, "EASY", "PRESENTATION"))
                .thenReturn(1);

        ChallengeResponse created = service.create(new ChallengeRequest(
                "new-challenge", "Title", null, "EN", 75, null, null));

        assertThat(created.difficulty()).isEqualTo(Difficulty.EASY);
        assertThat(created.objective()).isEqualTo(Objective.PRESENTATION);
        assertThat(created.description()).isEmpty();
        assertThat(created.active()).isTrue();
    }

    @Test
    void deleteDeactivatesInsteadOfRemoving() {
        Challenge challenge = new Challenge("intro", "Title", "Description", "ES", 60);
        when(repository.findById("intro")).thenReturn(Optional.of(challenge));
        when(repository.save(challenge)).thenReturn(challenge);

        service.delete("intro");

        assertThat(challenge.isActive()).isFalse();
        verify(repository, never()).delete(any(Challenge.class));
    }
}
