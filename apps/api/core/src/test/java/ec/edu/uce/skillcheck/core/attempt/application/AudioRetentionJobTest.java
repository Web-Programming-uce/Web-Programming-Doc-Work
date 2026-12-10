package ec.edu.uce.skillcheck.core.attempt.application;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;

class AudioRetentionJobTest {

    @Test
    void delegatesToTheApplicationService() {
        AttemptService service = mock(AttemptService.class);
        when(service.deleteExpiredAudio()).thenReturn(2);

        new AudioRetentionJob(service).purgeExpiredAudio();

        verify(service).deleteExpiredAudio();
    }
}
