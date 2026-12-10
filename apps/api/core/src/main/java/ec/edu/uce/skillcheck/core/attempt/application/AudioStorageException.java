package ec.edu.uce.skillcheck.core.attempt.application;

/**
 * The audio bytes could not be read or written. The message is generic on purpose: storage paths
 * and file names must never reach the client or the logs.
 */
public class AudioStorageException extends RuntimeException {

    public AudioStorageException(String message) {
        super(message);
    }

    public AudioStorageException(String message, Throwable cause) {
        super(message, cause);
    }
}
