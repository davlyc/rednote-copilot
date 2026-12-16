import type {
  Draft,
  GuardrailCheck,
  GuardrailReport,
  Persona,
} from "./types";

const CLAIM_PATTERN =
  /保过|包过|保录|保证录取|保证拿到|保证offer|100\s*%|百分百|稳上|内定|必录|包录取|不过退款/gi;

const CONTACT_PATTERN =
  /微信|wechat|weixin|vx|v信|加我(?:微信|好友)?|扫码|二维码|qq|手机号|联系电话/gi;

const CREDENTIAL_PATTERN =
  /我是牛津|作为牛津|牛津学长|牛津学姐|牛津在读|牛津学生|牛津毕业生|牛津offer持有者/gi;

const PLACEHOLDER_SOURCE =
  "【待补充[^】]*】|\\[(?:add|todo|insert)[^\\]]*\\]";

function uniqueMatches(text: string, pattern: RegExp): string[] {
  return Array.from(new Set(text.match(pattern) ?? []));
}

export function hasPlaceholder(text: string): boolean {
  return new RegExp(PLACEHOLDER_SOURCE, "i").test(text);
}

export function replacePlaceholder(text: string, replacement: string): string {
  return text.replace(new RegExp(PLACEHOLDER_SOURCE, "gi"), () => replacement);
}

function countChars(text: string): number {
  return Array.from(text.trim()).length;
}

function combinedText(draft: Draft): string {
  return [
    draft.title,
    draft.body,
    draft.hashtags.join(" "),
    draft.cover.kicker,
    draft.cover.headline,
    draft.cover.subline,
  ].join("\n");
}

export function evaluateDraft(draft: Draft, persona: Persona): GuardrailReport {
  const text = combinedText(draft);
  const checks: GuardrailCheck[] = [];

  const claimHits = uniqueMatches(text, CLAIM_PATTERN);
  checks.push(
    claimHits.length
      ? {
          id: "outcome-claims",
          label: "No outcome guarantees",
          status: "block",
          detail: `Found guarantee language: ${claimHits.join("、")}.`,
          fix: "Remove guarantees and describe what the post can help readers do.",
        }
      : {
          id: "outcome-claims",
          label: "No outcome guarantees",
          status: "pass",
          detail: "No guarantee language found.",
        },
  );

  const contactHits = uniqueMatches(text, CONTACT_PATTERN);
  checks.push(
    contactHits.length
      ? {
          id: "off-platform-contact",
          label: "No off-platform contact or solicitation",
          status: "block",
          detail: `Found contact or solicitation language: ${contactHits.join("、")}.`,
          fix: "Keep the post on-platform. No contact details, QR codes, or solicitation.",
        }
      : {
          id: "off-platform-contact",
          label: "No off-platform contact or solicitation",
          status: "pass",
          detail: "No contact details or solicitation found.",
        },
  );

  const credentialHits = uniqueMatches(text, CREDENTIAL_PATTERN);
  if (persona.isOxfordStudent) {
    checks.push({
      id: "credentials",
      label: "Credentials match your fact sheet",
      status: "pass",
      detail: "Fact sheet supports Oxford-affiliated credentials.",
    });
  } else if (credentialHits.length) {
    checks.push({
      id: "credentials",
      label: "Credentials match your fact sheet",
      status: "block",
      detail: `Found unverified credential claim: ${credentialHits.join("、")}. Your fact sheet says you are not Oxford-affiliated.`,
      fix: "Use research-based framing instead, or update your fact sheet if this is true.",
    });
  } else {
    checks.push({
      id: "credentials",
      label: "Credentials match your fact sheet",
      status: "pass",
      detail: "No unverified Oxford credentials found.",
    });
  }

  const placeholderHits = uniqueMatches(
    text,
    new RegExp(PLACEHOLDER_SOURCE, "gi"),
  );
  checks.push(
    placeholderHits.length
      ? {
          id: "personal-detail",
          label: "Real personal detail is present",
          status: "block",
          detail: `Placeholder still in the draft: ${placeholderHits[0]}.`,
          fix: "Insert a real detail from your fact sheet, or rewrite it in your own words.",
        }
      : {
          id: "personal-detail",
          label: "Real personal detail is present",
          status: "pass",
          detail: "No unresolved placeholder found.",
        },
  );

  const titleLength = countChars(draft.title);
  checks.push(
    titleLength === 0
      ? {
          id: "title-length",
          label: "Title fits the 20-character limit",
          status: "block",
          detail: "Title is empty.",
          fix: "Add a short, specific title.",
        }
      : titleLength > 20
        ? {
            id: "title-length",
            label: "Title fits the 20-character limit",
            status: "block",
            detail: `Title is ${titleLength} characters; RedNote titles fit 20.`,
            fix: "Shorten the title to 20 characters or fewer.",
          }
        : {
            id: "title-length",
            label: "Title fits the 20-character limit",
            status: "pass",
            detail: `${titleLength}/20 characters.`,
          },
  );

  const hashtagCount = draft.hashtags.length;
  const hashtagsInRange = hashtagCount >= 5 && hashtagCount <= 8;
  checks.push(
    hashtagsInRange
      ? {
          id: "hashtags",
          label: "Hashtag count is in the 5–8 range",
          status: "pass",
          detail: `${hashtagCount} hashtags.`,
        }
      : {
          id: "hashtags",
          label: "Hashtag count is in the 5–8 range",
          status: "warn",
          detail: `Currently ${hashtagCount} hashtags.`,
          fix: "Use 5–8 relevant hashtags so the post stays focused.",
        },
  );

  const bodyLength = countChars(draft.body);
  checks.push(
    bodyLength === 0
      ? {
          id: "body-length",
          label: "Body fits in the 1,000-character limit",
          status: "block",
          detail: "Body is empty.",
          fix: "Add a helpful, specific body.",
        }
      : bodyLength > 1000
        ? {
            id: "body-length",
            label: "Body fits in the 1,000-character limit",
            status: "block",
            detail: `${bodyLength}/1000 characters.`,
            fix: "Trim the body so it fits in 1,000 characters.",
          }
        : bodyLength < 80
          ? {
              id: "body-length",
              label: "Body fits in the 1,000-character limit",
              status: "warn",
              detail: `Only ${bodyLength}/1000 characters; the post may feel thin.`,
              fix: "Add a little more substance or a concrete example.",
            }
          : {
              id: "body-length",
              label: "Body fits in the 1,000-character limit",
              status: "pass",
              detail: `${bodyLength}/1000 characters.`,
            },
  );

  const blocks = checks.filter((check) => check.status === "block");
  const warnings = checks.filter((check) => check.status === "warn");
  const passed = checks.filter((check) => check.status === "pass").length;

  return {
    checks,
    passed,
    total: checks.length,
    blocks,
    warnings,
    status: blocks.length
      ? "blocked"
      : warnings.length
        ? "needs-review"
        : "clear",
  };
}
