import { describe, expect, it } from "vitest";
import {
  buildAnalystBrief,
  computeByFormat,
  computeByPillar,
  computeByTimeWindow,
  computeOverview,
  computeTopPosts,
  computeWeekly,
  formatCount,
  getSegment,
  pct,
  saveRate,
} from "./analytics";
import { SEED_POSTS } from "./demo-data";

describe("analytics", () => {
  it("computes the seeded overview totals", () => {
    const overview = computeOverview(SEED_POSTS);

    expect(overview.postCount).toBe(20);
    expect(overview.views).toBe(95000);
    expect(overview.saves).toBe(4020);
    expect(overview.follows).toBe(1124);
    expect(overview.profileVisits).toBe(3900);
    expect(overview.avgViews).toBe(4750);
    expect(overview.saveRate).toBeCloseTo(4020 / 95000, 10);
    expect(overview.followRate).toBeCloseTo(1124 / 95000, 10);
    expect(pct(overview.saveRate)).toBe("4.23%");
    expect(formatCount(overview.views)).toBe("95,000");
  });

  it("finds the carousel save-rate gap and segment leaders", () => {
    const formats = computeByFormat(SEED_POSTS);
    const carousel = getSegment(formats, "carousel");
    const single = getSegment(formats, "single");

    expect(carousel.posts).toBe(12);
    expect(single.posts).toBe(8);
    expect(carousel.saveRate).toBeCloseTo(3015 / 57100, 10);
    expect(single.saveRate).toBeCloseTo(1005 / 37900, 10);
    expect(pct(carousel.saveRate)).toBe("5.28%");
    expect(pct(single.saveRate)).toBe("2.65%");
    expect(carousel.saveRate).toBeGreaterThan(single.saveRate);

    const pillars = computeByPillar(SEED_POSTS);
    expect(pillars).toHaveLength(4);
    const interviews = getSegment(pillars, "interviews");
    expect(interviews.posts).toBe(4);
    expect(interviews.views).toBe(20000);
    expect(interviews.saves).toBe(1380);

    const windows = computeByTimeWindow(SEED_POSTS);
    expect(windows).toHaveLength(3);
    expect(getSegment(windows, "evening").saveRate).toBeGreaterThan(
      getSegment(windows, "weekend-morning").saveRate,
    );
  });

  it("summarises weekly views and sums back to the overview", () => {
    const weeks = computeWeekly(SEED_POSTS);

    expect(weeks).toHaveLength(8);
    expect(weeks[0].label).toBe("W1");
    expect(weeks[7].label).toBe("W8");
    const totalViews = weeks.reduce((total, week) => total + week.views, 0);
    expect(totalViews).toBe(95000);
  });

  it("ranks top posts by save rate and builds the analyst brief", () => {
    const top = computeTopPosts(SEED_POSTS, 3);
    expect(top.map((post) => post.id)).toEqual(["p19", "p03", "p09"]);
    expect(saveRate(top[0])).toBeGreaterThan(saveRate(top[1]));
    expect(saveRate(top[1])).toBeGreaterThan(saveRate(top[2]));

    const brief = buildAnalystBrief(SEED_POSTS);
    expect(brief.headline).toBe("Interview carousels are your save engine.");
    expect(brief.worked).toHaveLength(4);
    expect(brief.experiments).toHaveLength(2);

    const [interviewExperiment, timingExperiment] = brief.experiments;
    expect(interviewExperiment.id).toBe("exp-interview-carousel");
    expect(interviewExperiment.slotId).toBe("sat");
    expect(interviewExperiment.slotPatch.pillar).toBe("interviews");
    expect(timingExperiment.id).toBe("exp-evening-timing");
    expect(timingExperiment.slotId).toBe("sun");
    expect(timingExperiment.slotPatch.day).toBe("wed");
    expect(timingExperiment.slotPatch.time).toBe("21:00");
    expect(timingExperiment.confidence).toBe("low");
    expect(timingExperiment.caveat).toBeTruthy();
    expect(brief.caveat).toContain("Synthetic demo data");
  });

  it("handles an empty data set without dividing by zero", () => {
    expect(computeOverview([]).saveRate).toBe(0);
    expect(computeWeekly([])).toEqual([]);
    expect(buildAnalystBrief([]).experiments).toEqual([]);
    expect(buildAnalystBrief([]).headline).toContain("Not enough data");
  });
});
