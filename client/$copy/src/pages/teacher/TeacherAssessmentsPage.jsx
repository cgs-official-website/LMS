
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import {
  ClipboardList,
  Plus,
  X,
  Trash2,
  Pencil,
  Send,
  Clock,
  FileText,
  CheckCircle,
  Eye,
  ClipboardCheck,
} from "lucide-react";

import api from "../../services/api";
import "../../styles/teacher/teacher-assessments.css";

const emptyQuestion = () => ({
  question: "",
  type: "MCQ",
  options: "",
  correctAnswer: "",
  marks: 1,
});

const emptyForm = {
  title: "",
  description: "",
  teachingId: "",
  durationMinutes: 30,
  dueDate: "",
  questions: [emptyQuestion()],
};

export default function TeacherAssessmentsPage() {
  const [assessments, setAssessments] = useState([]);
  const [classes, setClasses] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const [showForm, setShowForm] = useState(false);
  const [viewAssessment, setViewAssessment] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  // Load assessments and teacher assignments
  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [assessmentResponse, classResponse] =
        await Promise.all([
          api.get("/teacher/assessments"),
          api.get("/teacher/classes"),
        ]);

      setAssessments(
        assessmentResponse.data.assessments || []
      );

      const classData =
        classResponse.data.classes ??
        classResponse.data;

      setClasses(
        Array.isArray(classData) ? classData : []
      );
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Unable to load assessments. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  // Open create form
  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // Open edit form
  function openEditForm(assessment) {
    if (assessment.status !== "DRAFT") return;

    setEditingId(assessment.id);

    setForm({
      title: assessment.title,
      description: assessment.description || "",
      teachingId: assessment.teachingId,
      durationMinutes: assessment.durationMinutes,
      dueDate: assessment.dueDate
        ? new Date(assessment.dueDate)
            .toISOString()
            .slice(0, 16)
        : "",
      questions: assessment.questions.map((question) => ({
        question: question.question,
        type: question.type,
        options: question.options?.join(", ") || "",
        correctAnswer: question.correctAnswer || "",
        marks: question.marks,
      })),
    });

    setError("");
    setSuccess("");
    setShowForm(true);
  }

  // Update form fields
  function handleFormChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Update individual question
  function updateQuestion(index, field, value) {
    setForm((previous) => {
      const questions = [...previous.questions];

      questions[index] = {
        ...questions[index],
        [field]: value,
      };

      if (field === "type") {
        questions[index].options = "";
        questions[index].correctAnswer = "";
      }

      return {
        ...previous,
        questions,
      };
    });
  }

  // Add question
  function addQuestion() {
    setForm((previous) => ({
      ...previous,
      questions: [
        ...previous.questions,
        emptyQuestion(),
      ],
    }));
  }

  // Remove question
  function removeQuestion(index) {
    setForm((previous) => ({
      ...previous,
      questions: previous.questions.filter(
        (_, questionIndex) => questionIndex !== index
      ),
    }));
  }

  // Calculate total marks
  const totalMarks = form.questions.reduce(
    (total, question) =>
      total + (Number(question.marks) || 0),
    0
  );

  // Save assessment
  async function handleSubmit(event) {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.title.trim()) {
      setError("Enter an assessment title.");
      return;
    }

    if (!form.teachingId) {
      setError("Select a class and subject.");
      return;
    }

    if (!form.questions.length) {
      setError("Add at least one question.");
      return;
    }

    const questions = form.questions.map((question) => ({
      question: question.question.trim(),
      type: question.type,

      options:
        question.type === "MCQ"
          ? question.options
              .split(",")
              .map((option) => option.trim())
              .filter(Boolean)
          : [],

      correctAnswer:
        question.type === "DESCRIPTIVE"
          ? null
          : question.correctAnswer,

      marks: Number(question.marks),
    }));

    const payload = {
      title: form.title.trim(),
      description: form.description,
      teachingId: form.teachingId,
      durationMinutes: Number(form.durationMinutes),

      dueDate: form.dueDate
        ? new Date(form.dueDate).toISOString()
        : null,

      questions,
    };

    try {
      setSaving(true);

      if (editingId) {
        await api.put(
          `/teacher/assessments/${editingId}`,
          payload
        );

        setSuccess("Assessment updated successfully.");
      } else {
        await api.post(
          "/teacher/assessments",
          payload
        );

        setSuccess("Assessment created successfully.");
      }

      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);

      await loadData();
    } catch (err) {
      console.error(err);

      const errors = err.response?.data?.errors;

      setError(
        errors?.join(" ") ||
        err.response?.data?.message ||
        "Unable to save assessment."
      );
    } finally {
      setSaving(false);
    }
  }

  // Publish assessment
  async function handlePublish(id) {
    const confirmed = window.confirm(
      "Are you sure you want to publish this assessment? Students will be able to access it."
    );

    if (!confirmed) return;

    try {
      await api.patch(
        `/teacher/assessments/${id}/publish`
      );

      setSuccess(
        "Assessment published successfully. You can now view it and evaluate submissions."
      );

      await loadData();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Unable to publish assessment."
      );
    }
  }

  // Delete assessment
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Are you sure you want to delete this assessment?"
    );

    if (!confirmed) return;

    try {
      await api.delete(
        `/teacher/assessments/${id}`
      );

      setSuccess("Assessment deleted successfully.");

      await loadData();
    } catch (err) {
      console.error(err);

      setError(
        err.response?.data?.message ||
        "Unable to delete assessment."
      );
    }
  }

  // Open assessment preview
  function openAssessmentView(assessment) {
    setViewAssessment(assessment);
  }

  return (
    <div className="teacher-assessments-page">

      {/* Header */}
      <div className="assessment-header">
        <div>
          <span className="assessment-eyebrow">
            TEACHING MANAGEMENT
          </span>

          <h1>Assessments</h1>

          <p>
            Create, manage and publish assessments
            for your students.
          </p>
        </div>

        <button
          type="button"
          className="assessment-primary-btn"
          onClick={openCreateForm}
        >
          <Plus size={18} />
          Create Assessment
        </button>
      </div>

      {/* Notifications */}
      {error && (
        <div className="assessment-alert error">
          {error}
        </div>
      )}

      {success && (
        <div className="assessment-alert success">
          {success}
        </div>
      )}

      {/* Statistics */}
      <div className="assessment-stats">

        <div className="assessment-stat-card">
          <div className="assessment-stat-icon purple">
            <ClipboardList size={22} />
          </div>

          <div>
            <span>Total Assessments</span>
            <h2>{assessments.length}</h2>
          </div>
        </div>

        <div className="assessment-stat-card">
          <div className="assessment-stat-icon orange">
            <FileText size={22} />
          </div>

          <div>
            <span>Drafts</span>
            <h2>
              {
                assessments.filter(
                  (item) => item.status === "DRAFT"
                ).length
              }
            </h2>
          </div>
        </div>

        <div className="assessment-stat-card">
          <div className="assessment-stat-icon green">
            <CheckCircle size={22} />
          </div>

          <div>
            <span>Published</span>
            <h2>
              {
                assessments.filter(
                  (item) => item.status === "PUBLISHED"
                ).length
              }
            </h2>
          </div>
        </div>

      </div>

      {/* Assessment list */}
      <div className="assessment-list-section">

        <div className="assessment-section-heading">
          <div>
            <h2>Your Assessments</h2>
            <p>
              Manage your created assessments here.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="assessment-empty">
            Loading assessments...
          </div>
        ) : assessments.length === 0 ? (
          <div className="assessment-empty">
            <ClipboardList size={42} />

            <h3>No assessments yet</h3>

            <p>
              Create your first assessment to get started.
            </p>

            <button
              type="button"
              className="assessment-primary-btn"
              onClick={openCreateForm}
            >
              <Plus size={17} />
              Create Assessment
            </button>
          </div>
        ) : (
          <div className="assessment-table-wrapper">

            <table className="assessment-table">

              <thead>
                <tr>
                  <th>Assessment</th>
                  <th>Subject</th>
                  <th>Questions</th>
                  <th>Total Marks</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {assessments.map((assessment) => (

                  <tr key={assessment.id}>

                    <td>
                      <strong>
                        {assessment.title}
                      </strong>

                      <small>
                        {assessment.description || "No description"}
                      </small>
                    </td>

                    <td>
                      {assessment.teaching?.subject?.name || "-"}
                    </td>

                    <td>
                      {assessment.questions?.length || 0}
                    </td>

                    <td>
                      {assessment.totalMarks}
                    </td>

                    <td>
                      <Clock size={14} />
                      {assessment.durationMinutes} min
                    </td>

                    <td>
                      <span
                        className={`assessment-status ${
                          assessment.status === "PUBLISHED"
                            ? "published"
                            : "draft"
                        }`}
                      >
                        {assessment.status}
                      </span>
                    </td>

                    <td>
                      <div className="assessment-actions">

                        {assessment.status === "DRAFT" && (
                          <>
                            <button
                              type="button"
                              title="Edit"
                              onClick={() =>
                                openEditForm(assessment)
                              }
                            >
                              <Pencil size={17} />
                            </button>

                            <button
                              type="button"
                              title="Publish"
                              onClick={() =>
                                handlePublish(assessment.id)
                              }
                            >
                              <Send size={17} />
                            </button>

                            <button
                              type="button"
                              title="Delete"
                              className="delete"
                              onClick={() =>
                                handleDelete(assessment.id)
                              }
                            >
                              <Trash2 size={17} />
                            </button>
                          </>
                        )}

                        {assessment.status === "PUBLISHED" && (
                          <>
                            <button
                              type="button"
                              title="View Assessment"
                              onClick={() =>
                                openAssessmentView(assessment)
                              }
                            >
                              <Eye size={17} />
                              View
                            </button>

                            <Link
                              to={`/teacher/assessments/${assessment.id}/evaluation`}
                              className="assessment-evaluate-link"
                            >
                              <ClipboardCheck size={16} />
                              Evaluate
                            </Link>
                          </>
                        )}

                      </div>
                    </td>

                  </tr>

                ))}
              </tbody>

            </table>
          </div>
        )}

      </div>

      {/* Create / Edit form */}
      {showForm && (
        <div className="assessment-modal-overlay">

          <div className="assessment-modal">

            <div className="assessment-modal-header">
              <div>
                <h2>
                  {editingId
                    ? "Edit Assessment"
                    : "Create Assessment"}
                </h2>

                <p>
                  Enter assessment details and add questions.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
              >
                <X size={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="assessment-form-grid">

                <div className="assessment-field">
                  <label>Assessment Title *</label>

                  <input
                    name="title"
                    value={form.title}
                    onChange={handleFormChange}
                    placeholder="Enter assessment title"
                    required
                  />
                </div>

                <div className="assessment-field">
                  <label>Class / Subject *</label>

                  <select
                    name="teachingId"
                    value={form.teachingId}
                    onChange={handleFormChange}
                    required
                  >
                    <option value="">
                      Select class and subject
                    </option>

                    {classes.map((item) => (
                      <option
                        key={item.assignmentId}
                        value={item.assignmentId}
                      >
                        {item.className} - {item.section} - {item.subject}
                      </option>
                    ))}
                  </select>

                  {classes.length === 0 && (
                    <small>
                      No assigned classes found. Check your teacher classes module.
                    </small>
                  )}
                </div>

                <div className="assessment-field full">
                  <label>Description</label>

                  <textarea
                    name="description"
                    value={form.description}
                    onChange={handleFormChange}
                    placeholder="Enter assessment instructions..."
                    rows="3"
                  />
                </div>

                <div className="assessment-field">
                  <label>Duration (minutes) *</label>

                  <input
                    type="number"
                    name="durationMinutes"
                    min="1"
                    value={form.durationMinutes}
                    onChange={handleFormChange}
                    required
                  />
                </div>

                <div className="assessment-field">
                  <label>Due Date</label>

                  <input
                    type="datetime-local"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={handleFormChange}
                  />
                </div>

              </div>

              {/* Questions */}
              <div className="assessment-questions-heading">

                <div>
                  <h3>Assessment Questions</h3>

                  <p>
                    Add questions and assign marks.
                  </p>
                </div>

                <span>
                  Total: {totalMarks} marks
                </span>

              </div>

              {form.questions.map((question, index) => (

                <div
                  className="assessment-question-card"
                  key={index}
                >

                  <div className="assessment-question-top">
                    <h4>
                      Question {index + 1}
                    </h4>

                    {form.questions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeQuestion(index)}
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>

                  <div className="assessment-field">
                    <label>Question *</label>

                    <textarea
                      value={question.question}
                      onChange={(e) =>
                        updateQuestion(
                          index,
                          "question",
                          e.target.value
                        )
                      }
                      placeholder="Enter your question"
                      required
                    />
                  </div>

                  <div className="assessment-form-grid">

                    <div className="assessment-field">
                      <label>Question Type</label>

                      <select
                        value={question.type}
                        onChange={(e) =>
                          updateQuestion(
                            index,
                            "type",
                            e.target.value
                          )
                        }
                      >
                        <option value="MCQ">
                          Multiple Choice
                        </option>

                        <option value="TRUE_FALSE">
                          True / False
                        </option>

                        <option value="DESCRIPTIVE">
                          Descriptive
                        </option>
                      </select>
                    </div>

                    <div className="assessment-field">
                      <label>Marks *</label>

                      <input
                        type="number"
                        min="0.5"
                        step="0.5"
                        value={question.marks}
                        onChange={(e) =>
                          updateQuestion(
                            index,
                            "marks",
                            e.target.value
                          )
                        }
                        required
                      />
                    </div>

                    {question.type === "MCQ" && (
                      <>
                        <div className="assessment-field full">
                          <label>
                            Options (separate with commas) *
                          </label>

                          <input
                            value={question.options}
                            onChange={(e) =>
                              updateQuestion(
                                index,
                                "options",
                                e.target.value
                              )
                            }
                            placeholder="Option A, Option B, Option C, Option D"
                            required
                          />
                        </div>

                        <div className="assessment-field full">
                          <label>Correct Answer *</label>

                          <input
                            value={question.correctAnswer}
                            onChange={(e) =>
                              updateQuestion(
                                index,
                                "correctAnswer",
                                e.target.value
                              )
                            }
                            placeholder="Enter the exact correct option"
                            required
                          />
                        </div>
                      </>
                    )}

                    {question.type === "TRUE_FALSE" && (
                      <div className="assessment-field full">
                        <label>Correct Answer *</label>

                        <select
                          value={question.correctAnswer}
                          onChange={(e) =>
                            updateQuestion(
                              index,
                              "correctAnswer",
                              e.target.value
                            )
                          }
                          required
                        >
                          <option value="">
                            Select answer
                          </option>

                          <option value="True">
                            True
                          </option>

                          <option value="False">
                            False
                          </option>
                        </select>
                      </div>
                    )}

                  </div>

                </div>

              ))}

              <button
                type="button"
                className="assessment-add-question"
                onClick={addQuestion}
              >
                <Plus size={17} />
                Add Another Question
              </button>

              {error && (
                <div className="assessment-alert error">
                  {error}
                </div>
              )}

              <div className="assessment-form-actions">

                <button
                  type="button"
                  className="assessment-cancel-btn"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="assessment-primary-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                    ? "Update Assessment"
                    : "Save as Draft"}
                </button>

              </div>

            </form>

          </div>

        </div>
      )}

      {/* Published Assessment Preview */}
      {viewAssessment && (
        <div
          className="assessment-modal-overlay"
          onClick={() => setViewAssessment(null)}
        >

          <div
            className="assessment-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="assessment-modal-header">
              <div>
                <span className="assessment-status published">
                  PUBLISHED
                </span>

                <h2>{viewAssessment.title}</h2>

                <p>
                  {viewAssessment.description ||
                    "No additional instructions provided."}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setViewAssessment(null)}
              >
                <X size={22} />
              </button>
            </div>

            <div className="assessment-preview-details">
              <p>
                <Clock size={16} />
                <strong>Duration:</strong>{" "}
                {viewAssessment.durationMinutes} minutes
              </p>

              <p>
                <FileText size={16} />
                <strong>Total Marks:</strong>{" "}
                {viewAssessment.totalMarks}
              </p>

              <p>
                <ClipboardList size={16} />
                <strong>Questions:</strong>{" "}
                {viewAssessment.questions?.length || 0}
              </p>
            </div>

            <hr />

            <h3>Assessment Questions</h3>

            {viewAssessment.questions?.map(
              (question, index) => (

                <div
                  className="assessment-question-card"
                  key={question.id}
                >

                  <h4>
                    {index + 1}. {question.question}
                  </h4>

                  <p>
                    <strong>Type:</strong>{" "}
                    {question.type.replace("_", " ")}
                  </p>

                  <p>
                    <strong>Marks:</strong>{" "}
                    {question.marks}
                  </p>

                  {question.type === "MCQ" && (
                    <div>
                      {question.options?.map(
                        (option, optionIndex) => (
                          <p key={optionIndex}>
                            {String.fromCharCode(65 + optionIndex)}.{" "}
                            {option}
                          </p>
                        )
                      )}
                    </div>
                  )}

                  {question.type === "TRUE_FALSE" && (
                    <p>Options: True / False</p>
                  )}

                  {question.type === "DESCRIPTIVE" && (
                    <p>
                      Students must type their answer.
                    </p>
                  )}

                </div>
              )
            )}

            <div className="assessment-form-actions">

              <button
                type="button"
                className="assessment-cancel-btn"
                onClick={() => setViewAssessment(null)}
              >
                Close
              </button>

              <Link
                to={`/teacher/assessments/${viewAssessment.id}/evaluation`}
                className="assessment-evaluate-link"
                onClick={() => setViewAssessment(null)}
              >
                <ClipboardCheck size={17} />
                Evaluate Submissions
              </Link>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}
