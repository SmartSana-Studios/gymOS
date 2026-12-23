/** Story 41.1: no record id, token, query or fragment survives address cleaning, and every page of this app is listed. */
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { APP_ROUTES, cleanAddress, cleanPath } from "./analytics-address";

const ORIGIN = "https://owner.example.com";
const ID = "3f2b8c1e-9d4a-4f6b-8a2e-1c5d7e9f0a1b";

describe("cleanPath", () => {
  it.each([
    ["/", "/"],
    ["/members", "/members"],
    ["/members/", "/members"],
    [`/members/${ID}`, "/members/:id"],
    [`/coach/${ID}`, "/coach/:id"],
    ["/coach/classes", "/coach/classes"],
    ["/settings/landing-page/publish", "/settings/landing-page/publish"],
    ["/invite/s3cr3t-token", "/:id/:id"],
    ["/members/Jean%20Dupont/notes", "/members/:id/:id"],
  ])("%s -> %s", (input, expected) => {
    expect(cleanPath(input)).toBe(expected);
  });
});

describe("cleanAddress", () => {
  it.each([
    [`${ORIGIN}/members/${ID}?q=Jean#top`, `${ORIGIN}/members/:id`],
    [`/support-invite?t=s3cr3t`, `${ORIGIN}/support-invite`],
    [`${ORIGIN}/auth/update-password#access_token=abc`, `${ORIGIN}/auth/update-password`],
    ["https://mail.example.net/u/0/inbox/abc123?x=1", "https://mail.example.net/"],
    ["https://user:pass@owner.example.com/plans", `${ORIGIN}/plans`],
  ])("%s -> %s", (input, expected) => {
    expect(cleanAddress(input, ORIGIN)).toBe(expected);
  });

  it.each(["not an address", "members/123", "//evil.example.com/x", "https://[broken", "javascript:alert(1)", ""])("drops %j", (input) => {
    expect(cleanAddress(input, ORIGIN)).toBeUndefined();
  });
});

it("APP_ROUTES names every page under app/", () => {
  const appDir = path.resolve(__dirname, "../app");
  const pages = (readdirSync(appDir, { recursive: true }) as string[])
    .filter((file) => /(^|\/)page\.tsx$/.test(file))
    .map((file) => {
      const segments = file.split("/").slice(0, -1).filter((s) => !s.startsWith("("));
      return `/${segments.map((s) => (s.startsWith("[") ? ":id" : s)).join("/")}`;
    });

  expect(pages.length).toBeGreaterThan(20);
  expect(pages.filter((page) => !(APP_ROUTES as readonly string[]).includes(page))).toEqual([]);
});
