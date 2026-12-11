import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/Card';
import { Button } from './ui/Button';
import { Search } from 'lucide-react';
import { db } from '../lib/db';
import { Student } from '../types';
import { formatLagos, getLagosTodayStr } from '../lib/dateUtils';

interface AttendanceFormProps {
  title: string;
  metadata: {
    theme?: string;
    speaker?: string;
    venue: string;
    startTime: string;
  };
}

export function AttendanceForm({ title, metadata }: AttendanceFormProps) {
  const [nameQuery, setNameQuery] = useState('');
  const [student, setStudent] = useState<Student | null>(null);
  const [success, setSuccess] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [isNew, setIsNew] = useState(false);
  const [newFullName, setNewFullName] = useState('');
  const [settings, setSettings] = useState<any>(null);

  React.useEffect(() => {
    db.getStudents().then(list => {
      setStudents(list.sort((a, b) => a.full_name.localeCompare(b.full_name)));
    });
    db.getSettings().then(setSettings);
  }, []);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = nameQuery.trim();
    if (!trimmedName) return;
    const found = await db.getStudentByMatric(trimmedName);
    if (found) {
      setStudent(found);
      setIsNew(false);
    } else {
      setNewFullName(trimmedName);
      setIsNew(true);
    }
  };

  const handleAddNewAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFullName.trim()) {
      alert('Please provide your full name.');
      return;
    }
    try {
      const newStudent = await db.saveStudent({
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        full_name: newFullName.trim(),
        department: 'General',
        faculty: 'General',
        level: 'N/A',
        email: '',
        matric_number: `NAME-${crypto.randomUUID()}`
      } as Student);
      setStudents(current => [...current, newStudent].sort((a, b) => a.full_name.localeCompare(b.full_name)));
      setStudent(newStudent);
      await submitAttendanceForStudent(newStudent);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Unable to add this name. Please try again.');
    }
  };

  const submitAttendanceForStudent = async (targetStudent: Student) => {
    // Determine status based on time
    const currentSettings = settings || await db.getSettings();
    let isLate = false;
    const now = new Date();
    const timeString = formatLagos(now, 'HH:mm');
    
    isLate = timeString > currentSettings.devotionLateTime;

    const finalStatus: 'Present' | 'Late' = isLate ? 'Late' : 'Present';

    try {
      await db.saveAttendance({
        student_id: targetStudent.id,
        student_name: targetStudent.full_name,
        matric_number: targetStudent.matric_number,
        department: targetStudent.department,
        level: targetStudent.level,
        attendance_date: getLagosTodayStr(),
        status: finalStatus,
        type: 'Devotion',
      });
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Unable to save this check-in. Please try again.');
      return;
    }

    setSuccess(true);
    setTimeout(async () => {
      setSuccess(false);
      setStudent(null);
       setNameQuery('');
      setIsNew(false);
      // Refresh students list
      const list = await db.getStudents();
      setStudents(list.sort((a, b) => a.full_name.localeCompare(b.full_name)));
    }, 3000);
  };

  const handleSubmit = () => {
    if (!student) return;
    submitAttendanceForStudent(student);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-10 text-center">
        <p className="faith-kicker text-xs font-bold uppercase text-emerald-600">Daily check-in</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">{title}</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-slate-500">Enter your name, confirm your details, and mark today’s devotion attendance.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-1 space-y-4">
          <Card className="border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-teal-50">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg text-emerald-900">Today’s devotion</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-emerald-900">
              <p><strong>Date:</strong> {formatLagos(new Date(), 'MMM dd, yyyy')}</p>
              <p><strong>Time:</strong> {metadata.startTime}</p>
              <p><strong>Venue:</strong> {metadata.venue}</p>
              {metadata.theme && <p><strong>Theme:</strong> {metadata.theme}</p>}
              {metadata.speaker && <p><strong>Speaker:</strong> {metadata.speaker}</p>}
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card>
            <CardContent className="pt-6">
              {!student && !isNew ? (
                <form onSubmit={handleSearch} className="space-y-6">
                  <div className="space-y-2 relative">
                    <label className="block text-sm font-semibold text-slate-800">Your full name</label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                        <Search className="h-5 w-5 text-gray-400" />
                      </div>
                      <input 
                        className="block w-full rounded-2xl border border-slate-200 bg-white py-3 pl-10 pr-4 text-sm text-slate-900 shadow-sm outline-none transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10"
                        value={nameQuery}
                        onChange={(e) => {
                          setNameQuery(e.target.value);
                          setIsNew(false);
                        }}
                        placeholder="Start typing your name..."
                        required
                        autoFocus
                        autoComplete="off"
                      />
                    </div>
                    {nameQuery.length > 0 && (
                      <div className="absolute z-10 mt-1 w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                        <ul className="max-h-60 overflow-auto divide-y divide-gray-100">
                          {students.filter(s => s.full_name.toLowerCase().includes(nameQuery.toLowerCase())).slice(0, 5).map(s => (
                            <li 
                              key={s.id} 
                              className="flex cursor-pointer items-center justify-between px-4 py-3 transition-colors hover:bg-emerald-50"
                              onClick={() => {
                                setNameQuery(s.full_name);
                                setStudent(s);
                                setIsNew(false);
                              }}
                            >
                              <div>
                                <div className="font-medium text-sm text-gray-900">{s.full_name}</div>
                                <div className="text-xs text-gray-500">{s.level} &bull; {s.department}</div>
                              </div>
                              <div className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                                Select
                              </div>
                            </li>
                          ))}
                          {students.filter(s => s.full_name.toLowerCase().includes(nameQuery.toLowerCase())).length === 0 && (
                            <li className="px-4 py-3 text-sm text-gray-500 text-center">
                              No registered match. Continue to add your name.
                            </li>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                  <Button type="submit" className="h-auto w-full rounded-2xl py-3 text-base font-semibold">Continue</Button>
                </form>
              ) : isNew ? (
                <form onSubmit={handleAddNewAndSubmit} className="space-y-6">
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-5">
                    <h4 className="mb-2 text-sm font-semibold text-emerald-900">New name</h4>
                    <p className="mb-4 text-sm text-emerald-800">
                      We could not find this name yet. Confirm it below and we’ll mark today’s devotion attendance.
                    </p>
                    
                    <div className="space-y-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                        <input
                          type="text"
                          required
                          value={newFullName}
                          onChange={(e) => setNewFullName(e.target.value)}
                          className="flex h-10 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex gap-4">
                    <Button type="button" variant="outline" onClick={() => setIsNew(false)} className="flex-1">Back</Button>
                    <Button type="submit" className="flex-1">Add & Check-in</Button>
                  </div>
                </form>
              ) : success ? (
                <div className="text-center py-8 space-y-4">
                  <div className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                    <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900">Devotion marked successfully</h3>
                  <p className="text-slate-500">Thank you, {student?.full_name}. Your check-in is private.</p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <h4 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-500">Confirm check-in</h4>
                    <dl className="grid grid-cols-1 gap-4">
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Full Name</dt>
                        <dd className="mt-1 text-sm text-gray-900">{student?.full_name}</dd>
                      </div>
                    </dl>
                  </div>
                  
                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setStudent(null)} className="flex-1">Cancel</Button>
                    <Button onClick={handleSubmit} className="flex-1 rounded-xl">Confirm check-in</Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
