import { test as base } from "@playwright/test";
import { resetE2eDatabase } from "../helpers/database";

export const test = base.extend<{ resetDatabase: void }>({
  resetDatabase: [
    async ({}, use) => {
      resetE2eDatabase();
      await use();
    },
    { auto: true },
  ],
});

export { expect } from "@playwright/test";
