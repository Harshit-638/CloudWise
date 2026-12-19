import { StagePlaceholder } from "@/components/StagePlaceholder";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";

export default function AdvisorPage() {
  return <StagePlaceholder item={CLOUDWISE_CONFIG.roadmapPages.advisor} />;
}
