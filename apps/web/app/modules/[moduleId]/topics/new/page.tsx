import { TopicWizardScreen } from "../../../../../features/topics/components/topic-wizard-screen";

export default function NewTopicPage({ params }: { params: { moduleId: string } }) {
  return <TopicWizardScreen moduleId={params.moduleId} />;
}
