import type { ServiceState, ServiceStatus, StatusPayload } from "../../../shared/types";
import { PROJECTS } from "./projects";

const NAMED_AT_MOST = 3;

const names = new Intl.ListFormat("en", { type: "conjunction" });

export const STATE_LABEL: Record<ServiceState, string | null> = {
  online: null,
  degraded: "Error",
  offline: "Down",
  demo: null,
};

export function healthLine(services: StatusPayload["services"]): string {
  const inState = (state: ServiceState) =>
    PROJECTS.filter((project) => services[project.id].state === state).map(({ name }) => name);
  const down = inState("offline");
  const failing = inState("degraded");
  if (down.length === PROJECTS.length) {
    return "Every app is down.";
  }
  const sentence = (list: string[], one: string, many: string) => {
    if (list.length === 0) {
      return [];
    }
    const subject = list.length > NAMED_AT_MOST ? `${list.length} apps` : names.format(list);
    return [`${subject} ${list.length === 1 ? one : many}.`];
  };
  const problems = [
    ...sentence(down, "is down", "are down"),
    ...sentence(failing, "answers with an error", "answer with errors"),
  ];
  return problems.length > 0 ? problems.join(" ") : "Every app is up.";
}

export function serviceLine(service: ServiceStatus): string {
  const at = new Date(service.checkedAt).toLocaleTimeString("en-GB", { hour12: false });
  if (service.state === "offline") {
    return `Not answering, checked at ${at}`;
  }
  const answer = service.state === "degraded" ? `HTTP ${service.httpStatus} error` : "Up";
  return `${answer}, ${service.latencyMs} ms, checked at ${at}`;
}
