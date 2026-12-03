package ec.edu.uce.skillcheck.core.instance;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Exposes the identity of this running replica, taken from the INSTANCE_ID environment variable.
 * The value is never generated: if it is missing, the service reports "local".
 */
@Service
public class InstanceService {

    static final String DEFAULT_INSTANCE_ID = "local";

    private static final Logger log = LoggerFactory.getLogger(InstanceService.class);

    private final String instanceId;

    public InstanceService(@Value("${skillcheck.instance-id:}") String configuredInstanceId) {
        if (configuredInstanceId == null || configuredInstanceId.isBlank()) {
            log.warn("INSTANCE_ID environment variable is not set; using \"{}\" as instance identity.",
                    DEFAULT_INSTANCE_ID);
            this.instanceId = DEFAULT_INSTANCE_ID;
        } else {
            this.instanceId = configuredInstanceId.trim();
        }
    }

    public InstanceResponse getInstance() {
        return new InstanceResponse(instanceId);
    }
}
