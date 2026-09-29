import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("demo role switcher opens the correct dashboard and navigation", async ({ page }) => {
  await loginAsDemo(page);

  const roleSwitcher = page.locator("aside").getByRole("combobox");
  await expect(roleSwitcher).toHaveValue("Student");
  await expect(page.getByLabel("Active role")).toHaveText("Role: Student");
  await expect(page.getByRole("heading", { name: "Good morning, Aarav Sharma" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Role switcher" })).not.toBeVisible();

  await roleSwitcher.selectOption("Teacher");
  await expect(page.getByLabel("Active role")).toHaveText("Role: Teacher");
  await expect(page.getByRole("heading", { name: "Teaching overview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "My classes" })).toBeVisible();
  await page.getByRole("button", { name: "Review" }).first().click();
  await expect(page.getByRole("dialog", { name: /Grade SQL joins and normalization/ })).toBeVisible();
  await page.getByRole("button", { name: "A", exact: true }).click();
  await expect(page.getByText("Grade saved for SQL joins and normalization")).toBeVisible();
  await page.getByRole("button", { name: "Open gradebook" }).click();
  await expect(page.getByRole("heading", { name: "Gradebook" })).toBeVisible();
  await page.getByRole("button", { name: "Close teacher view" }).click();
  await page.getByRole("button", { name: "View analytics" }).click();
  await expect(page.getByRole("heading", { name: "Subject analytics" })).toBeVisible();
  await page.getByRole("button", { name: "Close teacher view" }).click();

  await roleSwitcher.selectOption("Placement Officer");
  await expect(page.getByLabel("Active role")).toHaveText("Role: Placement Officer");
  await expect(page.getByRole("heading", { name: "Placement command center" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Student pool" })).toBeVisible();

  await roleSwitcher.selectOption("Recruiter");
  await expect(page.getByLabel("Active role")).toHaveText("Role: Recruiter");
  await expect(page.getByRole("heading", { name: "Recruiter workspace" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Talent search" })).toBeVisible();

  await roleSwitcher.selectOption("Admin");
  await expect(page.getByLabel("Active role")).toHaveText("Role: Admin");
  await expect(page.getByRole("heading", { name: "Admin dashboard" })).toBeVisible();
  await expect(page.getByRole("button", { name: "User directory" })).toBeVisible();
});
