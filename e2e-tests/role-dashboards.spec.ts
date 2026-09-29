import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student workspace shows only the assigned navigation", async ({ page }) => {
  await loginAsDemo(page);

  await expect(page.getByRole("heading", { name: "Good morning, Aarav Sharma" })).toBeVisible();
  await expect(page.getByLabel("Active workspace")).toContainText("Student Workspace");
  await expect(page.getByRole("combobox")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Applications", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "My classes", exact: true })).not.toBeVisible();
});

test("teacher workspace is session-derived and keeps teacher actions available", async ({ page }) => {
  await loginAsDemo(page, "Teacher");

  await expect(page.getByRole("heading", { name: "Teaching overview" })).toBeVisible();
  await expect(page.getByLabel("Active workspace")).toContainText("Teacher Workspace");
  await expect(page.getByRole("combobox")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Applications", exact: true })).not.toBeVisible();
  await expect(page.getByRole("button", { name: "My classes", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Review" }).first().click();
  await expect(page.getByRole("dialog", { name: /Grade SQL joins and normalization/ })).toBeVisible();
  await page.getByRole("button", { name: "A", exact: true }).click();
  await expect(page.getByText("Grade saved for SQL joins and normalization")).toBeVisible();
  await page.getByRole("button", { name: "Open gradebook" }).click();
  await expect(page.getByRole("heading", { name: "Gradebook" })).toBeVisible();
  await page.getByRole("button", { name: "Close teacher view" }).click();
  await page.getByRole("button", { name: "View analytics" }).click();
  await expect(page.getByRole("heading", { name: "Subject analytics" })).toBeVisible();
});
