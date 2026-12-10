package ec.edu.uce.skillcheck.core.realtime;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatus;
import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatusChangedEvent;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AttemptStatusPublisherTest {

    @Test
    void forwardsTheEventToTheHandler() {
        AttemptStatusWebSocketHandler handler = mock(AttemptStatusWebSocketHandler.class);
        AttemptStatusChangedEvent event =
                new AttemptStatusChangedEvent(UUID.randomUUID(), "user-1", AttemptStatus.SCORED, 100);

        new AttemptStatusPublisher(handler).onStatusChanged(event);

        verify(handler).broadcast(event);
    }
}
