package ec.edu.uce.skillcheck.core.attempt.domain;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class AudioFormatTest {

    private static final byte[] WEBM = {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3, 0, 0, 0, 0};
    private static final byte[] OGG = {'O', 'g', 'g', 'S', 0, 2, 0, 0};
    private static final byte[] WAV = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'A', 'V', 'E'};
    private static final byte[] MP4 = {0, 0, 0, 0x20, 'f', 't', 'y', 'p', 'M', '4', 'A', ' '};

    @Test
    void detectsEachSupportedContainer() {
        assertThat(AudioFormat.detect(WEBM)).contains(AudioFormat.WEBM);
        assertThat(AudioFormat.detect(OGG)).contains(AudioFormat.OGG);
        assertThat(AudioFormat.detect(WAV)).contains(AudioFormat.WAV);
        assertThat(AudioFormat.detect(MP4)).contains(AudioFormat.MP4);
    }

    @Test
    void rejectsUnknownOrMissingSignature() {
        assertThat(AudioFormat.detect(new byte[] {'n', 'o', 'p', 'e'})).isEmpty();
        assertThat(AudioFormat.detect(new byte[] {0x1A})).isEmpty();
        assertThat(AudioFormat.detect(null)).isEmpty();
    }

    @Test
    void acceptsContentTypeWithCodecParameters() {
        assertThat(AudioFormat.WEBM.acceptsContentType("audio/webm; codecs=opus")).isTrue();
        assertThat(AudioFormat.OGG.acceptsContentType("AUDIO/OGG")).isTrue();
    }

    @Test
    void rejectsMismatchedOrBlankContentType() {
        assertThat(AudioFormat.WEBM.acceptsContentType("audio/mp4")).isFalse();
        assertThat(AudioFormat.WAV.acceptsContentType(null)).isFalse();
        assertThat(AudioFormat.WAV.acceptsContentType(" ")).isFalse();
    }
}
