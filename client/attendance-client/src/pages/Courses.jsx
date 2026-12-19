import { useEffect, useRef, useState } from "react";
import { api, getErrorMessage } from "../api/client";
import { Alert, PageHeader, Spinner } from "../components/ui";
import CourseCard from "../components/courses/CourseCard";
import CourseForm from "../components/courses/CourseForm";

const byCode = (a, b) => a.code.localeCompare(b.code);

export default function Courses() {
  const [courses, setCourses] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const formRef = useRef(null);

  useEffect(() => {
    api
      .get("/courses")
      .then((res) => setCourses(res.data))
      .catch((err) => setError(getErrorMessage(err, "Could not load your courses.")));
  }, []);

  /** Returns an error message on failure, nothing on success. */
  const saveCourse = async (data) => {
    try {
      if (editing) {
        const res = await api.put(`/courses/${editing._id}`, data);
        setCourses((list) => list.map((c) => (c._id === editing._id ? res.data : c)).sort(byCode));
        setEditing(null);
      } else {
        const res = await api.post("/courses", data);
        setCourses((list) => [...list, res.data].sort(byCode));
      }
    } catch (err) {
      return getErrorMessage(err, "Could not save the course.");
    }
  };

  const startEdit = (course) => {
    setEditing(course);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const deleteCourse = async (course) => {
    if (!window.confirm(`Delete ${course.code}? Its attendance history will be removed too.`)) return;
    setDeletingId(course._id);
    setError("");
    try {
      await api.delete(`/courses/${course._id}`);
      setCourses((list) => list.filter((c) => c._id !== course._id));
      if (editing?._id === course._id) setEditing(null);
    } catch (err) {
      setError(getErrorMessage(err, "Could not delete the course."));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <PageHeader title="Courses" subtitle="Your courses and how many classes each has on every day of the week." />

      <Alert onDismiss={() => setError("")}>{error}</Alert>

      <div className="courses-layout">
        <section className="courses-list">
          {courses === null && !error && <Spinner label="Loading courses…" />}
          {courses?.length === 0 && (
            <div className="empty-state">
              <h3>No courses yet</h3>
              <p>Add your first course using the form. Set how many classes it has on each day of the week.</p>
            </div>
          )}
          {courses?.map((course) => (
            <CourseCard
              key={course._id}
              course={course}
              onEdit={startEdit}
              onDelete={deleteCourse}
              isEditing={editing?._id === course._id}
              deleting={deletingId === course._id}
            />
          ))}
        </section>

        <aside className="courses-form-col" ref={formRef}>
          <CourseForm
            key={editing?._id || "new"}
            initial={editing}
            onSubmit={saveCourse}
            onCancel={editing ? () => setEditing(null) : undefined}
          />
        </aside>
      </div>
    </>
  );
}
