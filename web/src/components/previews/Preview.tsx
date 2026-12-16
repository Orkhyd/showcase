import type { ProjectId, ProjectItem } from "../../../../shared/types";
import { iconUrl, paletteStyle } from "../../lib/projects";
import { AzPreview } from "./AzPreview";
import { CLimbPreview } from "./CLimbPreview";
import { FamillyPreview } from "./FamillyPreview";
import { LimbRumPreview } from "./LimbRumPreview";
import { LimblightPreview } from "./LimblightPreview";
import { ParagraffePreview } from "./ParagraffePreview";
import { RdlcStudioPreview } from "./RdlcStudioPreview";
import { RecordsRecapPreview } from "./RecordsRecapPreview";
import { ToneCoachPreview } from "./ToneCoachPreview";

export interface PreviewProps {
  onJump: (id: ProjectId) => void;
}

const PATHS: Record<ProjectId, string> = {
  limblight: "limblight/night",
  "limb-rum": "limb-rum/room/7QK2",
  "c-limb": "c-limb/edit/paris-texas",
  "records-recap": "records-recap/recap",
  familly: "familly/calendar",
  "az900-trainer": "az900-trainer/review",
  "tone-coach": "tone-coach/studio",
  "rdlc-studio": "rdlc-studio/design/SalesInvoice.rdlc",
  paragraffe: "paragraffe/studio",
};

function Body({ id, onJump }: { id: ProjectId } & PreviewProps) {
  switch (id) {
    case "limblight":
      return <LimblightPreview onJump={onJump} />;
    case "limb-rum":
      return <LimbRumPreview onJump={onJump} />;
    case "c-limb":
      return <CLimbPreview onJump={onJump} />;
    case "records-recap":
      return <RecordsRecapPreview onJump={onJump} />;
    case "familly":
      return <FamillyPreview />;
    case "az900-trainer":
      return <AzPreview />;
    case "tone-coach":
      return <ToneCoachPreview />;
    case "rdlc-studio":
      return <RdlcStudioPreview />;
    case "paragraffe":
      return <ParagraffePreview />;
  }
}

export function Preview({ project, onJump }: { project: ProjectItem } & PreviewProps) {
  return (
    <section
      className="window"
      style={paletteStyle(project)}
      aria-label={`${project.name} interactive preview with sample data`}
    >
      <div className="window-bar">
        <img src={iconUrl(project.id)} alt="" width={18} height={18} />
        <span className="data">{PATHS[project.id]}</span>
        <span className="window-tag">Sample data</span>
      </div>
      <div className="window-body">
        <Body id={project.id} onJump={onJump} />
      </div>
    </section>
  );
}
