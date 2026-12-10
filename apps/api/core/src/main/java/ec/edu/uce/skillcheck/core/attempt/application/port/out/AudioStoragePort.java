package ec.edu.uce.skillcheck.core.attempt.application.port.out;

import java.io.InputStream;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Output port for binary audio storage. Implementations must not log object keys or file names.
 */
public interface AudioStoragePort {

    void store(String key, InputStream content, long size);

    void delete(String key);

    List<StaleUpload> findStaleUploads(Instant before, String afterKey, int limit);

    record StaleUpload(UUID attemptId, String key) {
    }
}
