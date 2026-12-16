import { Workspace } from "@/components/workspace";

export const dynamic = "force-dynamic";

export default function Home() {
  const live = Boolean(process.env.GEMINI_API_KEY?.trim());
  return <Workspace mode={live ? "live" : "demo"} />;
}
