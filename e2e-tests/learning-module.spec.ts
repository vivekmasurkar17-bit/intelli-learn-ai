import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student can complete a lesson checkpoint with AI tutor guidance", async ({ page }) => {
  await loginAsDemo(page);

  await page.getByRole("button", { name: "Learning plan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Python to intelligent systems" })).toBeVisible();
  await expect(page.getByText("AI Foundations: From Python to Models")).toBeVisible();

  await page.getByRole("button", { name: /Hash maps and fast lookup/ }).click();
  await expect(page.getByRole("heading", { name: "Hash maps and fast lookup" })).toBeVisible();
  await expect(page.getByText("frequency[item] = frequency.get(item, 0) + 1")).toBeVisible();

  await page.getByRole("button", { name: "Looking up a value by its key" }).click();
  await page.getByRole("button", { name: "Check answer" }).click();
  await expect(page.getByText("Correct — this concept is sticking.")).toBeVisible();

  await page.getByRole("button", { name: "Ask AI tutor" }).first().click();
  await expect(page.getByRole("complementary", { name: "AI tutor panel" })).toBeVisible();
  await page.getByRole("button", { name: "Explain Simply" }).click();
  await expect(page.getByText("Think of Big O like a growth forecast")).toBeVisible();

  await page.getByRole("button", { name: "Back to learning plan" }).click();
  await expect(page).toHaveURL(/\/learning-plan$/);
  await expect(page.getByRole("heading", { name: "Keep building your momentum." })).toBeVisible();
});
