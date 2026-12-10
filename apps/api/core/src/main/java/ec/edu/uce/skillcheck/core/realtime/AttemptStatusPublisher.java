package ec.edu.uce.skillcheck.core.realtime;

import ec.edu.uce.skillcheck.core.attempt.domain.AttemptStatusChangedEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Bridges application events to the WebSocket handler.
 */
@Component
public class AttemptStatusPublisher {

    private final AttemptStatusWebSocketHandler handler;

    public AttemptStatusPublisher(AttemptStatusWebSocketHandler handler) {
        this.handler = handler;
    }

    @EventListener
    public void onStatusChanged(AttemptStatusChangedEvent event) {
        handler.broadcast(event);
    }
}
