import { test, expect } from "@playwright/test";

test("role switcher opens the correct dashboard and navigation", async ({ page }) => {
  await page.goto("/");

  const roleSwitcher = page.getByRole("combobox", { name: "Role switcher" });
  await expect(roleSwitcher).toHaveValue("Student");
  await expect(page.getByRole("heading", { name: "Good morning, Aarav" })).toBeVisible();

  await roleSwitcher.selectOption("Teacher");
  await expect(page.getByRole("heading", { name: "Teaching overview" })).toBeVisible();
  await expect(page.getByRole("button", { name: "My classes" })).toBeVisible();

  await roleSwitcher.selectOption("Placement Officer");
  await expect(page.getByRole("heading", { name: "Placement command center" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Student pool" })).toBeVisible();

  await roleSwitcher.selectOption("Recruiter");
  await expect(page.getByRole("heading", { name: "Recruiter workspace" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Talent search" })).toBeVisible();

  await roleSwitcher.selectOption("Admin");
  await expect(page.getByRole("heading", { name: "Admin dashboard" })).toBeVisible();
  await expect(page.getByRole("button", { name: "User directory" })).toBeVisible();
});
