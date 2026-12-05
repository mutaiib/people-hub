import { describe, expect, it, vi } from "vitest";
import { beginPending, delayedFlag, formAddress, isPlainClick, isRegionPending, PENDING_SHOW_MS, regionKeepsScroll, roomToKeepScroll, subscribePending } from "@/components/ui/view-pending";

describe("beginPending", () => {
  it("marks a region pending until its change ends", () => {
    const end = beginPending("a");
    expect(isRegionPending("a")).toBe(true);
    expect(isRegionPending("b")).toBe(false);
    end();
    expect(isRegionPending("a")).toBe(false);
  });

  it("stays pending until every overlapping change has ended", () => {
    const first = beginPending("list");
    const second = beginPending("list");
    first();
    expect(isRegionPending("list")).toBe(true);
    second();
    expect(isRegionPending("list")).toBe(false);
  });

  it("counts an end called twice once", () => {
    const first = beginPending("x");
    const second = beginPending("x");
    first();
    first();
    expect(isRegionPending("x")).toBe(true);
    second();
    expect(isRegionPending("x")).toBe(false);
  });

  it("tells listeners of each change", () => {
    const heard = vi.fn();
    const stop = subscribePending(heard);
    const end = beginPending("y");
    end();
    stop();
    beginPending("y")();
    expect(heard).toHaveBeenCalledTimes(2);
  });
});

describe("delayedFlag", () => {
  it("waits for the delay before it shows", () => {
    vi.useFakeTimers();
    const onShow = vi.fn();
    const flag = delayedFlag(PENDING_SHOW_MS, onShow);
    flag.set(true);
    vi.advanceTimersByTime(PENDING_SHOW_MS - 1);
    expect(onShow).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(onShow).toHaveBeenCalledWith(true);
    flag.set(false);
    expect(onShow).toHaveBeenLastCalledWith(false);
    vi.useRealTimers();
  });

  it("shows nothing for a change quicker than the delay", () => {
    vi.useFakeTimers();
    const onShow = vi.fn();
    const flag = delayedFlag(PENDING_SHOW_MS, onShow);
    flag.set(true);
    vi.advanceTimersByTime(80);
    flag.set(false);
    vi.advanceTimersByTime(500);
    expect(onShow).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("starts the wait again after a break", () => {
    vi.useFakeTimers();
    const onShow = vi.fn();
    const flag = delayedFlag(100, onShow);
    flag.set(true);
    vi.advanceTimersByTime(90);
    flag.set(false);
    flag.set(true);
    vi.advanceTimersByTime(90);
    expect(onShow).not.toHaveBeenCalled();
    vi.advanceTimersByTime(10);
    expect(onShow).toHaveBeenCalledTimes(1);
    flag.dispose();
    vi.useRealTimers();
  });
});

describe("isPlainClick", () => {
  const click = { button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, defaultPrevented: false };

  it("takes a plain left click on a link that opens here", () => {
    expect(isPlainClick(click, {})).toBe(true);
    expect(isPlainClick(click, { target: "_self" })).toBe(true);
  });

  it("leaves a click with a key held, another button, or already handled to the browser", () => {
    expect(isPlainClick({ ...click, metaKey: true }, {})).toBe(false);
    expect(isPlainClick({ ...click, ctrlKey: true }, {})).toBe(false);
    expect(isPlainClick({ ...click, shiftKey: true }, {})).toBe(false);
    expect(isPlainClick({ ...click, altKey: true }, {})).toBe(false);
    expect(isPlainClick({ ...click, button: 1 }, {})).toBe(false);
    expect(isPlainClick({ ...click, defaultPrevented: true }, {})).toBe(false);
  });

  it("leaves a link that opens elsewhere or downloads to the browser", () => {
    expect(isPlainClick(click, { target: "_blank" })).toBe(false);
    expect(isPlainClick(click, { download: true })).toBe(false);
  });
});

describe("formAddress", () => {
  it("keeps the filled fields in order and drops the empty ones", () => {
    expect(formAddress("/activity-log", [["actor", ""], ["kind", "leave.apply"], ["from", "2026-12-01"], ["to", " "]])).toBe("/activity-log?kind=leave.apply&from=2026-12-01");
  });

  it("gives the bare page when every field is empty", () => {
    expect(formAddress("/activity-log", [["actor", ""], ["about", ""]])).toBe("/activity-log");
  });
});

describe("regionKeepsScroll", () => {
  it("remembers whether the latest change keeps the scroll", () => {
    beginPending("pager", false)();
    expect(regionKeepsScroll("pager")).toBe(false);
    beginPending("pager")();
    expect(regionKeepsScroll("pager")).toBe(true);
    expect(regionKeepsScroll("never-used")).toBe(true);
  });
});

describe("roomToKeepScroll", () => {
  it("holds the room a shorter view would take away", () => {
    expect(roomToKeepScroll({ scrollTop: 202, clientHeight: 796, scrollHeight: 962 })).toBe(36);
  });

  it("holds nothing when the page is still long enough", () => {
    expect(roomToKeepScroll({ scrollTop: 100, clientHeight: 796, scrollHeight: 1500 })).toBe(0);
    expect(roomToKeepScroll({ scrollTop: 0, clientHeight: 796, scrollHeight: 796 })).toBe(0);
  });
});
