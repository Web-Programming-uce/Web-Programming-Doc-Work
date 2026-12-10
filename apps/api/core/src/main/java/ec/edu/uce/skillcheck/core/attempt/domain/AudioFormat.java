package ec.edu.uce.skillcheck.core.attempt.domain;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;

/**
 * Audio containers accepted by the upload endpoint, recognised by their real signature instead of
 * the declared file name.
 */
public enum AudioFormat {
    WEBM("webm", Set.of("audio/webm", "video/webm")),
    OGG("ogg", Set.of("audio/ogg", "application/ogg")),
    WAV("wav", Set.of("audio/wav", "audio/x-wav", "audio/wave")),
    MP4("m4a", Set.of("audio/mp4", "audio/m4a", "audio/x-m4a"));

    private final String extension;
    private final Set<String> contentTypes;

    AudioFormat(String extension, Set<String> contentTypes) {
        this.extension = extension;
        this.contentTypes = contentTypes;
    }

    public String extension() {
        return extension;
    }

    /**
     * Detects the container from the first bytes of the file.
     */
    public static Optional<AudioFormat> detect(byte[] header) {
        if (header == null) {
            return Optional.empty();
        }
        if (startsWith(header, new byte[] {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3})) {
            return Optional.of(WEBM);
        }
        if (startsWith(header, new byte[] {'O', 'g', 'g', 'S'})) {
            return Optional.of(OGG);
        }
        if (startsWith(header, new byte[] {'R', 'I', 'F', 'F'})) {
            return Optional.of(WAV);
        }
        if (header.length >= 8 && header[4] == 'f' && header[5] == 't' && header[6] == 'y' && header[7] == 'p') {
            return Optional.of(MP4);
        }
        return Optional.empty();
    }

    /**
     * Removes parameters such as {@code ; codecs=opus} before comparing.
     */
    public boolean acceptsContentType(String contentType) {
        if (contentType == null || contentType.isBlank()) {
            return false;
        }
        String normalized = contentType.split(";", 2)[0].trim().toLowerCase(Locale.ROOT);
        return contentTypes.contains(normalized);
    }

    private static boolean startsWith(byte[] value, byte[] prefix) {
        return value.length >= prefix.length
                && Arrays.equals(Arrays.copyOf(value, prefix.length), prefix);
    }
}
