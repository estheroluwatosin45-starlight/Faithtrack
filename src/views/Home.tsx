import { Button } from '../components/ui/Button';
import { Card, CardContent } from '../components/ui/Card';
import { ShieldCheck, BookOpen, Clock, CalendarCheck, GraduationCap, Search } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { db } from '../lib/db';
import { AttendanceRecord } from '../types';
import { Input } from '../components/ui/Input';
import { formatLagos, getLagosTodayStr } from '../lib/dateUtils';

export default function Home() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    db.getAttendance().then(allRecords => {
      allRecords.sort((a, b) => new Date(b.check_in_time).getTime() - new Date(a.check_in_time).getTime());
      setRecords(allRecords);
    }).catch(err => console.error(err));
  }, []);

  const filtered = searchTerm
    ? records.filter(r => {
        const terms = searchTerm.toLowerCase().trim().split(/\s+/);
        const dateStrFormatted = formatLagos(new Date(r.check_in_time), 'MMMM d yyyy').toLowerCase();
        const dateStrISO = r.attendance_date.toLowerCase();
        const typeStr = r.type.toLowerCase();
        const statusStr = r.status.toLowerCase();
        const nameStr = r.student_name.toLowerCase();
        const matricStr = (r.matric_number || '').toLowerCase();
        const deptStr = r.department.toLowerCase();

        return terms.every(term => {
          // Normalize ordinals (e.g. "12th" -> "12")
          const cleanTerm = term.replace(/(\d+)(st|nd|rd|th)/, '$1');
          
          return nameStr.includes(cleanTerm) || 
                 matricStr.includes(cleanTerm) ||
                 deptStr.includes(cleanTerm) ||
                 typeStr.includes(cleanTerm) ||
                 statusStr.includes(cleanTerm) ||
                 dateStrFormatted.includes(cleanTerm) ||
                 dateStrISO.includes(cleanTerm);
        });
      })
    : records.slice(0, 50); // Show top 50 recent records when not searching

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
            School & Chapel Attendance System
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-slate-200 text-balance">
            A digital platform for managing School, Chapel, and Morning Devotion attendance efficiently and accurately. Mark your attendance securely, or manage participation directly.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/school">
              <Button size="lg" className="rounded-full px-8 bg-emerald-400 text-emerald-950 hover:bg-emerald-300 w-full sm:w-auto">School Check-in</Button>
            </Link>
            <Link href="/devotion">
              <Button size="lg" className="rounded-full border border-white/20 bg-white/10 px-8 text-white hover:bg-white/20 w-full sm:w-auto">Devotion Check-in</Button>
            </Link>
            <Link href="/chapel">
              <Button size="lg" className="rounded-full border border-white/20 bg-white/10 px-8 text-white hover:bg-white/20 w-full sm:w-auto">Chapel Check-in</Button>
            </Link>
          </div>
          <div className="mt-4 flex justify-center">
            <a href="#recent-checkins">
              <Button variant="ghost" size="lg" className="rounded-full px-8 text-emerald-100 hover:bg-white/10 hover:text-white w-full sm:w-auto">View Recent Check-ins <span className="ml-2">↓</span></Button>
            </a>
          </div>
        </div>
      </section>

      {/* Public Attendance Records Section */}
      <section id="recent-checkins" className="py-16">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl lg:text-center mb-12">
            <p className="faith-kicker text-xs font-bold uppercase text-emerald-600">Live activity</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Attendance Directory</h2>
            <p className="mt-4 text-lg text-slate-500">
              {searchTerm ? 'Search Results' : 'Showing the 50 most recent check-ins. Search your name to find all your records.'}
            </p>
          </div>

          {records[0] && (
            <div className="mb-8 flex justify-center">
              <div className="inline-flex items-center gap-2.5 rounded-full border border-emerald-100 bg-emerald-50/80 px-4 py-2.5 text-sm text-emerald-800 shadow-sm backdrop-blur-md">
                <span className="font-semibold text-emerald-900">Last attendance:</span>
                <span>
                  {formatLagos(new Date(records[0].check_in_time), 'MMMM d, yyyy')} &bull; {records[0].type} ({formatLagos(new Date(records[0].check_in_time), 'hh:mm:ss a')})
                </span>
              </div>
            </div>
          )}
          
          <div className="mb-6 max-w-md mx-auto">
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
                <Search className="h-5 w-5 text-gray-400" />
              </div>
              <input
                type="text"
                className="block w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 sm:text-sm sm:leading-6 cursor-text"
                placeholder="Search by name, matric number, department, or date..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <Card>
            <div className="overflow-x-auto">
              <table className="faith-table w-full text-left text-sm">
                <thead className="border-b border-t border-slate-200 bg-slate-50/80 text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-medium">#</th>
                    <th className="px-6 py-3 font-medium">Date</th>
                    <th className="px-6 py-3 font-medium">Name</th>
                    <th className="px-6 py-3 font-medium">Type</th>
                    <th className="px-6 py-3 font-medium">Status</th>
                    <th className="px-6 py-3 font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filtered.map((record, index) => (
                    <tr key={record.id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-medium text-slate-500">{index + 1}</td>
                      <td className="px-6 py-4">{formatLagos(new Date(record.check_in_time), 'MMMM d yyyy')}</td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">{record.student_name}</div>
                        <div className="text-xs text-slate-500">{record.matric_number} &bull; {record.department}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                          record.type === 'Chapel' ? 'bg-blue-50 text-blue-700 ring-blue-600/20' : 
                          record.type === 'School' ? 'bg-amber-50 text-amber-700 ring-amber-600/20' :
                          'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
                        }`}>
                          {record.type}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                          record.status === 'Present' ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 
                          record.status === 'Early' ? 'bg-teal-50 text-teal-700 ring-teal-600/20' : 
                          record.status === 'Late' ? 'bg-amber-50 text-amber-800 ring-amber-600/20' :
                          'bg-rose-50 text-rose-800 ring-rose-600/20'
                        }`}>
                          {record.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-slate-500">
                        {formatLagos(new Date(record.check_in_time), 'hh:mm:ss a')}
                      </td>
                    </tr>
                  ))}
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                        No records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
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
            <div className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-4">
              {[
                {
                  title: 'School Attendance',
                  description: 'Daily check-in for academic activities and regular class sessions.',
                  icon: GraduationCap,
                },
                {
                  title: 'Morning Devotion Attendance',
                  description: 'Students can quickly check in for daily devotion sessions using their Matric Number.',
                  icon: Clock,
                },
                {
                  title: 'Chapel Attendance',
                  description: 'Record participation during weekly chapel services with automated time logging.',
                  icon: BookOpen,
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
