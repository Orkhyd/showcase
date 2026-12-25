import type { ProjectId, ProjectItem } from "../../../../shared/types";
import { paletteStyle } from "../../lib/projects";
import { AzPreview } from "./AzPreview";
import { CLimbPreview } from "./CLimbPreview";
import { CorporePreview } from "./CorporePreview";
import { FamillyPreview } from "./FamillyPreview";
import { LimbRumPreview } from "./LimbRumPreview";
import { LimblightPreview } from "./LimblightPreview";
import { NoodlePreview } from "./NoodlePreview";
import { ParagraffePreview } from "./ParagraffePreview";
import { RdlcStudioPreview } from "./RdlcStudioPreview";
import { RecordsRecapPreview } from "./RecordsRecapPreview";
import { RubricPreview } from "./RubricPreview";
import { ToneCoachPreview } from "./ToneCoachPreview";

export interface PreviewProps {
  onJump: (id: ProjectId) => void;
}

function Body({ id, onJump }: { id: ProjectId } & PreviewProps) {
  switch (id) {
    case "limblight":
      return <LimblightPreview onJump={onJump} />;
    case "limb-rum":
      return <LimbRumPreview onJump={onJump} />;
    case "c-limb":
      return <CLimbPreview onJump={onJump} />;
    case "records-recap":
      return <RecordsRecapPreview />;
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
    case "corpore":
      return <CorporePreview />;
    case "noodle":
      return <NoodlePreview />;
    case "rubric":
      return <RubricPreview />;
  }
}

export function Preview({ project, onJump }: { project: ProjectItem } & PreviewProps) {
  return (
    <section
      className="window"
      style={paletteStyle(project)}
      aria-label={`${project.name} interactive preview with sample data`}
    >
      <div className="window-body">
        <Body id={project.id} onJump={onJump} />
      </div>
    </section>
  );
}
