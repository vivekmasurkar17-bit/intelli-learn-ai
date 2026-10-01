import { expect, Page } from "@playwright/test";

export async function loginAsDemo(page: Page, role: "Student" | "Teacher" | "Recruiter" = "Student") {
  await page.goto("/auth/login");
  await page.getByRole("button", { name: `Login as ${role}` }).click();
  await expect(page).toHaveURL(new RegExp(`/${role.toLowerCase()}(?:#.*)?$`));
}
