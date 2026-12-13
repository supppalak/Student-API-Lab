import { Student } from '../models/Student.js';

const editableFields = ['name', 'rollNumber', 'email', 'marks', 'enrolledAt', 'isActive'];

function pickStudentFields(input) {
  return Object.fromEntries(editableFields.filter((field) => input[field] !== undefined).map((field) => [field, input[field]]));
}

export async function listStudents(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const filter = {};

    if (req.query.search) {
      const search = String(req.query.search).slice(0, 80).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      filter.name = { $regex: search, $options: 'i' };
    }

    const sort = req.query.sort === 'marks' ? { 'marks.score': -1, name: 1 } : { createdAt: -1 };
    const [students, total] = await Promise.all([
      Student.find(filter).sort(sort).skip((page - 1) * limit).limit(limit),
      Student.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      data: students,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    return res.json({ success: true, data: student });
  } catch (error) {
    return next(error);
  }
}

export async function createStudent(req, res, next) {
  try {
    const student = await Student.create(pickStudentFields(req.body));
    return res.status(201).json({ success: true, id: student.id });
  } catch (error) {
    return next(error);
  }
}

export async function replaceStudent(req, res, next) {
  try {
    const student = await Student.findById(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    student.set(pickStudentFields(req.body));
    await student.save();
    return res.json({ success: true, data: student });
  } catch (error) {
    return next(error);
  }
}

export async function patchStudent(req, res, next) {
  try {
    const student = await Student.findByIdAndUpdate(req.params.id, pickStudentFields(req.body), {
      returnDocument: 'after',
      runValidators: true,
    });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    return res.json({ success: true, data: student });
  } catch (error) {
    return next(error);
  }
}

export async function deleteStudent(req, res, next) {
  try {
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });
    return res.status(204).end();
  } catch (error) {
    return next(error);
  }
}
