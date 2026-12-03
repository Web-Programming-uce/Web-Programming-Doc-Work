package ec.edu.uce.skillcheck.core.challenge;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import org.junit.jupiter.api.Test;

class ChallengeServiceTest {

    @Test
    void mapsRepositoryEntitiesToResponses() {
        ChallengeRepository repository = mock(ChallengeRepository.class);
        when(repository.findAllByOrderByIdAsc()).thenReturn(List.of(
                new Challenge("intro", "Title", "Description", "ES", 60)));

        List<ChallengeResponse> result = new ChallengeService(repository).listChallenges();

        assertThat(result).containsExactly(new ChallengeResponse("intro", "Title", "Description", "ES", 60));
    }
}
