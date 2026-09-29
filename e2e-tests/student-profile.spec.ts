import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student can update and save their academic profile", async ({ page }) => {
  await loginAsDemo(page);

  await expect(page.getByRole("heading", { name: "Good morning, Aarav Sharma" })).toBeVisible();
  await page.getByRole("button", { name: "Open user menu" }).click();
  await expect(page.getByRole("menuitem", { name: "Profile Settings" })).toBeVisible();
  await page.getByRole("menuitem", { name: "Profile Settings" }).click();

  await expect(page.getByRole("heading", { name: "Profile management" })).toBeVisible();
  await page.getByLabel("First name").fill("Vivek");
  await page.getByLabel("Last name").fill("Masurkar");
  await page.getByLabel("Career goal").fill("Become a Machine Learning Engineer and mentor new developers.");

  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.getByRole("button", { name: "My profile", exact: true }).click();
  await expect(page.getByLabel("First name")).toHaveValue("Vivek");

  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile Updated Successfully!", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Good morning, Vivek Masurkar" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open user menu" })).toContainText("VM");

  await page.reload();
  await page.getByRole("button", { name: "Update profile" }).click();
  await expect(page.getByLabel("First name")).toHaveValue("Vivek");
  await expect(page.getByLabel("Career goal")).toHaveValue("Become a Machine Learning Engineer and mentor new developers.");
});

test("student cannot save an incomplete required profile", async ({ page }) => {
  await loginAsDemo(page);
  await page.getByRole("button", { name: "Update profile" }).click();
  await page.getByLabel("Department").fill("");
  await page.getByLabel("CGPA").fill("");
  await page.getByRole("button", { name: "Save changes" }).click();

  await expect(page.getByText("Please fill in all required fields", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Department")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByLabel("CGPA")).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByText("Profile Updated Successfully!", { exact: true })).not.toBeVisible();
});
