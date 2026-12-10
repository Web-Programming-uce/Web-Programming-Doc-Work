package ec.edu.uce.skillcheck.core.attempt.adapter.out.persistence;

import ec.edu.uce.skillcheck.core.attempt.application.port.out.ChallengeCatalogPort;
import ec.edu.uce.skillcheck.core.challenge.ChallengeRepository;
import java.util.Optional;
import org.springframework.stereotype.Component;

/**
 * Reads the challenge language through the existing challenge repository.
 */
@Component
public class ChallengeCatalogAdapter implements ChallengeCatalogPort {

    private final ChallengeRepository challengeRepository;

    public ChallengeCatalogAdapter(ChallengeRepository challengeRepository) {
        this.challengeRepository = challengeRepository;
    }

    @Override
    public Optional<String> findActiveLanguage(String challengeId) {
        return challengeRepository.findById(challengeId)
                .map(challenge -> challenge.getLanguage());
    }
}
