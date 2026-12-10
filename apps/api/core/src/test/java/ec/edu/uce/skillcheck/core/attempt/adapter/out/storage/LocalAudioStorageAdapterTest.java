package ec.edu.uce.skillcheck.core.attempt.adapter.out.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import ec.edu.uce.skillcheck.core.attempt.application.AudioStorageException;
import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class LocalAudioStorageAdapterTest {

    @TempDir
    Path tempDir;

    @Test
    void storesAndDeletesInsideTheBaseDirectory() throws Exception {
        LocalAudioStorageAdapter adapter = new LocalAudioStorageAdapter(tempDir.toString());
        byte[] audio = {1, 2, 3, 4, 5};

        adapter.store("attempts/user-1/attempt.webm", new ByteArrayInputStream(audio), audio.length);

        Path stored = tempDir.resolve("attempts/user-1/attempt.webm");
        assertThat(stored).exists();
        assertThat(Files.readAllBytes(stored)).isEqualTo(audio);

        adapter.delete("attempts/user-1/attempt.webm");
        assertThat(stored).doesNotExist();
    }

    @Test
    void rejectsAnOverwriteAndLeavesTheOriginalFile() throws Exception {
        LocalAudioStorageAdapter adapter = new LocalAudioStorageAdapter(tempDir.toString());
        String key = "attempts/attempt.webm";
        adapter.store(key, new ByteArrayInputStream(new byte[] {1}), 1);

        assertThatThrownBy(() -> adapter.store(key, new ByteArrayInputStream(new byte[] {2}), 1))
                .isInstanceOf(AudioStorageException.class);

        assertThat(Files.readAllBytes(tempDir.resolve(key))).containsExactly((byte) 1);
        try (var files = Files.list(tempDir.resolve("attempts"))) {
            assertThat(files.map(Path::getFileName).map(Path::toString)).containsExactly("attempt.webm");
        }
    }

    @Test
    void rejectsAnIncompleteStreamWithoutLeavingAnyFile() throws Exception {
        LocalAudioStorageAdapter adapter = new LocalAudioStorageAdapter(tempDir.toString());

        assertThatThrownBy(() -> adapter.store("attempts/attempt.webm", new ByteArrayInputStream(new byte[] {1}), 2))
                .isInstanceOf(AudioStorageException.class);

        try (var files = Files.list(tempDir.resolve("attempts"))) {
            assertThat(files).isEmpty();
        }
    }

    @Test
    void rejectsPathTraversal() {
        LocalAudioStorageAdapter adapter = new LocalAudioStorageAdapter(tempDir.toString());

        assertThatThrownBy(() -> adapter.store("../escape.webm", new ByteArrayInputStream(new byte[1]), 1))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> adapter.resolve("attempts/../../escape.webm"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void rejectsAbsoluteKeys() {
        LocalAudioStorageAdapter adapter = new LocalAudioStorageAdapter(tempDir.toString());

        assertThatThrownBy(() -> adapter.resolve(tempDir.getParent().resolve("outside.webm").toString()))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> adapter.resolve(" "))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
