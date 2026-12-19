import Link from "next/link";
import { ArrowRight, BarChart3, Bot, Brain, Building2, Flame, Gauge, Link2, Mic, Play, Share2, Sparkles, Target, Trophy } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "cn";
import { BentoCard, BentoGrid, GradientText, PlatformBadge, Ring, Sparkline, StatCard, type Platform } from "@/components/kit";

export const metadata = { title: "PlacePrep: one readiness score for your placement prep" };

const FEATURES = [
  { icon: Gauge, title: "Unified readiness score", text: "LeetCode, Codeforces, GitHub and built-in practice merged into one number you can actually act on." },
  { icon: BarChart3, title: "Analytics for everything", text: "Topic matrices, rating curves, contribution heatmaps, consistency by weekday and hour, per source." },
  { icon: Bot, title: "AI coach", text: "A plain-words weekly plan and a ranked list of what to fix next, grounded in your real numbers." },
  { icon: Building2, title: "Company gap analysis", text: "Pick target companies and see your match and the exact topics you are missing." },
  { icon: Share2, title: "Shareable profile", text: "A public portfolio page recruiters can open without an account." },
  { icon: Mic, title: "Mock interviews & aptitude", text: "Peer interviews with rubric scores and timed aptitude quizzes, tracked alongside everything else." },
];
const STEPS = [
  { icon: Link2, title: "Connect once", text: "Paste your LeetCode, Codeforces and GitHub handles. No passwords, no API keys." },
  { icon: Sparkles, title: "We merge it", text: "Your public activity and built-in practice become one readiness score and a full analytics hub." },
  { icon: Target, title: "Fix what matters", text: "The coach turns weak spots into a weekly plan; goals track the follow-through." },
];
const SOURCES: Platform[] = ["leetcode", "codeforces", "github", "builtin"];
// deterministic fake activity so SSR and client agree
const HEAT = Array.from({ length: 12 * 7 }, (_, i) => ((i * 37 + (i % 7) * 11) % 9));
const BARS = [["Arrays", 86], ["DP", 54], ["Graphs", 62], ["Trees", 78], ["Strings", 91]] as const;

