import type { APIErrorData } from "@services/events";

export type EventSaveErrorKey = "invalidData" | "noPermission" | "notFound";

export function eventSaveErrorKey(
  error: APIErrorData,
): EventSaveErrorKey | null {
  switch (error.code) {
    case "VALIDATION_ERROR":
    case "BAD_REQUEST":
      return "invalidData";
    case "FORBIDDEN":
      return "noPermission";
    case "NOT_FOUND":
      return "notFound";
    default:
      return null;
  }
}
