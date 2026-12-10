import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { ShieldCheck, Clock, CalendarCheck } from 'lucide-react';
import Link from 'next/link';

export default function Home() {
  return (
    <div className="-mt-3">
      {/* Hero Section */}
      <section className="faith-hero relative overflow-hidden px-6 py-24 text-white sm:py-32 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <div className="mb-8 flex justify-center">
            <span className="faith-kicker rounded-full border border-white/20 bg-white/10 px-4 py-2 text-[11px] font-bold uppercase text-emerald-100 backdrop-blur">
              FaithTrack &bull; Attendance hub
            </span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-white sm:text-6xl text-balance">
            Morning Devotion Attendance
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-200 text-balance">
            A calm, focused way to record morning devotion attendance. Check in securely in seconds, then get back to your day.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link href="/devotion">
              <Button size="lg" className="rounded-full bg-emerald-400 px-8 text-emerald-950 hover:bg-emerald-300">Begin devotion check-in</Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="mx-auto max-w-5xl px-6 lg:px-8">
          <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-teal-50 shadow-none">
            <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
              <div className="flex items-start gap-4">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="h-6 w-6" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-lg font-semibold text-slate-950">Attendance is private</p>
                  <p className="mt-1 text-sm leading-6 text-slate-600">Check-in confirmations stay with you. Attendance lists and reports are available only in the staff area.</p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-emerald-700">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Protected records
              </span>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 sm:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:text-center">
            <h2 className="faith-kicker text-xs font-bold uppercase leading-7 text-emerald-600">Built for busy mornings</h2>
            <p className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Everything you need to track participation
            </p>
          </div>
          
          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
            <div className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-2">
              {[
                {
                  title: 'Morning Devotion Attendance',
                  description: 'Students can quickly check in for daily devotion sessions using their Matric Number.',
                  icon: Clock,
                },
                {
                  title: 'Attendance Reports',
                  description: 'Track attendance percentages and generate participation records across the semester.',
                  icon: CalendarCheck,
                },
              ].map((feature) => (
                  <Card key={feature.title} className="bg-white/90 transition-transform duration-200 hover:-translate-y-1">
                    <CardContent className="pt-6">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-50">
                      <feature.icon className="h-5 w-5 text-emerald-700" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-semibold leading-7 text-slate-950">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-slate-500">{feature.description}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
