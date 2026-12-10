package ec.edu.uce.skillcheck.core.evaluation.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

import ec.edu.uce.skillcheck.core.evaluation.application.EvaluationService;
import ec.edu.uce.skillcheck.core.evaluation.application.TipSelector;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.ClarityEvaluatorPort;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.EvaluationRepository;
import ec.edu.uce.skillcheck.core.evaluation.application.port.out.SpeechToTextPort;
import ec.edu.uce.skillcheck.core.evaluation.domain.FillerDetector;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;

/**
 * Guards the Spring wiring of the evaluation package.
 *
 * <p>The unit tests build the service by hand, so a missing bean for a framework-free domain class
 * (for example {@link FillerDetector}) only showed up when the Compose stack started the real
 * application context.</p>
 */
class EvaluationWiringTest {

    @Test
    void theEvaluationServiceIsInstantiableBySpring() {
        try (AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext()) {
            context.registerBean(EvaluationRepository.class, () -> mock(EvaluationRepository.class));
            context.registerBean(SpeechToTextPort.class, () -> mock(SpeechToTextPort.class));
            context.registerBean(ClarityEvaluatorPort.class, () -> mock(ClarityEvaluatorPort.class));
            context.register(AsyncConfig.class, EvaluationService.class, TipSelector.class);
            context.refresh();

            assertThat(context.getBean(FillerDetector.class)).isNotNull();
            assertThat(context.getBean(EvaluationService.class)).isNotNull();
        }
    }
}
