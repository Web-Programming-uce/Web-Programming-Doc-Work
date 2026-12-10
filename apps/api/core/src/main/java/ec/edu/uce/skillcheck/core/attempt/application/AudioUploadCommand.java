package ec.edu.uce.skillcheck.core.attempt.application;

import java.io.IOException;
import java.io.InputStream;

/**
 * Audio upload handed to the application layer. The web adapter reads the signature header and
 * supplies a fresh stream, so the service never depends on {@code MultipartFile}.
 */
public record AudioUploadCommand(
        String contentType,
        long size,
        byte[] header,
        InputStreamSource content,
        Integer durationMs) {

    /**
     * Opens a new stream over the uploaded bytes. A new stream is needed because the signature check
     * consumes the first bytes.
     */
    @FunctionalInterface
    public interface InputStreamSource {
        InputStream open() throws IOException;
    }
}