export default async function Landing() {
  const sb = await createClient();
  const { data: { user } } = await sb.auth.getUser();
  const cta = user ? { href: "/dashboard", label: "Open dashboard" } : { href: "/login", label: "Get started free" };
  const big = cn(buttonVariants({ size: "lg" }), "h-11 rounded-xl px-5 text-base");

  return (
    <div className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[46rem] grid-fade" style={{ backgroundImage: "linear-gradient(oklch(1 0 0 / .05) 1px, transparent 1px), linear-gradient(90deg, oklch(1 0 0 / .05) 1px, transparent 1px)", backgroundSize: "56px 56px" }} />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-12rem] -z-10 h-[30rem] w-[60rem] -translate-x-1/2 rounded-full bg-primary/25 blur-[120px]" />

      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-2 text-lg font-semibold"><span className="grid size-8 place-items-center rounded-lg bg-brand-gradient"><Sparkles className="size-4.5" /></span> PlacePrep</Link>
        <div className="hidden items-center gap-7 text-sm text-muted-foreground md:flex">
          <a href="#features" className="hover:text-foreground">Features</a><a href="#how" className="hover:text-foreground">How it works</a>
        </div>
        <Link href={cta.href} className={cn(buttonVariants({ variant: user ? "default" : "outline" }), "rounded-lg")}>{user ? cta.label : "Sign in"}</Link>
      </nav>

      <header className="mx-auto max-w-4xl px-5 pb-10 pt-12 text-center sm:pt-20">
        <div className="fade-up mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-muted-foreground backdrop-blur">
          <span className="size-1.5 rounded-full bg-success" /> Free to use · LeetCode · Codeforces · GitHub
        </div>
        <h1 className="fade-up delay-1 text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
          Your whole placement prep, <GradientText>one readiness score.</GradientText>
        </h1>
        <p className="fade-up delay-2 mx-auto mt-6 max-w-2xl text-pretty text-base text-muted-foreground sm:text-lg">
          Connect LeetCode, Codeforces and GitHub once. PlacePrep merges them with mock interviews, aptitude and goals into analytics for everything, and an AI coach that tells you what to fix next.
        </p>
        <div className="fade-up delay-3 mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link href={cta.href} className={cn(big, "glow")}>{cta.label} <ArrowRight className="size-4" /></Link>
          {!user && <a href="/login/demo" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 rounded-xl px-5 text-base")}><Play className="size-4" /> Try the live demo</a>}
          <a href="#features" className={cn(buttonVariants({ variant: "ghost", size: "lg" }), "h-11 rounded-xl px-5 text-base")}>See what you get</a>
        </div>
        {!user && <p className="fade-up delay-3 mt-4 text-xs text-muted-foreground">One click, no sign-up. Or <a href="/login/demo?as=weak" className="underline underline-offset-4 hover:text-foreground">view the weak-student demo</a> to see the contrast.</p>}
      </header>

      {/* static product preview: fake but plausible numbers, built from the same kit the app uses */}
      <section aria-label="Product preview" className="fade-up delay-4 mx-auto max-w-6xl px-5">
        <div className="glass-strong glow rounded-2xl p-3 sm:p-4">
          <BentoGrid>
            <BentoCard span={4} title="Readiness" icon={Gauge} className="grid place-items-center">
              <Ring value={78} size={150} stroke={12}><div><div className="text-4xl font-semibold tabular-nums">78</div><div className="text-xs text-muted-foreground">of 100</div></div></Ring>
              <p className="mt-2 text-center text-xs text-muted-foreground">Strong on Arrays and Strings. DP is holding you back.</p>
            </BentoCard>
            <div className="grid grid-cols-2 gap-4 sm:col-span-6 lg:col-span-8">
              <StatCard label="Problems solved" value={412} delta={23} deltaLabel="this month" icon={Trophy} spark={<Sparkline data={[3, 5, 4, 8, 7, 12, 10, 15]} />} />
              <StatCard label="Codeforces rating" value={1384} delta={46} icon={BarChart3} spark={<Sparkline data={[1180, 1210, 1190, 1260, 1310, 1384]} className="text-cyan" />} />
              <StatCard label="Day streak" value={21} icon={Flame} hint="best: 34" spark={<Sparkline data={[1, 2, 3, 4, 5, 3, 4, 5, 6]} className="text-warning" />} />
              <StatCard label="GitHub commits" value={186} delta={12} deltaLabel="vs last month" icon={Link2} spark={<Sparkline data={[4, 9, 6, 11, 8, 14, 17]} className="text-success" />} />
            </div>
            <BentoCard span={5} title="Topic strength" icon={BarChart3}>
              <div className="space-y-2.5">
                {BARS.map(([t, v]) => (
                  <div key={t} className="flex items-center gap-3 text-sm"><span className="w-16 text-muted-foreground">{t}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand-gradient" style={{ width: `${v}%` }} /></div><span className="w-8 text-right tabular-nums">{v}</span></div>
                ))}
              </div>
            </BentoCard>
            <BentoCard span={4} title="Activity, all sources" icon={Flame}>
              <div className="grid grid-flow-col grid-rows-7 gap-1">
                {HEAT.map((v, i) => <span key={i} className="aspect-square rounded-[3px]" style={{ background: v < 2 ? "oklch(1 0 0 / .06)" : `oklch(0.7 0.18 ${290 - v * 9} / ${0.25 + v * 0.08})` }} />)}
              </div>
            </BentoCard>
            <BentoCard span={3} title="AI coach" icon={Bot}>
              <p className="text-sm leading-relaxed text-muted-foreground"><span className="text-foreground">Fix next:</span> do 3 medium DP problems this week. Your acceptance there is 41%, 30 points under your average.</p>
            </BentoCard>
          </BentoGrid>
        </div>
      </section>

      <section aria-label="Works with" className="mx-auto max-w-4xl px-5 py-16 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Works with</p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          {SOURCES.map((p) => <PlatformBadge key={p} platform={p} size={20} className="px-4! py-2! text-sm!" />)}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">Public handles only. No passwords, no tokens from you.</p>
      </section>

      <section id="features" className="mx-auto max-w-6xl scroll-mt-8 px-5 py-12">
        <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Everything you need to <GradientText>get placed</GradientText></h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="glass lift p-5">
              <div className="mb-3 grid size-10 place-items-center rounded-lg bg-primary/15 text-primary"><Icon className="size-5" /></div>
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-5xl scroll-mt-8 px-5 py-16">
        <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">Three steps. Two minutes.</h2>
        <ol className="mt-10 grid gap-4 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className="glass relative p-5">
              <span className="text-gradient text-5xl font-semibold opacity-80">{i + 1}</span>
              <div className="mt-2 flex items-center gap-2 font-semibold"><Icon className="size-4 text-primary" />{title}</div>
              <p className="mt-1 text-sm text-muted-foreground">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-4xl px-5 pb-20">
        <div className="glass-strong glow rounded-3xl px-6 py-12 text-center">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Know exactly where you stand.</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted-foreground">Connect your accounts and see your readiness in seconds.</p>
          <Link href={cta.href} className={cn(big, "mt-6")}>{cta.label} <ArrowRight className="size-4" /></Link>
        </div>
      </section>

      <footer className="border-t border-white/10 px-5 py-8 text-center text-sm text-muted-foreground">
        <Brain className="mx-auto mb-2 size-4 text-primary" /> PlacePrep · built for the Infinix Hackathon · Placement Preparation &amp; Progress Tracking
      </footer>
    </div>
  );
}
