
import React from 'react';
import { Button } from '@/components/ui/button';
import { Check } from 'lucide-react';

function Feature({ title, desc }: { title: string; desc: string }) {
  return (
    <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/40 border border-border">
      <div className="flex items-center justify-center w-10 h-10 rounded-md bg-gradient-to-br from-primary to-primary/70 text-primary-foreground">
        <Check className="w-5 h-5" />
      </div>
      <div>
        <h4 className="font-semibold text-foreground">{title}</h4>
        <p className="text-sm text-muted-foreground">{desc}</p>
      </div>
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground antialiased">
      <div className="max-w-7xl mx-auto px-6 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Hero */}
          <section>
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium">
                AI • Voice • Multi‑channel
              </div>

              <h1 className="text-4xl sm:text-5xl font-extrabold leading-tight">Sentinel — Smart reminders, powered by AI</h1>

              <p className="text-lg text-muted-foreground max-w-xl">Never miss another important task. Capture reminders by voice or text, let AI extract time, recurrence and location, then deliver across push, email, and WhatsApp.</p>

              <div className="flex flex-wrap gap-3 items-center">
                <Button className="shadow-sm" size="lg">Get started — it's free</Button>
                <a href="#features" className="text-sm text-muted-foreground hover:text-foreground">See features →</a>
              </div>

              <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-muted-foreground">
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">AI Parser</span>
                  <span>Natural language → structured reminders</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">Voice Input</span>
                  <span>Real-time transcription and extraction</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">Multichannel</span>
                  <span>Push, Email & WhatsApp delivery</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">Privacy</span>
                  <span>Keys & audio kept private</span>
                </div>
              </div>
            </div>
          </section>

          {/* Visual / CTA panel */}
          <aside className="p-8 rounded-2xl bg-gradient-to-br from-muted/60 to-background/40 border border-border">
            <div className="space-y-4">
              <div className="rounded-md bg-card p-4">
                <p className="text-sm text-muted-foreground">Try a demo voice reminder</p>
                <div className="mt-3 flex items-center justify-between gap-4">
                  <div className="flex-1">
                    <div className="text-foreground font-medium">"Remind me to send the report tomorrow at 3pm"</div>
                    <div className="text-xs text-muted-foreground">AI extracts: due — tomorrow 15:00 · channel — email</div>
                  </div>
                  <div>
                    <Button variant="outline">Use Voice</Button>
                  </div>
                </div>
              </div>

              <div id="features" className="grid grid-cols-1 gap-3">
                <Feature title="Accurate extraction" desc="Extracts dates, RRULEs, locations and recipients." />
                <Feature title="Fast transcription" desc="Browser speech recognition with server fallback." />
                <Feature title="Multi-channel delivery" desc="Flexible channels including push, email and WhatsApp." />
              </div>

              <div className="pt-4 text-xs text-muted-foreground">Built with Next.js, Tailwind and modern AI tooling.</div>
            </div>
          </aside>
        </div>

        <footer className="mt-20 border-t border-border pt-8 text-sm text-muted-foreground flex items-center justify-between">
          <div>© {new Date().getFullYear()} Sentinel — Asterisk Innovator</div>
          <div className="flex items-center gap-4">
            <a href="/login" className="hover:text-foreground">Sign in</a>
            <a href="/sign-up" className="px-3 py-1 rounded-md bg-primary text-primary-foreground">Get started</a>
          </div>
        </footer>
      </div>
    </main>
  );
}
