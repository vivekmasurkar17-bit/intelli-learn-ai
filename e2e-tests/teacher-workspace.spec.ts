import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("teacher can navigate through functional workspace views", async ({ page }) => {
  await loginAsDemo(page, "Teacher");

  await page.getByRole("button", { name: "My classes", exact: true }).click();
  await expect(page.getByRole("heading", { name: "My classes" })).toBeVisible();
  await expect(page.getByText("CS-101 · Introduction to Computer Science", { exact: true })).toBeVisible();
  await expect(page.getByText("42 students", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Assignments", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Assignments" })).toBeVisible();
  await page.getByRole("button", { name: "Create Assignment" }).click();
  await page.getByLabel("Assignment title").fill("Binary tree checkpoint");
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Binary tree checkpoint", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Student progress", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Student progress" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Individual readiness" })).toBeVisible();
  await page.getByRole("combobox", { name: "Progress class" }).selectOption("Database Systems");
  await expect(page.getByText("Weekly attendance for Database Systems.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Resources", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Resources" })).toBeVisible();
  await page.getByLabel("Resource link title").fill("Course syllabus");
  await page.getByRole("button", { name: "Add shared link" }).click();
  await expect(page.getByText("Course syllabus", { exact: true })).toBeVisible();
});
