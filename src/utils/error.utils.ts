import { serviceProblem } from "./service-error";
export function getErrorMessage(error: unknown): string {
  const problem = serviceProblem(error);
  if (problem) return problem.message;
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Something went wrong. Please try again.";
}
