import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student can build a readiness plan and complete an AI mock interview", async ({ page }) => {
  await loginAsDemo(page);

  await page.getByRole("button", { name: "Career readiness", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Career readiness studio" })).toBeVisible();
  await page.getByRole("combobox", { name: "Target job profile" }).selectOption("Data Scientist");
  await expect(page.getByText("Statistics", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: /Start this path/ }).first().click();
  await expect(page.getByText("Path added to plan", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Start mock interview" }).click();
  for (let question = 0; question < 3; question += 1) {
    await page.getByLabel("Interview response").fill("I chose a clear technical approach because it improved performance for users. I tested the result and measured the impact.");
    await page.getByRole("button", { name: "Evaluate response" }).click();
    if (question < 2) {
      await expect(page.getByText("Real-time feedback", { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Next question" }).click();
    }
  }

  await expect(page.getByText("Interview complete", { exact: true })).toBeVisible();
  await expect(page.getByText("Saved to your profile and ready for placement review.", { exact: true })).toBeVisible();
});
