import { describe, expect, it } from "vitest";
import { PHONE_COOKIE, PHONE_EARLY_SCRIPT, startsAsPhone, startsAsRail } from "@/components/shell/phone-first";

/** Runs the root layout's early script at a window width; returns the cookie it wrote. */
function run(width: number, isBlocked = false): string {
  const document = { cookie: "" };
  const matchMedia = (query: string) => {
    if (isBlocked) throw new Error("blocked");
    const min = Number(/min-width: (\d+)px/.exec(query)?.[1] ?? 0);
    const max = Number(/max-width: (\d+)px/.exec(query)?.[1] ?? Infinity);
    return { matches: width >= min && width <= max };
  };
  new Function("document", "matchMedia", PHONE_EARLY_SCRIPT)(document, matchMedia);
  return document.cookie;
}

const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36";
const ANDROID_TABLET = "Mozilla/5.0 (Linux; Android 15; Pixel Tablet) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";
const DESKTOP = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

describe("the phone early script (before the first paint)", () => {
  it("marks a phone width below 768 px, as the shell's own test", () => {
    expect(run(390)).toMatch(new RegExp(`^${PHONE_COOKIE}=phone;`));
    expect(run(767)).toMatch(new RegExp(`^${PHONE_COOKIE}=phone;`));
  });
  it("marks 768 to 1100 px as the rail, as the menu's own test", () => {
    expect(run(768)).toMatch(new RegExp(`^${PHONE_COOKIE}=rail;`));
    expect(run(1024)).toMatch(new RegExp(`^${PHONE_COOKIE}=rail;`));
    expect(run(1100)).toMatch(new RegExp(`^${PHONE_COOKIE}=rail;`));
  });
  it("marks wider than 1100 px as wide", () => {
    expect(run(1101)).toMatch(new RegExp(`^${PHONE_COOKIE}=wide;`));
    expect(run(1440)).toMatch(new RegExp(`^${PHONE_COOKIE}=wide;`));
  });
  it("keeps the cookie for the whole site", () => {
    expect(run(390)).toContain(";path=/;");
  });
  it("does nothing when the window can't be read", () => {
    expect(run(390, true)).toBe("");
  });
});

describe("startsAsPhone", () => {
  it("the cookie's answer comes first", () => {
    expect(startsAsPhone("phone", DESKTOP, "?0")).toBe(true);
    expect(startsAsPhone("wide", IPHONE, "?1")).toBe(false);
    expect(startsAsPhone("rail", IPHONE, "?1")).toBe(false);
  });
  it("with no cookie: the mobile hint, then a phone's user agent", () => {
    expect(startsAsPhone(undefined, DESKTOP, "?1")).toBe(true);
    expect(startsAsPhone(undefined, IPHONE, null)).toBe(true);
    expect(startsAsPhone(undefined, ANDROID, null)).toBe(true);
  });
  it("with no cookie: a computer or a tablet starts wide", () => {
    expect(startsAsPhone(undefined, DESKTOP, "?0")).toBe(false);
    expect(startsAsPhone(undefined, ANDROID_TABLET, null)).toBe(false);
    expect(startsAsPhone(undefined, null, null)).toBe(false);
  });
  it("an unknown cookie value is ignored", () => {
    expect(startsAsPhone("yes", DESKTOP, null)).toBe(false);
  });
});

describe("startsAsRail", () => {
  it("only the cookie's rail starts as the rail", () => {
    expect(startsAsRail("rail")).toBe(true);
    expect(startsAsRail("wide")).toBe(false);
    expect(startsAsRail("phone")).toBe(false);
    expect(startsAsRail(undefined)).toBe(false);
  });
});
