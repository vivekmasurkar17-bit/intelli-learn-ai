import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student can review and clear notification alerts", async ({ page }) => {
  await loginAsDemo(page);

  await expect(page.getByLabel("3 unread notifications")).toBeVisible();
  await page.getByRole("button", { name: "Notifications" }).click();
  const notifications = page.getByRole("dialog", { name: "Notifications" });
  await expect(notifications).toBeVisible();
  await expect(notifications.getByText("DSA assignment due tomorrow", { exact: true })).toBeVisible();
  await expect(notifications.getByText("New grade published", { exact: true })).toBeVisible();
  await expect(notifications.getByText("Placement interview scheduled", { exact: true })).toBeVisible();

  await notifications.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByLabel(/unread notifications/)).not.toBeVisible();
  await expect(notifications.getByRole("button", { name: "Mark all as read" })).toBeDisabled();
});
