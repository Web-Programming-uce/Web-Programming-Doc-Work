package ec.edu.uce.skillcheck.core.attempt.application.port.out;

import java.util.Optional;

/**
 * Read-only view of the challenge catalog, so the attempt application layer does not depend on the
 * challenge module implementation.
 */
public interface ChallengeCatalogPort {

    /**
     * Returns the language of an active challenge, or empty when the identifier is unknown.
     */
    Optional<String> findActiveLanguage(String challengeId);
}
