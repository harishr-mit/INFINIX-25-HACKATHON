import { localRunner } from "./local";
import { mockRunner } from "./mock";

export const isMock = () => process.env.RUNNER === "mock";
export const getRunner = () => (isMock() ? mockRunner : localRunner);
export * from "./types";
