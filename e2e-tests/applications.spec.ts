import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student can track and submit an application", async ({ page }) => {
  await loginAsDemo(page);
  await page.getByRole("button", { name: "Applications", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Applications" })).toBeVisible();
  await expect(page.getByText("Vertex Labs", { exact: true })).toBeVisible();
  await expect(page.getByText("Under Review", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Submit application" }).click();
  await page.getByLabel("Company name").fill("Acme Robotics");
  await page.getByLabel("Position title").fill("Robotics Intern");
  await page.getByLabel("Application type").selectOption("Internship");
  await page.getByRole("button", { name: "Apply now" }).click();

  await expect(page.getByText("Application submitted", { exact: true })).toBeVisible();
  await expect(page.getByText("Acme Robotics", { exact: true })).toBeVisible();
  await expect(page.getByText("Robotics Intern", { exact: true })).toBeVisible();
});
