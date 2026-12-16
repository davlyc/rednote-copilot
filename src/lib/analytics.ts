import { FORMATS, PILLAR_MAP, PILLARS, TIME_WINDOWS } from "./catalog";
import type {
  AnalystBrief,
  Experiment,
  FormatId,
  PillarId,
  PostMetric,
  TimeWindowId,
} from "./types";

export interface OverviewStats {
  postCount: number;
  views: number;
  likes: number;
  comments: number;
  saves: number;
  shares: number;
  follows: number;
  profileVisits: number;
  saveRate: number;
  followRate: number;
  engagementRate: number;
  profileVisitRate: number;
  avgViews: number;
}

export interface SegmentStats {
  key: string;
  label: string;
  posts: number;
  views: number;
  saves: number;
  follows: number;
  profileVisits: number;
  saveRate: number;
  followRate: number;
  profileVisitRate: number;
  avgViews: number;
}

export interface WeeklyStats {
  week: number;
  label: string;
  views: number;
  saves: number;
  follows: number;
  saveRate: number;
}

function ratio(numerator: number, denominator: number): number {
  return denominator > 0 ? numerator / denominator : 0;
}

function sum(posts: PostMetric[], pick: (post: PostMetric) => number): number {
  return posts.reduce((total, post) => total + pick(post), 0);
}

export function saveRate(post: PostMetric): number {
  return ratio(post.saves, post.views);
}

export function pct(value: number, digits = 2): string {
  return `${(value * 100).toFixed(digits)}%`;
}

export function formatCount(value: number): string {
  return value.toLocaleString("en-US");
}

export function computeOverview(posts: PostMetric[]): OverviewStats {
  const views = sum(posts, (post) => post.views);
  const likes = sum(posts, (post) => post.likes);
  const comments = sum(posts, (post) => post.comments);
  const saves = sum(posts, (post) => post.saves);
  const shares = sum(posts, (post) => post.shares);
  const follows = sum(posts, (post) => post.follows);
  const profileVisits = sum(posts, (post) => post.profileVisits);

  return {
    postCount: posts.length,
    views,
    likes,
    comments,
    saves,
    shares,
    follows,
    profileVisits,
    saveRate: ratio(saves, views),
    followRate: ratio(follows, views),
    engagementRate: ratio(likes + comments + saves + shares, views),
    profileVisitRate: ratio(profileVisits, views),
    avgViews: posts.length ? Math.round(views / posts.length) : 0,
  };
}

function segmentStats(
  key: string,
  label: string,
  posts: PostMetric[],
): SegmentStats {
  const views = sum(posts, (post) => post.views);
  const saves = sum(posts, (post) => post.saves);
  const follows = sum(posts, (post) => post.follows);
  const profileVisits = sum(posts, (post) => post.profileVisits);

  return {
    key,
    label,
    posts: posts.length,
    views,
    saves,
    follows,
    profileVisits,
    saveRate: ratio(saves, views),
    followRate: ratio(follows, views),
    profileVisitRate: ratio(profileVisits, views),
    avgViews: posts.length ? Math.round(views / posts.length) : 0,
  };
}

export function computeByPillar(posts: PostMetric[]): SegmentStats[] {
  return PILLARS.map((pillar) =>
    segmentStats(
      pillar.id,
      pillar.englishName,
      posts.filter((post) => post.pillar === pillar.id),
    ),
  );
}

export function computeByFormat(posts: PostMetric[]): SegmentStats[] {
  const order: FormatId[] = ["single", "carousel"];
  return order.map((format) =>
    segmentStats(
      format,
      FORMATS[format].label,
      posts.filter((post) => post.format === format),
    ),
  );
}

export function computeByTimeWindow(posts: PostMetric[]): SegmentStats[] {
  const order: TimeWindowId[] = ["evening", "weekend-morning", "weekday-lunch"];
  return order.map((window) =>
    segmentStats(
      window,
      TIME_WINDOWS[window].label,
      posts.filter((post) => post.timeWindow === window),
    ),
  );
}

export function computeWeekly(posts: PostMetric[]): WeeklyStats[] {
  const maxWeek = posts.reduce((max, post) => Math.max(max, post.week), 0);
  const weeks: WeeklyStats[] = [];
  for (let week = 1; week <= maxWeek; week += 1) {
    const group = posts.filter((post) => post.week === week);
    const views = sum(group, (post) => post.views);
    const saves = sum(group, (post) => post.saves);
    weeks.push({
      week,
      label: `W${week}`,
      views,
      saves,
      follows: sum(group, (post) => post.follows),
      saveRate: ratio(saves, views),
    });
  }
  return weeks;
}

export function computeTopPosts(
  posts: PostMetric[],
  count = 3,
): PostMetric[] {
  return [...posts]
    .sort((a, b) => {
      const rateDiff = saveRate(b) - saveRate(a);
      if (rateDiff !== 0) return rateDiff;
      return b.saves - a.saves;
    })
    .slice(0, count);
}

export function getSegment(
  segments: SegmentStats[],
  key: string,
): SegmentStats {
  return (
    segments.find((segment) => segment.key === key) ?? {
      key,
      label: key,
      posts: 0,
      views: 0,
      saves: 0,
      follows: 0,
      profileVisits: 0,
      saveRate: 0,
      followRate: 0,
      profileVisitRate: 0,
      avgViews: 0,
    }
  );
}

