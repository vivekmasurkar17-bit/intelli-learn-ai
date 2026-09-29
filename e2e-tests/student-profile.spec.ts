import { test, expect } from "@playwright/test";

test("student can update and save their academic profile", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Good morning, Aarav" })).toBeVisible();
  await page.getByRole("button", { name: "Update profile" }).click();

  await expect(page.getByRole("heading", { name: "Profile management" })).toBeVisible();
  await page.getByLabel("First name").fill("Aaravendra");
  await page.getByLabel("Career goal").fill("Become a Machine Learning Engineer and mentor new developers.");

  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.getByRole("button", { name: "My profile", exact: true }).click();
  await expect(page.getByLabel("First name")).toHaveValue("Aaravendra");

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile Updated Successfully!", { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Update profile" }).click();
  await expect(page.getByLabel("First name")).toHaveValue("Aaravendra");
  await expect(page.getByLabel("Career goal")).toHaveValue("Become a Machine Learning Engineer and mentor new developers.");
});
