import { StudySessionScreen } from "../../../features/lessons/components/study-session-screen";

/** Study session page: the client screen owns the single generate-all load (spec M6). */
export default function TopicLessonPage({ params }: { params: { topicId: string } }) {
  return <StudySessionScreen topicId={params.topicId} />;
}
