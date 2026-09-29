import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student workspace shows only the assigned navigation", async ({ page }) => {
  await loginAsDemo(page);

  await expect(page.getByRole("heading", { name: "Good morning, Aarav Sharma" })).toBeVisible();
  const sidebar = page.getByRole("complementary");
  await expect(sidebar.getByText("Student Workspace", { exact: true })).not.toBeVisible();
  await expect(sidebar.getByText("Student workspace", { exact: true })).not.toBeVisible();
  await expect(sidebar.getByText("Aarav Sharma", { exact: true })).toBeVisible();
  await expect(sidebar.getByText("Student account", { exact: true })).toBeVisible();
  await expect(sidebar.getByText("Manage access", { exact: true })).not.toBeVisible();
  await expect(page.getByRole("combobox")).not.toBeVisible();
  await expect(page.getByRole("button", { name: "Applications", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "My classes", exact: true })).not.toBeVisible();
  await expect(sidebar).toHaveCSS("position", "fixed");
  await expect(sidebar).toHaveCSS("overflow-y", "auto");
  await expect(page.getByRole("main")).toHaveCSS("overflow-y", "auto");

  await page.getByRole("button", { name: /See improvement plan/ }).click();
  await expect(page.getByRole("dialog", { name: "Improvement Plan" })).toBeVisible();
  await expect(page.getByText("Complete Graph Traversal assignment", { exact: true })).toBeVisible();
  await expect(page.getByText("Improve Machine Learning Foundations score", { exact: true })).toBeVisible();
  await expect(page.getByText("62%", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add target to Learning Plan" }).first().click();
  await expect(page.getByRole("button", { name: "Added to Learning Plan" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Close improvement plan" }).click();
});

test("teacher workspace is session-derived and keeps teacher actions available", async ({ page }) => {
  await loginAsDemo(page, "Teacher");

  await expect(page.getByRole("heading", { name: "Teaching overview" })).toBeVisible();
  await expect(page.getByRole("complementary").getByText("Teacher account", { exact: true })).toBeVisible();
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
