package ec.edu.uce.skillcheck.core.challenge;

import ec.edu.uce.skillcheck.core.common.PageResponse;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/challenges")
public class ChallengeController {

    private final ChallengeService challengeService;

    public ChallengeController(ChallengeService challengeService) {
        this.challengeService = challengeService;
    }

    @GetMapping
    public List<ChallengeResponse> listChallenges() {
        return challengeService.listChallenges();
    }

    @GetMapping("/search")
    public PageResponse<ChallengeResponse> searchChallenges(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String language,
            @RequestParam(required = false) Difficulty difficulty,
            @RequestParam(required = false) Objective objective,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "title,asc") String sort) {
        return challengeService.search(q, language, difficulty, objective, page, size, sort);
    }

    @GetMapping("/{id}")
    public ChallengeResponse getChallenge(@PathVariable String id) {
        return challengeService.get(id);
    }

    @PostMapping
    public ResponseEntity<ChallengeResponse> createChallenge(@Valid @RequestBody ChallengeRequest request) {
        ChallengeResponse created = challengeService.create(request);
        return ResponseEntity
                .created(URI.create("/api/v1/challenges/" + created.id()))
                .body(created);
    }

    @PutMapping("/{id}")
    public ChallengeResponse updateChallenge(
            @PathVariable String id, @Valid @RequestBody ChallengeRequest request) {
        return challengeService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteChallenge(@PathVariable String id) {
        challengeService.delete(id);
        return ResponseEntity.status(HttpStatus.NO_CONTENT).build();
    }
}
