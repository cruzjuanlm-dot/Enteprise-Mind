import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { ProgramCard } from "@/components/program-card";
import { assertCatalog, getCourses } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Courses",
};

export default function CoursesPage() {
  assertCatalog();
  const courses = getCourses();
  return (
    <>
      <PageHeader
        title="Courses"
        lede="Five courses, one per proposed tier. Each course is a comp: a versioned container with a registry id, the same kind of id the Flux tool reads."
      />
      {courses.length === 0 ? (
        <div className="state state-empty">
          <h2>No courses filed</h2>
          <p>The catalog has no course to show.</p>
        </div>
      ) : (
        <div className="program-grid">
          {courses.map((course) => (
            <ProgramCard
              key={course.slug}
              title={course.title}
              summary={course.summary}
              duration={`${course.hours} hours`}
              tier={course.level}
              outcome={course.outcomes[0] ?? course.summary}
              href={`/courses/${course.slug}`}
              action="Read the course"
            />
          ))}
        </div>
      )}
    </>
  );
}
