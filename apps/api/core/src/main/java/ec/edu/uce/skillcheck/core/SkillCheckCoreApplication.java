package ec.edu.uce.skillcheck.core;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SkillCheckCoreApplication {

    public static void main(String[] args) {
        SpringApplication.run(SkillCheckCoreApplication.class, args);
    }
}
