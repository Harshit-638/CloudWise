import { StagePlaceholder } from "@/components/StagePlaceholder";
import { CLOUDWISE_CONFIG } from "@/config/cloudwise";

export default function SimulatorPage() {
  return <StagePlaceholder item={CLOUDWISE_CONFIG.roadmapPages.simulator} />;
}
