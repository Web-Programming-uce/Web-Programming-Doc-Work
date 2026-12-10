import { useNavigate, useParams } from "react-router-dom";
import { RecordingPage } from "../recording/RecordingPage";
import { useRecordingSubmission } from "./useRecordingSubmission";

export function RecordingRoute() {
  const { challengeId = "" } = useParams();
  const submission = useRecordingSubmission(challengeId);
  const navigate = useNavigate();
  return <RecordingPage
    onSubmit={submission.submit}
    onSubmitted={(id) => void navigate(`/intentos/${id}`)}
    progress={submission.progress}
    onCancelSubmission={submission.cancel}
  />;
}
