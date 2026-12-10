package ec.edu.uce.skillcheck.core.evaluation.config;

import ec.edu.uce.skillcheck.core.evaluation.domain.FillerDetector;
import java.util.concurrent.Executor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.concurrent.ThreadPoolTaskExecutor;

/**
 * Dedicated executor for evaluation, so an STT call never blocks the request threads.
 */
@Configuration
@EnableAsync
public class AsyncConfig {

    /**
     * The detector is a framework-free domain class, so it is wired here instead of annotating the
     * domain with {@code @Component}.
     */
    @Bean
    public FillerDetector fillerDetector() {
        return new FillerDetector();
    }

    @Bean(name = "evaluationExecutor")
    public Executor evaluationExecutor() {
        ThreadPoolTaskExecutor executor = new ThreadPoolTaskExecutor();
        executor.setCorePoolSize(2);
        executor.setMaxPoolSize(4);
        executor.setQueueCapacity(50);
        executor.setThreadNamePrefix("evaluation-");
        executor.setWaitForTasksToCompleteOnShutdown(true);
        executor.initialize();
        return executor;
    }
}
