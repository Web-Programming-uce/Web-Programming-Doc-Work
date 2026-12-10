package ec.edu.uce.skillcheck.core.attempt.adapter.out.storage;

import ec.edu.uce.skillcheck.core.attempt.application.AudioStorageException;
import ec.edu.uce.skillcheck.core.attempt.application.port.out.AudioStoragePort;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.PriorityQueue;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Stores audio on the local filesystem under {@code AUDIO_STORAGE_PATH}.
 *
 * <p>Every key is resolved against the base directory and must stay inside it, which blocks path
 * traversal even if a key is ever built from untrusted data.</p>
 */
@Component
public class LocalAudioStorageAdapter implements AudioStoragePort {

    private static final String ATTEMPTS_DIRECTORY = "attempts";
    private static final String UUID_TEXT = "[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}";
    private static final Pattern UPLOAD_NAME = Pattern.compile(
            "^(" + UUID_TEXT + ")-" + UUID_TEXT + "\\.(webm|ogg|wav|m4a)$");
    private static final Comparator<StaleUpload> BY_KEY = Comparator.comparing(StaleUpload::key);

    private final Path baseDirectory;

    public LocalAudioStorageAdapter(
            @Value("${skillcheck.audio.storage-path:/data/audio}") String baseDirectory) {
        this.baseDirectory = Paths.get(baseDirectory).toAbsolutePath().normalize();
    }

    @Override
    public void store(String key, InputStream content, long size) {
        Path target = resolve(key);
        try {
            Files.createDirectories(target.getParent());
            Path staging = target.resolveSibling("." + target.getFileName() + ".tmp");
            Files.createFile(staging);
            try {
                long bytes = Files.copy(content, staging, StandardCopyOption.REPLACE_EXISTING);
                if (bytes != size) {
                    throw new AudioStorageException("The stored audio size does not match the upload.");
                }
                Files.move(staging, target);
            } finally {
                Files.deleteIfExists(staging);
            }
        } catch (IOException ex) {
            throw new AudioStorageException("The audio could not be stored.", ex);
        }
    }

    @Override
    public void delete(String key) {
        try {
            Files.deleteIfExists(resolve(key));
        } catch (IOException ex) {
            throw new AudioStorageException("The audio could not be deleted.", ex);
        }
    }

    @Override
    public List<StaleUpload> findStaleUploads(Instant before, String afterKey, int limit) {
        Path directory = baseDirectory.resolve(ATTEMPTS_DIRECTORY);
        if (!Files.isDirectory(directory, LinkOption.NOFOLLOW_LINKS)) {
            return List.of();
        }
        PriorityQueue<StaleUpload> candidates = new PriorityQueue<>(limit, BY_KEY.reversed());
        try (var entries = Files.newDirectoryStream(directory)) {
            for (Path entry : entries) {
                String name = entry.getFileName().toString();
                String key = ATTEMPTS_DIRECTORY + "/" + name;
                if (key.compareTo(afterKey) <= 0) {
                    continue;
                }
                boolean staging = name.startsWith(".") && name.endsWith(".tmp");
                Matcher matcher = UPLOAD_NAME.matcher(staging ? name.substring(1, name.length() - 4) : name);
                if (!matcher.matches()) {
                    continue;
                }
                try {
                    BasicFileAttributes attributes = Files.readAttributes(
                            entry, BasicFileAttributes.class, LinkOption.NOFOLLOW_LINKS);
                    if (!attributes.isRegularFile() || !attributes.lastModifiedTime().toInstant().isBefore(before)) {
                        continue;
                    }
                } catch (NoSuchFileException ex) {
                    // Another replica may have reconciled this candidate already.
                    continue;
                }
                StaleUpload candidate = new StaleUpload(UUID.fromString(matcher.group(1)), key);
                if (candidates.size() < limit) {
                    candidates.add(candidate);
                } else if (BY_KEY.compare(candidate, candidates.element()) < 0) {
                    candidates.remove();
                    candidates.add(candidate);
                }
            }
        } catch (IOException ex) {
            throw new AudioStorageException("Audio upload reconciliation could not read the storage directory.", ex);
        }
        return candidates.stream().sorted(BY_KEY).toList();
    }

    /**
     * Resolves a key inside the base directory. Package-private so the traversal test can exercise it
     * directly without writing files.
     */
    Path resolve(String key) {
        if (key == null || key.isBlank()) {
            throw new IllegalArgumentException("The storage key is required.");
        }
        Path target = baseDirectory.resolve(key).normalize();
        if (!target.startsWith(baseDirectory) || target.equals(baseDirectory)) {
            throw new IllegalArgumentException("The storage key is outside the storage root.");
        }
        return target;
    }
}
