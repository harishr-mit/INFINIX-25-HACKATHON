import { createAdmin } from "@/lib/supabase/server";
import { FeedbackForm } from "./form";

export const metadata = { title: "Interview feedback · PlacePrep", robots: { index: false, follow: false } };

const Notice = ({ title, text }: { title: string; text: string }) => (
  <div className="mx-auto max-w-md space-y-3 px-4 py-20 text-center"><h1 className="text-xl font-semibold">{title}</h1><p className="text-sm text-muted-foreground">{text}</p></div>
);

export default async function FeedbackPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  // service role, but only for this one token, and only company/role/round leave the server (no notes, no other interviews, no user identity)
  const valid = /^[A-Za-z0-9_-]{20,100}$/.test(token);
  const { data: link } = valid ? await createAdmin().from("experience_links").select("status, interview_experiences(company, role, round)").eq("token", token).maybeSingle() : { data: null };
  if (!link) return <Notice title="Link not valid" text="This feedback link doesn't exist. Please ask the candidate for a new one." />;
  if (link.status === "used") return <Notice title="Feedback already submitted" text="This link has already been used. Thank you for your time!" />;
  if (link.status === "revoked") return <Notice title="Link disabled" text="The candidate has disabled this link. Please ask them for a new one." />;
  const e = link.interview_experiences as unknown as { company: string; role: string; round: string };
  return <FeedbackForm token={token} company={e.company} role={e.role} round={e.round} />;
}
