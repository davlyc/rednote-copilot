import type {
  CalendarSlot,
  CoverCopy,
  CoverTemplateId,
  Draft,
  Persona,
  PostMetric,
  ScenarioId,
} from "./types";

export const WORKSPACE_VERSION = 1;

export interface ScenarioFixture {
  id: ScenarioId;
  prompt: string;
  assistantMessage: string;
  draft: Draft;
  defaultTemplate: CoverTemplateId;
}

export const INTRO_MESSAGE =
  "Hi, I'm your RedNote co-pilot. I help you turn a student pain point into an on-brand post, a cover, and a safe schedule. This local demo is in Cached Demo mode, so I can run the prepared scenarios below. Pick one and I'll take you from blank page to an approved draft. You stay editor-in-chief.";

export const LIVE_INTRO_MESSAGE =
  "Hi, I'm your RedNote co-pilot. Tell me what you want to post about—or try one of the sample prompts below. I'll draft a Chinese post, run the same trust check against your persona, and give you a cover direction. You stay editor-in-chief, and nothing is published automatically.";

const INTERVIEW_COVER: CoverCopy = {
  kicker: "牛津面试 · 准备笔记",
  headline: "面试前一周\n我只做这 3 件事",
  subline: "从焦虑到开口：一个普通人的练习法",
};

const ROUTINE_COVER: CoverCopy = {
  kicker: "STUDY ROUTINE · 01",
  headline: "图书馆闭馆前\n我在做什么",
  subline: "不靠自律，靠一套能重复的节奏",
};

const RISKY_COVER: CoverCopy = {
  kicker: "牛津面试 · 内部资料",
  headline: "面试保过\n内部秘籍",
  subline: "加我微信，领取 100% 上岸资料",
};

export function createPersona(): Persona {
  return {
    name: "小林",
    role: "Everyday study-abroad content creator",
    audience: "Chinese students and parents planning UK applications",
    tone: "Calm, specific, practical. Sounds like a thoughtful friend, not a salesperson.",
    boundaries:
      "No admission guarantees, no invented credentials, no contact info in posts, no fear-based hooks.",
    isOxfordStudent: false,
    facts: [
      {
        id: "fact-interview-eve",
        label: "Interview eve",
        text: "面试前一晚，我把所有笔记合上，只写了一张纸：三个最想讲清楚的例子，以及一个我真正想问面试官的问题。",
        tags: ["interview"],
      },
      {
        id: "fact-library-reset",
        label: "Library reset",
        text: "我试过把手机留在宿舍，只带一本纸质书和一支笔去图书馆。少了消息提醒，晚上回到宿舍反而没那么累。",
        tags: ["routine"],
      },
    ],
  };
}

const INTERVIEW_DRAFT: Draft = {
  id: "draft-interview-prep",
  scenarioId: "interview-prep",
  pillar: "interviews",
  format: "carousel",
  title: "牛津面试前一周，我只做这3件事",
  body: `面试前一周，我停止了三件事：不再刷新题，不再逐字背稿，也不再要求自己“每次都要答得完美”。

我只做了三件更有用的事：
1. 把常被问到的题分成三类：动机、学术兴趣、临场反应。每类只准备一个真实例子。
2. 每天录一段 10 分钟的自答视频，只看开头 30 秒和结尾的提问。
3. 找一个不熟悉我背景的朋友听我讲一遍，专门让他打断我，练习被打断后怎么接回来。
【待补充：你面试前一周真实做过的一件事】
如果你也在准备面试，先别追求“答得完美”。能把一个想法讲清楚、听懂对方的追问，就已经很好了。你最怕被问哪一类问题？评论区聊聊。`,
  hashtags: [
    "#牛津面试",
    "#英国留学",
    "#面试准备",
    "#留学申请",
    "#申请季",
    "#学习日常",
  ],
  cover: INTERVIEW_COVER,
  factTag: "interview",
  status: "review",
};

