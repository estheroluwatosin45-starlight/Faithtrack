import { NextResponse } from 'next/server';
import { supabase } from '../../../lib/supabaseServer';
import { historicAttendance } from '../../../lib/historicData';

const normalizeName = (name: string) => {
  let cleaned = name.trim();
  // Remove level suffixes like 100L, 200lvl, 100ovl, etc.
  cleaned = cleaned.replace(/\s*\d+\s*(?:lvl|lv|l|ovl|ov)?\s*$/i, "");
  // Remove numbers at start
  cleaned = cleaned.replace(/^\d+\.\s*/, "");
  // Replace non-alphabetic with space
  cleaned = cleaned.replace(/[^a-zA-Z\s]/g, " ");
  // Collapse multiple spaces
  cleaned = cleaned.replace(/\s+/g, " ");
  cleaned = cleaned.trim().toLowerCase();
  
  const aliases: Record<string, string> = {
    "fatile ephzibah": "fatile hepzibah ayoola",
    "fatile hepizibah": "fatile hepzibah ayoola",
    "fatile hepzibah": "fatile hepzibah ayoola",
    "adaran kola charles": "adaran-kola charles",
    "adaron kola charles": "adaran-kola charles",
    "adaron-kola charles": "adaran-kola charles",
    "adarankola charles": "adaran-kola charles",
    "adaronkola charles": "adaran-kola charles",
    "adarana kola charles": "adaran-kola charles",
    "adaran-kola charles": "adaran-kola charles",
    "adeyiwol favor": "adeyiwola favour",
    "adeyiwola favour": "adeyiwola favour",
    "adu moyin": "adu moyinoluwa",
    "adu moyinoluwa": "adu moyinoluwa",
    "mr nathaniel": "oladunjoye nathaniel",
    "mr. nathaniel": "oladunjoye nathaniel",
    "nathaniel": "oladunjoye nathaniel",
    "oladunjole nataniel": "oladunjoye nathaniel",
    "oladunjoye nathaniel": "oladunjoye nathaniel",
    "oliwafemi israel": "oluwafemi israel",
    "akerele damilola": "akerele oluwadamilola",
    "adebayo lfunu samuel": "adebayo itunu samuel",
    "adebayo ifunu samuel": "adebayo itunu samuel",
    "itunu samuel": "adebayo itunu samuel",
    "timothy austin": "timothy pelumi austine",
    "timothy austine": "timothy pelumi austine",
    "timothy ustin": "timothy pelumi austine",
    "akonolafe toyinsole": "akomolafe toyinsola",
    "toyinsole": "akomolafe toyinsola",
    "adebayo steven": "adebayo stephen",
    "ekundayo success": "ekundayo success",
    "ekundayo stephen": "ekundayo success",
    "ayodele olajuwon": "ayodele oluwajuwon",
    "abolarinwa femi": "abolarinwa yemi",
    "olarewaju emmanuel": "olanrewaju emmanuel",
    "olarenwaju emmanuel": "olanrewaju emmanuel",
    "shina": "akinmolafe shina justus",
    "akinmolafe shina": "akinmolafe shina justus",
    "eminowa timileyin": "eminowa timilehin",
    "goodness": "dada shola",
    "omoparoila philip": "omopariola philip",
    "emmanuel okwedi": "okwedi emmanuel",
    "afolalu oluwatimileyin": "afolalu oluwatimilehin christopher",
    "afolalu oluwatimileyin christopher": "afolalu oluwatimilehin christopher",
    "afolalu christopher": "afolalu oluwatimilehin christopher",
    "ayomide adeola": "adeola ayomide isreal",
    "akolade victor": "folorunsho victor awolade",
    "ige henry": "ige oluwatimilehin henry",
    "damilola": "akerele oluwadamilola",
    "adaralegbe olamilekan": "adaralegbe emmanuel olamilekan",
    "ogunyem emmanuel": "ogunyemi emmanuel ayomide",
    "adegboyega samuel": "adegboyega adeniyi samuel",
    "adebayo laughter": "ekundayo laughter"
  };

  for (const [key, val] of Object.entries(aliases)) {
    if (cleaned.includes(key)) {
      return val;
    }
  }

  if (cleaned === "solomon") return "olawuyi solomon";
  if (cleaned === "destiny") return "agu destiny";
  if (cleaned === "babatunde") return "yusuf babatunde";
  if (cleaned === "progress") return "adeojo progress";
  
  return cleaned;
};

const matchStudent = (name: string, studentsList: any[]) => {
  const norm = normalizeName(name);
  let found = studentsList.find(s => s.full_name.toLowerCase() === norm);
  if (!found) {
    found = studentsList.find(s => {
      const sNorm = s.full_name.toLowerCase();
      return sNorm.includes(norm) || norm.includes(sNorm);
    });
  }
  return found;
};

