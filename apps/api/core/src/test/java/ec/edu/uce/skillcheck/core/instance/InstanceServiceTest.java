package ec.edu.uce.skillcheck.core.instance;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class InstanceServiceTest {

    @Test
    void usesConfiguredInstanceId() {
        InstanceService service = new InstanceService("core-b");

        assertThat(service.getInstance().instanceId()).isEqualTo("core-b");
    }

    @Test
    void returnsTheSameValueOnEveryCall() {
        InstanceService service = new InstanceService("core-a");

        assertThat(service.getInstance()).isEqualTo(service.getInstance());
    }

    @Test
    void fallsBackToLocalWhenInstanceIdIsMissing() {
        assertThat(new InstanceService(null).getInstance().instanceId()).isEqualTo("local");
        assertThat(new InstanceService("").getInstance().instanceId()).isEqualTo("local");
        assertThat(new InstanceService("   ").getInstance().instanceId()).isEqualTo("local");
    }
}
