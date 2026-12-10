import { challengeCopy as copy } from "./challenge";

export function ChallengeIntro() {
  return (
    <div className="lab-challenge-intro">
      <span className="lab-duration">{copy.duration}</span>
      <h2>{copy.title}</h2>
      <p>{copy.description}</p>
    </div>
  );
}