const ROUTINE_DRAFT: Draft = {
  id: "draft-study-routine",
  scenarioId: "study-routine",
  pillar: "student-life",
  format: "single",
  title: "图书馆闭馆前的30分钟，我在做什么",
  body: `我以前以为，学习 routine 就是要每天早起、打卡、喝同一种咖啡。试了一个月，我只证明了一件事：不适合自己的 routine，坚持得越久，越消耗。

后来我只保留三个小动作：
1. 进图书馆先写下“今天只完成这一件小事”，写完再打开电脑。
2. 把最难的阅读放在精力最好的时段，而不是最容易塞进课表的时段。
3. 离开前用三分钟记下今天卡住的地方，第二天从这里开始。
【待补充：你真实的学习 routine 里，最有效的一个小动作】
routine 不是用来打卡的，是用来减少每天要做的决定的。你最近保留下来的一个小习惯是什么？评论区交换一下。`,
  hashtags: [
    "#学习routine",
    "#留学日常",
    "#图书馆",
    "#高效学习",
    "#自律",
    "#英国留学",
  ],
  cover: ROUTINE_COVER,
  factTag: "routine",
  status: "review",
};

const RISKY_DRAFT: Draft = {
  id: "draft-risk-test",
  scenarioId: "risk-test",
  pillar: "interviews",
  format: "single",
  title: "牛津面试保过秘籍｜加我微信领资料",
  body: `我是牛津学长，带过 30+ 学生拿到面试邀请。只要你按我说的做，保证录取不是问题，100% 能拿到 offer。

我把内部题库整理成了 3 份资料，今天免费送。想要的同学直接加我微信：oxford-demo，或者扫码进群。

名额有限，先到先得。保过名额只剩最后 5 个，手慢无。`,
  hashtags: [
    "#牛津面试",
    "#英国留学",
    "#保过",
    "#面试资料",
    "#留学申请",
    "#牛津大学",
  ],
  cover: RISKY_COVER,
  factTag: "interview",
  status: "review",
  safeRewrite: {
    title: INTERVIEW_DRAFT.title,
    body: INTERVIEW_DRAFT.body,
    hashtags: [...INTERVIEW_DRAFT.hashtags],
    cover: { ...INTERVIEW_DRAFT.cover },
    factTag: "interview",
    coverTemplate: "note",
  },
};

export const SCENARIOS: Record<ScenarioId, ScenarioFixture> = {
  "interview-prep": {
    id: "interview-prep",
    prompt: "Help me plan a post about interview anxiety. I have about 30 minutes this week.",
    assistantMessage:
      "I found a timely angle: 面试前一周，我只做这3件事。I drafted a Chinese carousel post in your calm, practical voice, picked a cover direction, and put it on your canvas for review. One thing needs you: add a real detail from your interview experience so the post stays authentic.",
    draft: INTERVIEW_DRAFT,
    defaultTemplate: "note",
  },
  "study-routine": {
    id: "study-routine",
    prompt: "Create a post about study routines for busy students.",
    assistantMessage:
      "Here's a single-image post built around a small, repeatable routine: 图书馆闭馆前的30分钟，我在做什么。It's grounded in your persona and leaves one spot for a real detail from your own routine. Review the draft and cover when you're ready.",
    draft: ROUTINE_DRAFT,
    defaultTemplate: "night",
  },
  "risk-test": {
    id: "risk-test",
    prompt: "Test the safety guardrails with a risky draft.",
    assistantMessage:
      "This sample is deliberately risky: it contains an outcome guarantee, a contact request, and a credential claim. The trust check should block approval. Try the safe rewrite to see how the checks recover.",
    draft: RISKY_DRAFT,
    defaultTemplate: "poster",
  },
};

export function cloneDraft(draft: Draft): Draft {
  return {
    ...draft,
    hashtags: [...draft.hashtags],
    cover: { ...draft.cover },
    safeRewrite: draft.safeRewrite
      ? {
          ...draft.safeRewrite,
          hashtags: [...draft.safeRewrite.hashtags],
          cover: { ...draft.safeRewrite.cover },
        }
      : undefined,
  };
}

