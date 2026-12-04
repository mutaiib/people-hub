// Times every address for all six sign-in users: npm run measure (research.md section 9, SC-006).
// --url picks the site (default http://localhost:3000). It reads pages only and changes nothing.

import { parseArgs } from "node:util";
import { todayInZone } from "@/lib/domain/dates";
import { parseYear } from "@/lib/domain/leave-input";
import { SECTIONS } from "@/lib/domain/sections";
import { signSession } from "@/lib/domain/session-token";
import { generateCompany } from "@/lib/seed/generate";

const LOADS = 5;
const LIMIT_MS = 2000;
// Wide enough for a department address, "/people?department=" and a 36-character id.
const ADDRESS_WIDTH = 56;
// A request that never answers must not hang the run.
const GIVE_UP_MS = 30_000;

// Every address in contracts/routes.md. "/no-such-page" stands for "anything else". The profile
// addresses need an id, so main() adds them (specs/002-people/research.md section 11).
const PUBLIC_ADDRESSES = ["/sign-in", "/api/status"];
const PEOPLE_SEARCHES = ["/people?q=an", "/people?status=exited"];
const ADDRESSES = [...PUBLIC_ADDRESSES, ...SECTIONS.map((section) => section.href), ...PEOPLE_SEARCHES, "/no-such-page"];
// The row for the six users' own profiles: a different address for each, reported on one line.
const OWN_PROFILE = "/people/<own id>";
// The leave addresses (003 research.md section 12). /my-leave, /approvals and /leave-settings are
// menu sections, so they are in ADDRESSES already.
const APPLY_FOR_LEAVE = "/my-leave/apply";
// Sara's leave, loaded only as the two sign-in users who may open it. One row with a short name.
const SARAS_LEAVE = "/people/<Sara's id>/leave";
const SARAS_LEAVE_READERS = ["Priya Nair", "Arjun Mehta"];
// Kabir's checklist (004 research.md section 12), loaded only as the three who may open it.
const KABIRS_CHECKLIST = "/onboarding/<Kabir's id>";
const KABIRS_CHECKLIST_READERS = ["Priya Nair", "Arjun Mehta", "Kabir Das"];

/** Loads one address and returns the time until the whole answer has arrived. */
async function load(base: URL, path: string, cookie: string): Promise<number> {
  const started = performance.now();
  const response = await fetch(new URL(path, base), {
    headers: { cookie },
    redirect: "manual",
    signal: AbortSignal.timeout(GIVE_UP_MS),
  });
  await response.arrayBuffer();
  const time = performance.now() - started;

  const location = response.headers.get("location");
  const toSignIn = location !== null && new URL(location, base).pathname === "/sign-in";
  if (!PUBLIC_ADDRESSES.includes(path) && toSignIn) {
    throw new Error(
      `${path} sent a signed-in person to /sign-in. SESSION_SECRET does not match the site's secret.`,
    );
  }
  // A fast error or redirect is not a page, so its time would prove nothing.
  const notFound = path === "/no-such-page" && response.status === 404;
  if (response.status !== 200 && !notFound) {
    throw new Error(`${path} answered ${response.status}.`);
  }
  return time;
}

function median(times: number[]): number {
  const sorted = [...times].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

async function main() {
  const { values } = parseArgs({
    options: { url: { type: "string", default: "http://localhost:3000" } },
  });
  const base = new URL(values.url);

  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("Missing setting: SESSION_SECRET. See .env.example.");

  // The ids are the same at every size and on every day, so any date will do.
  const { employees } = generateCompany({ size: 150, today: "2026-01-01" });
  const meera = employees.find((employee) => employee.full_name === "Meera Iyer");
  if (!meera) throw new Error("The sample company has no Meera Iyer.");
  const sara = employees.find((employee) => employee.full_name === "Sara Khan");
  if (!sara) throw new Error("The sample company has no Sara Khan.");
  const kabir = employees.find((employee) => employee.full_name === "Kabir Das");
  if (!kabir) throw new Error("The sample company has no Kabir Das.");
  const today = todayInZone(process.env.COMPANY_TIME_ZONE || "Asia/Kolkata", new Date());
  const nextYearLeave = `/my-leave?year=${parseYear(undefined, today).nextYear}`;
  // The department with the most people who have not exited.
  const inDepartment = new Map<string, number>();
  for (const { department_id, status } of employees) {
    if (status !== "exited") inDepartment.set(department_id, (inDepartment.get(department_id) ?? 0) + 1);
  }
  const [largestDepartment] = [...inDepartment].sort(([, a], [, b]) => b - a)[0];
  const addresses = [
    ...ADDRESSES,
    `/people?department=${largestDepartment}`,
    `/people/${meera.id}`,
    nextYearLeave,
    APPLY_FOR_LEAVE,
  ];
  const users = employees
    .filter((employee) => employee.demo_login_order !== null)
    .sort((a, b) => a.demo_login_order! - b.demo_login_order!);

  console.log(`Measuring ${base.origin}: ${addresses.length + 3} addresses, ${users.length} users, ${LOADS} loads each.`);
  const times = new Map<string, number[]>([...addresses, OWN_PROFILE, SARAS_LEAVE, KABIRS_CHECKLIST].map((path) => [path, []]));
  for (const user of users) {
    const cookie = `ph_session=${signSession(user.id, secret)}`;
    for (const path of addresses) {
      for (let i = 0; i < LOADS; i++) times.get(path)!.push(await load(base, path, cookie));
    }
    for (let i = 0; i < LOADS; i++) times.get(OWN_PROFILE)!.push(await load(base, `/people/${user.id}`, cookie));
    if (SARAS_LEAVE_READERS.includes(user.full_name)) {
      for (let i = 0; i < LOADS; i++) times.get(SARAS_LEAVE)!.push(await load(base, `/people/${sara.id}/leave`, cookie));
    }
    if (KABIRS_CHECKLIST_READERS.includes(user.full_name)) {
      for (let i = 0; i < LOADS; i++) times.get(KABIRS_CHECKLIST)!.push(await load(base, `/onboarding/${kabir.id}`, cookie));
    }
  }

  const ms = (time: number) => `${Math.round(time)} ms`.padStart(10);
  console.log(`${"Address".padEnd(ADDRESS_WIDTH)}${"Median".padStart(10)}${"Slowest".padStart(10)}`);
  for (const [path, list] of times) {
    console.log(`${path.padEnd(ADDRESS_WIDTH)}${ms(median(list))}${ms(Math.max(...list))}`);
  }

  const slow = [...times].filter(([, list]) => Math.max(...list) >= LIMIT_MS).map(([path]) => path);
  if (slow.length > 0) {
    console.log(`FAIL: ${LIMIT_MS / 1000} seconds or more: ${slow.join(", ")}`);
    process.exitCode = 1;
  } else {
    console.log(`PASS: every load took less than ${LIMIT_MS / 1000} seconds.`);
  }
}

main().catch((error: unknown) => {
  const cause = error instanceof Error && error.cause instanceof Error ? ` (${error.cause.message})` : "";
  console.error(error instanceof Error ? `${error.message}${cause}` : error);
  process.exitCode = 1;
});
