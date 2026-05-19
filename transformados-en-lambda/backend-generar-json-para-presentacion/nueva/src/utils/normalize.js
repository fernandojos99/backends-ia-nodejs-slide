// utils/normalize.js
import { REQUIRED_VARIABLES } from "./variables.js";

export const normalizeData = (data) => {
  const result = {};

  for (const key of REQUIRED_VARIABLES) {
    result[key] = data[key] ?? null;
  }

  return result;
};