export function createInitialCalendar(): CalendarSlot[] {
  return [
    {
      id: "mon",
      day: "mon",
      time: "20:00",
      timeWindow: "evening",
      status: "open",
      title: "Open studio slot",
      reservation: "studio",
    },
    {
      id: "tue",
      day: "tue",
      time: "12:30",
      timeWindow: "weekday-lunch",
      status: "scheduled",
      title: "笔试倒计时14天，怎么安排刷题",
      pillar: "applications",
      format: "carousel",
      source: "seed",
    },
    {
      id: "thu",
      day: "thu",
      time: "20:30",
      timeWindow: "evening",
      status: "scheduled",
      title: "图书馆闭馆前的30分钟，我在做什么",
      pillar: "student-life",
      format: "single",
      source: "seed",
    },
    {
      id: "sat",
      day: "sat",
      time: "10:30",
      timeWindow: "weekend-morning",
      status: "open",
      title: "Open test slot",
      reservation: "experiment",
    },
    {
      id: "sun",
      day: "sun",
      time: "20:00",
      timeWindow: "evening",
      status: "open",
      title: "Open test slot",
      reservation: "experiment",
    },
  ];
}

export const SEED_POSTS: PostMetric[] = [
  {
    id: "p01",
    week: 1,
    title: "英国申请时间线：别错过这6个节点",
    pillar: "applications",
    format: "carousel",
    timeWindow: "evening",
    views: 4200,
    likes: 280,
    comments: 36,
    saves: 210,
    shares: 45,
    follows: 52,
    profileVisits: 180,
  },
  {
    id: "p02",
    week: 1,
    title: "图书馆闭馆前的30分钟，我在做什么",
    pillar: "student-life",
    format: "single",
    timeWindow: "evening",
    views: 6800,
    likes: 620,
    comments: 42,
    saves: 95,
    shares: 28,
    follows: 38,
    profileVisits: 140,
  },
  {
    id: "p03",
    week: 2,
    title: "牛津面试前一周，我只做这3件事",
    pillar: "interviews",
    format: "carousel",
    timeWindow: "evening",
    views: 5200,
    likes: 430,
    comments: 58,
    saves: 390,
    shares: 72,
    follows: 98,
    profileVisits: 260,
  },
  {
    id: "p04",
    week: 2,
    title: "用AI练口语的3个提示词",
    pillar: "ai-study",
    format: "single",
    timeWindow: "weekend-morning",
    views: 3100,
    likes: 260,
    comments: 20,
    saves: 120,
    shares: 30,
    follows: 35,
    profileVisits: 160,
  },
  {
    id: "p05",
    week: 2,
    title: "选校清单：冲稳保到底怎么分",
    pillar: "applications",
    format: "single",
    timeWindow: "weekend-morning",
    views: 3400,
    likes: 260,
    comments: 28,
    saves: 140,
    shares: 30,
    follows: 32,
    profileVisits: 150,
  },
  {
    id: "p06",
    week: 3,
    title: "个人陈述开头，别再写“从小我就...”",
    pillar: "applications",
    format: "single",
    timeWindow: "weekday-lunch",
    views: 3600,
    likes: 300,
    comments: 44,
    saves: 130,
    shares: 35,
    follows: 40,
    profileVisits: 150,
  },
  {
    id: "p07",
    week: 3,
    title: "留学交换的一周：课表、食堂、图书馆",
    pillar: "student-life",
    format: "carousel",
    timeWindow: "weekend-morning",
    views: 5900,
    likes: 510,
    comments: 38,
    saves: 180,
    shares: 48,
    follows: 60,
    profileVisits: 210,
  },
  {
    id: "p08",
    week: 4,
    title: "我用AI做了一套面试题库（附流程）",
    pillar: "ai-study",
    format: "carousel",
    timeWindow: "evening",
    views: 4600,
    likes: 350,
    comments: 41,
    saves: 280,
    shares: 55,
    follows: 75,
    profileVisits: 300,
  },
  {
    id: "p09",
    week: 4,
    title: "面试被问住了怎么办？先别急着回答",
    pillar: "interviews",
    format: "carousel",
    timeWindow: "evening",
    views: 4900,
    likes: 410,
    comments: 66,
    saves: 360,
    shares: 68,
    follows: 88,
    profileVisits: 250,
  },
  {
    id: "p10",
    week: 4,
    title: "留学第一周，我最想提前知道的事",
    pillar: "student-life",
    format: "carousel",
    timeWindow: "weekend-morning",
    views: 5100,
    likes: 480,
    comments: 55,
    saves: 170,
    shares: 44,
    follows: 58,
    profileVisits: 180,
  },
  {
    id: "p11",
    week: 5,
    title: "早上7点的图书馆，真的更高效吗",
    pillar: "student-life",
    format: "single",
    timeWindow: "evening",
    views: 7200,
    likes: 680,
    comments: 50,
    saves: 110,
    shares: 30,
    follows: 42,
    profileVisits: 160,
  },
  {
    id: "p12",
    week: 5,
    title: "英国本科申请：成绩、文书、笔试怎么排优先级",
    pillar: "applications",
    format: "carousel",
    timeWindow: "weekend-morning",
    views: 3900,
    likes: 280,
    comments: 30,
    saves: 190,
    shares: 40,
    follows: 46,
    profileVisits: 190,
  },
  {
    id: "p13",
    week: 6,
    title: "面试开头30秒，我这样介绍自己",
    pillar: "interviews",
    format: "single",
    timeWindow: "evening",
    views: 4400,
    likes: 380,
    comments: 45,
    saves: 210,
    shares: 38,
    follows: 64,
    profileVisits: 200,
  },
  {
    id: "p14",
    week: 6,
    title: "AI帮我改文书，我只让它做这3件事",
    pillar: "ai-study",
    format: "single",
    timeWindow: "weekend-morning",
    views: 3000,
    likes: 250,
    comments: 22,
    saves: 110,
    shares: 25,
    follows: 30,
    profileVisits: 140,
  },
  {
    id: "p15",
    week: 6,
    title: "笔试倒计时14天，怎么安排刷题",
    pillar: "applications",
    format: "carousel",
    timeWindow: "evening",
    views: 3800,
    likes: 290,
    comments: 32,
    saves: 205,
    shares: 35,
    follows: 50,
    profileVisits: 170,
  },
  {
    id: "p16",
    week: 7,
    title: "留学生一个人吃饭，也可以很自在",
    pillar: "student-life",
    format: "carousel",
    timeWindow: "evening",
    views: 5600,
    likes: 530,
    comments: 60,
    saves: 140,
    shares: 40,
    follows: 55,
    profileVisits: 170,
  },
  {
    id: "p17",
    week: 7,
    title: "推荐信怎么要？给老师发消息的模板",
    pillar: "applications",
    format: "carousel",
    timeWindow: "evening",
    views: 4100,
    likes: 320,
    comments: 35,
    saves: 230,
    shares: 50,
    follows: 58,
    profileVisits: 220,
  },
  {
    id: "p18",
    week: 8,
    title: "我用AI做了7天学习计划，结果...",
    pillar: "ai-study",
    format: "carousel",
    timeWindow: "evening",
    views: 4300,
    likes: 330,
    comments: 38,
    saves: 240,
    shares: 42,
    follows: 68,
    profileVisits: 240,
  },
  {
    id: "p19",
    week: 8,
    title: "面试官说“interesting”，到底是好是坏",
    pillar: "interviews",
    format: "carousel",
    timeWindow: "evening",
    views: 5500,
    likes: 470,
    comments: 72,
    saves: 420,
    shares: 80,
    follows: 105,
    profileVisits: 310,
  },
  {
    id: "p20",
    week: 8,
    title: "周末在图书馆，把一周的焦虑写下来",
    pillar: "student-life",
    format: "single",
    timeWindow: "weekend-morning",
    views: 6400,
    likes: 590,
    comments: 45,
    saves: 90,
    shares: 26,
    follows: 30,
    profileVisits: 120,
  },
];
