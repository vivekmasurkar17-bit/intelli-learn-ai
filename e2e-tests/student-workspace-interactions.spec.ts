import { test, expect } from "@playwright/test";
import { loginAsDemo } from "./fixtures/demo-auth";

test("student can filter activity and open its linked learning module", async ({ page }) => {
  await loginAsDemo(page);

  await page.getByRole("button", { name: "View all activity" }).click();
  const activityDialog = page.getByRole("dialog", { name: "Activity history" });
  await expect(activityDialog).toBeVisible();
  await expect(activityDialog.getByRole("button", { name: /Submitted DSA assignment/ })).toBeVisible();

  await page.getByLabel("Activity filter").selectOption("Quizzes");
  await expect(activityDialog.getByRole("button", { name: /Completed hash maps quiz/ })).toBeVisible();
  await expect(activityDialog.getByRole("button", { name: /Submitted DSA assignment/ })).not.toBeVisible();

  await activityDialog.getByRole("button", { name: /Completed hash maps quiz/ }).click();
  await expect(page.getByRole("heading", { name: "Python to intelligent systems" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Hash maps and fast lookup" })).toBeVisible();
});

test("student can add a certification and save external profile links", async ({ page }) => {
  await loginAsDemo(page);
  await page.getByRole("button", { name: "Update profile", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Profile management" })).toBeVisible();

  await page.getByRole("button", { name: /Add certifications/ }).click();
  await expect(page.getByRole("dialog", { name: "Add certification" })).toBeVisible();
  await page.getByLabel("Certificate Title").fill("AWS Certified Developer");
  await page.getByLabel("Issuing Organization").fill("Amazon Web Services");
  await page.getByLabel("Issue Date").fill("2025-04-18");
  await page.getByLabel("Credential ID").fill("AWS-123456");
  await page.getByLabel("Credential Link").fill("https://example.com/aws-123456");
  await page.getByRole("button", { name: "Save certification" }).click();

  await expect(page.getByRole("heading", { name: "Verified Certifications" })).toBeVisible();
  await expect(page.getByText("AWS Certified Developer", { exact: true })).toBeVisible();
  await expect(page.getByText("Amazon Web Services", { exact: true })).toBeVisible();
  await expect(page.getByText(/ID AWS-123456/)).toBeVisible();

  await page.getByLabel("Resume URL").fill("https://example.com/aarav-resume");
  await page.getByLabel("GitHub").fill("https://github.com/aarav-sharma");
  await page.getByLabel("LeetCode").fill("https://leetcode.com/aaravcodes");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile Updated Successfully!", { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: "Update profile" }).click();
  await expect(page.getByLabel("Resume URL")).toHaveValue("https://example.com/aarav-resume");
  await expect(page.getByLabel("GitHub")).toHaveValue("https://github.com/aarav-sharma");
  await expect(page.getByLabel("LeetCode")).toHaveValue("https://leetcode.com/aaravcodes");
  await expect(page.getByText("AWS Certified Developer", { exact: true })).toBeVisible();
});
