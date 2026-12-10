package ec.edu.uce.skillcheck.core.evaluation.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.concurrent.Executor;
import org.junit.jupiter.api.Test;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

class AsyncConfigTest {

    @Test
    void configuresTheEvaluationExecutor() {
        Executor executor = new AsyncConfig().evaluationExecutor();
        ThreadPoolTaskExecutor pool = (ThreadPoolTaskExecutor) executor;

        assertThat(pool.getCorePoolSize()).isEqualTo(2);
        assertThat(pool.getMaxPoolSize()).isEqualTo(4);
        assertThat(pool.getThreadNamePrefix()).isEqualTo("evaluation-");
        assertThat(pool.getThreadPoolExecutor().getQueue().remainingCapacity()).isEqualTo(50);
    }
}