export async function GET() {
  try {
    const { data: records, error } = await supabase
      .from('ft_attendance_records')
      .select('*')
      .order('check_in_time', { ascending: false });

    if (error) throw error;

    // Auto-seed historic records if there are very few devotion records in the database (indicating it is not yet seeded)
    const devotionCount = records ? records.filter(r => r.type === 'Devotion').length : 0;
    if (devotionCount < 10 && historicAttendance && historicAttendance.length > 0) {
      console.log('Attendance records table has no historic data, seeding from historicData.ts...');
      
      // Fetch students list for mapping name -> id
      const { data: students, error: studentsErr } = await supabase
        .from('ft_students')
        .select('*');

      if (studentsErr) throw studentsErr;

      if (students && students.length > 0) {
        const seededRecords: any[] = [];
        
        for (const item of historicAttendance) {
          const student = matchStudent(item.name, students);
          if (student) {
            seededRecords.push({
              student_id: student.id,
              student_name: student.full_name,
              matric_number: student.matric_number,
              department: student.department || 'General',
              level: student.level || '200L',
              attendance_date: item.date,
              status: 'Present',
              type: 'Devotion',
              check_in_time: `${item.date}T06:15:00.000Z`
            });
          }
        }

        console.log(`Prepared ${seededRecords.length} historic records for seeding.`);

        // Insert in batches of 1000 to avoid request body size limits
        const batchSize = 1000;
        for (let i = 0; i < seededRecords.length; i += batchSize) {
          const batch = seededRecords.slice(i, i + batchSize);
          const { error: batchErr } = await supabase
            .from('ft_attendance_records')
            .insert(batch);
          if (batchErr) throw batchErr;
        }

        console.log('Seeded historic attendance successfully.');
        
        // Re-fetch records
        const { data: newRecords, error: refetchErr } = await supabase
          .from('ft_attendance_records')
          .select('*')
          .order('check_in_time', { ascending: false });

        if (refetchErr) throw refetchErr;
        return NextResponse.json(newRecords || []);
      }
    }

    return NextResponse.json(records || []);
  } catch (err: any) {
    console.error('Error in GET /api/attendance:', err.message || err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (Array.isArray(body)) {
      // Fetch all students to match their matric_number to actual database UUIDs
      const { data: dbStudents, error: dbStudentsErr } = await supabase
        .from('ft_students')
        .select('id, matric_number');
      
      if (dbStudentsErr) throw dbStudentsErr;

      const studentMap = new Map<string, string>();
      if (dbStudents) {
        dbStudents.forEach(s => {
          if (s.matric_number) {
            studentMap.set(s.matric_number.toUpperCase().trim(), s.id);
          }
        });
      }

      const formatted = body.map(r => {
        const key = (r.matric_number || '').toUpperCase().trim();
        let resolvedId = studentMap.get(key) || r.student_id;
        
        // Ensure student_id is a valid UUID
        const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(resolvedId);
        if (!isValidUUID) {
          resolvedId = '00000000-0000-0000-0000-000000000000';
        }

        return {
          student_id: resolvedId,
          student_name: r.student_name,
          matric_number: r.matric_number,
          department: r.department || 'General',
          level: r.level || '200L',
          attendance_date: r.attendance_date,
          status: r.status,
          type: r.type,
          check_in_time: r.check_in_time || new Date().toISOString(),
        };
      });

      const insertedData: any[] = [];
      for (const record of formatted) {
        const { data: insData, error: insErr } = await supabase
          .from('ft_attendance_records')
          .insert(record)
          .select();
        
        if (insErr) {
          if (insErr.code === '23505') {
            console.log(`Skipping duplicate sync record: student_id=${record.student_id}, date=${record.attendance_date}, type=${record.type}`);
          } else {
            throw insErr;
          }
        } else if (insData) {
          insertedData.push(...insData);
        }
      }
      return NextResponse.json(insertedData);
    }

    const { student_id, student_name, matric_number, department, level, attendance_date, status, type, check_in_time } = body;

    let resolvedId = student_id;
    const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(student_id);
    if (!isValidUUID) {
      const { data: matchedStudent } = await supabase
        .from('ft_students')
        .select('id')
        .eq('matric_number', matric_number)
        .maybeSingle();
      if (matchedStudent) {
        resolvedId = matchedStudent.id;
      } else {
        resolvedId = '00000000-0000-0000-0000-000000000000';
      }
    }

    const { data: existingRecord, error: duplicateCheckError } = await supabase
      .from('ft_attendance_records')
      .select('id')
      .eq('student_id', resolvedId)
      .eq('attendance_date', attendance_date)
      .eq('type', type)
      .maybeSingle();

    if (duplicateCheckError) throw duplicateCheckError;
    if (existingRecord) {
      return NextResponse.json(
        { error: 'This student is already marked for this session today.' },
        { status: 409 }
      );
    }

    const newRecord = {
      student_id: resolvedId,
      student_name,
      matric_number,
      department: department || 'General',
      level: level || '200L',
      attendance_date,
      status,
      type,
      check_in_time: check_in_time || new Date().toISOString(),
    };

    const { data, error } = await supabase
      .from('ft_attendance_records')
      .insert(newRecord)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('Error in POST /api/attendance:', err.message || err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing record ID' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('ft_attendance_records')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return NextResponse.json(data);
  } catch (err: any) {
    console.error('Error in PATCH /api/attendance:', err.message || err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing record ID' }, { status: 400 });
    }

    const { error } = await supabase
      .from('ft_attendance_records')
      .delete()
      .eq('id', id);

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('Error in DELETE /api/attendance:', err.message || err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