export function buildAnalystBrief(posts: PostMetric[]): AnalystBrief {
  if (!posts.length) {
    return {
      headline: "Not enough data for an analyst note yet.",
      summary: "Add a few posts and metrics to see patterns.",
      worked: [],
      experiments: [],
      caveat: "No posts in the current data window.",
    };
  }

  const overview = computeOverview(posts);
  const formats = computeByFormat(posts);
  const windows = computeByTimeWindow(posts);
  const topPosts = computeTopPosts(posts, 3);
  const maxWeek = posts.reduce((max, post) => Math.max(max, post.week), 0);

  const carousel = getSegment(formats, "carousel");
  const single = getSegment(formats, "single");
  const evening = getSegment(windows, "evening");
  const weekendMorning = getSegment(windows, "weekend-morning");

  const interviewCarousels = segmentStats(
    "interview-carousel",
    "Interview carousel",
    posts.filter(
      (post) => post.pillar === "interviews" && post.format === "carousel",
    ),
  );
  const studentLifeSingles = segmentStats(
    "student-life-single",
    "Student-life single",
    posts.filter(
      (post) => post.pillar === "student-life" && post.format === "single",
    ),
  );

  const top = topPosts[0];
  const sameTopSegment =
    Boolean(top) &&
    topPosts.length > 1 &&
    topPosts.every(
      (post) => post.pillar === top.pillar && post.format === top.format,
    );
  const headline =
    sameTopSegment && top.format === "carousel"
      ? `${PILLAR_MAP[top.pillar].shortLabel} carousels are your save engine.`
      : top
        ? `“${top.title}” is your save standout.`
        : "Not enough data for an analyst note yet.";

  const summary = `Across ${overview.postCount} synthetic posts and ${formatCount(overview.views)} views, carousels saved at ${pct(carousel.saveRate)} vs ${pct(single.saveRate)} for single-image posts. Interview carousels lead on saves (${pct(interviewCarousels.saveRate)}) and follows (${pct(interviewCarousels.followRate)}); student-life single images average ${formatCount(studentLifeSingles.avgViews)} views but only ${pct(studentLifeSingles.saveRate)} saves. Evening posts saved at ${pct(evening.saveRate)} vs ${pct(weekendMorning.saveRate)} for weekend mornings, though the content mix differs.`;

  const worked = [
    `Carousels saved at ${pct(carousel.saveRate)} vs ${pct(single.saveRate)} for single-image posts.`,
    `Interview carousels averaged ${pct(interviewCarousels.saveRate)} saves and ${pct(interviewCarousels.followRate)} follows across ${interviewCarousels.posts} posts.`,
    `Student-life single images averaged ${formatCount(studentLifeSingles.avgViews)} views but only ${pct(studentLifeSingles.saveRate)} saves.`,
    `Evening posts saved at ${pct(evening.saveRate)} vs ${pct(weekendMorning.saveRate)} for weekend mornings (different content mix).`,
  ];

  const experiments: Experiment[] = [
    {
      id: "exp-interview-carousel",
      title: "Give Saturday's test slot to an interview carousel",
      shortTitle: "Interview carousel",
      description:
        "Turn the open Saturday test slot into a carousel that breaks one common interview question into a 3-step answer. Keep the same calm, practical tone.",
      targetMetric: "Saves per 1,000 views",
      rationale: `Interview carousels averaged ${pct(interviewCarousels.saveRate)} saves and ${pct(interviewCarousels.followRate)} follows across ${interviewCarousels.posts} posts — the strongest segment in the last ${maxWeek} weeks.`,
      confidence: "medium",
      slotId: "sat",
      slotPatch: {
        title: "面试高频题：用 3 步拆解一道题",
        pillar: "interviews",
        format: "carousel",
        timeWindow: "weekend-morning",
        day: "sat",
        time: "10:30",
      },
      calendarReason: `Interview carousels averaged ${pct(interviewCarousels.saveRate)} saves across ${interviewCarousels.posts} posts.`,
    },
    {
      id: "exp-evening-timing",
      title: "Test the student-life slot on a weekday evening",
      shortTitle: "Weekday-evening test",
      description:
        "Place a student-life carousel on Wednesday at 21:00 instead of the weekend morning. Keep the format fixed to isolate timing.",
      targetMetric: "Save rate",
      rationale: `Evening posts saved at ${pct(evening.saveRate)} vs ${pct(weekendMorning.saveRate)} for weekend mornings across ${evening.posts + weekendMorning.posts} posts.`,
      confidence: "low",
      caveat:
        "Timing is confounded by content mix and a small sample. Treat the result as a signal to test, not a proven cause.",
      slotId: "sun",
      slotPatch: {
        title: "留学第一周，我最想提前知道的事",
        pillar: "student-life",
        format: "carousel",
        timeWindow: "evening",
        day: "wed",
        time: "21:00",
      },
      calendarReason: `Timing test: evening posts saved at ${pct(evening.saveRate)} vs ${pct(weekendMorning.saveRate)} for weekend mornings.`,
    },
  ];

  return {
    headline,
    summary,
    worked,
    experiments,
    caveat: `Synthetic demo data: ${overview.postCount} posts over ${maxWeek} weeks. Small sample; treat these as hypotheses for a live pilot, not proof of performance.`,
  };
}

export function pillarFor(key: PillarId) {
  return PILLAR_MAP[key];
}
