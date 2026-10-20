"use strict";

const DEFAULT_COURSES = [
  { code: "BSFT", name: "BACHELOR OF SCIENCE IN FOOD TECHNOLOGY" },
  { code: "BSCS", name: "BACHELOR OF SCIENCE IN COMPUTER SCIENCE" },
  { code: "BSOA", name: "BACHELOR OF SCIENCE IN OFFICE ADMINISTRATION" },
  { code: "BAEL", name: "BACHELOR OF ARTS IN ENGLISH LANGUAGE" },
  { code: "BSIT", name: "BACHELOR OF SCIENCE IN INFORMATION TECHNOLOGY" }
];

async function ensureCourseCatalog(db) {
  const collection = db.collection("courses");
  const count = await collection.countDocuments({});
  if (count === 0) {
    const now = new Date();
    await collection.insertMany(DEFAULT_COURSES.map(course => ({
      ...course,
      active: true,
      created_at: now,
      updated_at: now
    })));
  }
  return collection;
}

async function getActiveCourses(db) {
  const collection = await ensureCourseCatalog(db);
  return collection.find({ active: { $ne: false } }, { projection: { _id: 0 } })
    .sort({ code: 1 }).toArray();
}

module.exports = { DEFAULT_COURSES, ensureCourseCatalog, getActiveCourses };
