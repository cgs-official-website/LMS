import { useEffect, useState } from "react";

import {
  Plus,
  BookOpen,
  Video,
  FileText,
  Trash2,
  Send,
  Save,
  Layers,
  Upload,
  PlayCircle,
  X,
  ExternalLink,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/teacher/teacher-course.css";

const emptyCourse = {
  title: "",
  description: "",
  thumbnail: "",
  teachingId: "",
};

const emptyLesson = {
  title: "",
  description: "",
  content: "",
  videoUrl: "",
};

const emptyMaterial = {
  title: "",
  fileType: "PDF",
  selectedFile: null,
};

const VIDEO_TYPES = [
  "video/mp4",
  "video/webm",
  "video/ogg",
];

const DOCUMENT_EXTENSIONS = [
  ".pdf",
  ".ppt",
  ".pptx",
  ".doc",
  ".docx",
];

function getError(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

function getFileExtension(filename = "") {
  return filename.substring(filename.lastIndexOf(".")).toLowerCase();
}

export default function TeacherCreateCoursePage() {
  const [classes, setClasses] = useState([]);
  const [courses, setCourses] = useState([]);

  const [form, setForm] = useState(emptyCourse);

  const [selectedCourse, setSelectedCourse] = useState(null);
  const [selectedChapter, setSelectedChapter] = useState(null);
  const [selectedLesson, setSelectedLesson] = useState(null);

  const [chapterTitle, setChapterTitle] = useState("");

  const [lessonForm, setLessonForm] = useState(emptyLesson);
  const [materialForm, setMaterialForm] = useState(emptyMaterial);

  const [videoFile, setVideoFile] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
const [thumbnailPreview, setThumbnailPreview] = useState("");
const [thumbnailUploading, setThumbnailUploading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [materialUploading, setMaterialUploading] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // --------------------------------------------------
  // LOAD ASSIGNED CLASSES AND COURSES
  // --------------------------------------------------

  async function loadData(showLoader = true) {
    if (showLoader) setLoading(true);

    setError("");

    try {
      const [classResponse, courseResponse] = await Promise.all([
        api.get("/teacher/classes"),
        api.get("/teacher/courses"),
      ]);

      setClasses(
        Array.isArray(classResponse.data)
          ? classResponse.data
          : []
      );

      setCourses(
        Array.isArray(courseResponse.data)
          ? courseResponse.data
          : []
      );
    } catch (err) {
      setError(getError(err));
    } finally {
      if (showLoader) setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  // --------------------------------------------------
  // FORM HANDLERS
  // --------------------------------------------------

  function updateCourseField(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function clearMessages() {
    setError("");
    setMessage("");
  }

  function handleThumbnailSelection(event) {
  clearMessages();

  const file = event.target.files?.[0];

  if (!file) return;

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
  ];

  if (!allowedTypes.includes(file.type)) {
    setError("Please select a JPG, PNG or WebP image.");
    event.target.value = "";
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    setError("Thumbnail image must not exceed 5 MB.");
    event.target.value = "";
    return;
  }

  setThumbnailFile(file);

  setThumbnailPreview(URL.createObjectURL(file));
}

  // --------------------------------------------------
  // CREATE COURSE
  // --------------------------------------------------

 async function createCourse(event) {
  event.preventDefault();

  clearMessages();

  if (!form.title.trim()) {
    setError("Please enter a course title.");
    return;
  }

  if (!form.teachingId) {
    setError("Please select your assigned class and subject.");
    return;
  }

  setSaving(true);

  try {
    let thumbnailUrl = "";

    if (thumbnailFile) {
      setThumbnailUploading(true);

      const uploadedFile = await uploadCourseFile(thumbnailFile);

      thumbnailUrl = uploadedFile.url;

      setThumbnailUploading(false);
    }

    const response = await api.post("/teacher/courses", {
      title: form.title.trim(),
      description: form.description.trim(),
      thumbnail: thumbnailUrl,
      teachingId: form.teachingId,
    });

    setForm(emptyCourse);
    setThumbnailFile(null);
    setThumbnailPreview("");

    const thumbnailInput = document.getElementById(
      "course-thumbnail-input"
    );

    if (thumbnailInput) {
      thumbnailInput.value = "";
    }

    setMessage("Course created successfully as a draft.");

    await loadData(false);

    setSelectedCourse(response.data);
    setSelectedChapter(null);
    setSelectedLesson(null);

  } catch (err) {
    setError(getError(err));
  } finally {
    setSaving(false);
    setThumbnailUploading(false);
  }
}

  // --------------------------------------------------
  // SELECT COURSE
  // --------------------------------------------------

  function manageCourse(course) {
    setSelectedCourse(course);
    setSelectedChapter(null);
    setSelectedLesson(null);

    setLessonForm(emptyLesson);
    setMaterialForm(emptyMaterial);

    clearMessages();

    window.scrollTo({
      top: document.body.scrollHeight,
      behavior: "smooth",
    });
  }

  // --------------------------------------------------
  // REFRESH SELECTED COURSE
  // --------------------------------------------------

  async function refreshSelectedCourse() {
    try {
      const response = await api.get("/teacher/courses");

      const updatedCourses = Array.isArray(response.data)
        ? response.data
        : [];

      setCourses(updatedCourses);

      if (selectedCourse) {
        const updatedCourse = updatedCourses.find(
          (course) => course.id === selectedCourse.id
        );

        if (updatedCourse) {
          setSelectedCourse(updatedCourse);

          if (selectedChapter) {
            const updatedChapter = updatedCourse.chapters.find(
              (chapter) => chapter.id === selectedChapter.id
            );

            setSelectedChapter(updatedChapter || null);

            if (updatedChapter && selectedLesson) {
              const updatedLesson = updatedChapter.lessons.find(
                (lesson) => lesson.id === selectedLesson.id
              );

              setSelectedLesson(updatedLesson || null);
            }
          }
        }
      }
    } catch (err) {
      setError(getError(err));
    }
  }

  // --------------------------------------------------
  // ADD CHAPTER
  // --------------------------------------------------

  async function createChapter(event) {
    event.preventDefault();

    clearMessages();

    if (!selectedCourse) return;

    if (!chapterTitle.trim()) {
      setError("Please enter a chapter name.");
      return;
    }

    try {
      await api.post(
        `/teacher/courses/${selectedCourse.id}/chapters`,
        {
          title: chapterTitle.trim(),
        }
      );

      setChapterTitle("");

      setMessage("Chapter added successfully.");

      await refreshSelectedCourse();

    } catch (err) {
      setError(getError(err));
    }
  }

  // --------------------------------------------------
  // VIDEO FILE VALIDATION
  // --------------------------------------------------

  function handleVideoSelection(event) {
    clearMessages();

    const file = event.target.files?.[0];

    if (!file) {
      setVideoFile(null);
      return;
    }

    if (!VIDEO_TYPES.includes(file.type)) {
      setError("Please select an MP4, WebM or OGG video.");
      event.target.value = "";
      setVideoFile(null);
      return;
    }

    const maxSize = 500 * 1024 * 1024;

    if (file.size > maxSize) {
      setError("Video size must not exceed 500 MB.");
      event.target.value = "";
      setVideoFile(null);
      return;
    }

    setVideoFile(file);
  }

  // --------------------------------------------------
  // UPLOAD FILE TO BACKEND
  // --------------------------------------------------

  async function uploadCourseFile(file) {
    const formData = new FormData();

    formData.append("file", file);

    const response = await api.post(
      "/teacher/course-files",
      formData
    );

    if (!response.data?.file?.url) {
      throw new Error("The server did not return the uploaded file URL.");
    }

    return response.data.file;
  }

  // --------------------------------------------------
  // CREATE VIDEO LESSON
  // --------------------------------------------------

  async function createLesson(event) {
    event.preventDefault();

    clearMessages();

    if (!selectedChapter) {
      setError("Please select a chapter.");
      return;
    }

    if (!lessonForm.title.trim()) {
      setError("Please enter the lesson title.");
      return;
    }

    if (!videoFile && !lessonForm.videoUrl.trim()) {
      setError("Please upload a video or enter a video URL.");
      return;
    }

    setVideoUploading(true);

    try {
      let uploadedVideoUrl = lessonForm.videoUrl.trim();

      // Upload selected video file
      if (videoFile) {
        const uploadedFile = await uploadCourseFile(videoFile);

        uploadedVideoUrl = uploadedFile.url;
      }

      await api.post(
        `/teacher/chapters/${selectedChapter.id}/lessons`,
        {
          title: lessonForm.title.trim(),
          description: lessonForm.description.trim(),
          content: lessonForm.content.trim(),
          videoUrl: uploadedVideoUrl,
        }
      );

      setLessonForm(emptyLesson);
      setVideoFile(null);

      const videoInput = document.getElementById("course-video-input");

      if (videoInput) {
        videoInput.value = "";
      }

      setMessage("Video lesson added successfully.");

      await refreshSelectedCourse();

    } catch (err) {
      setError(getError(err));
    } finally {
      setVideoUploading(false);
    }
  }

  // --------------------------------------------------
  // DOCUMENT FILE VALIDATION
  // --------------------------------------------------

  function handleMaterialSelection(event) {
    clearMessages();

    const file = event.target.files?.[0];

    if (!file) return;

    const extension = getFileExtension(file.name);

    if (!DOCUMENT_EXTENSIONS.includes(extension)) {
      setError("Upload only PDF, PPT, PPTX, DOC or DOCX files.");
      event.target.value = "";
      return;
    }

    const maxSize = 100 * 1024 * 1024;

    if (file.size > maxSize) {
      setError("Document size must not exceed 100 MB.");
      event.target.value = "";
      return;
    }

    const typeMap = {
      ".pdf": "PDF",
      ".ppt": "PPT",
      ".pptx": "PPT",
      ".doc": "DOC",
      ".docx": "DOC",
    };

    setMaterialForm({
      title: file.name,
      fileType: typeMap[extension],
      selectedFile: file,
    });
  }

  // --------------------------------------------------
  // UPLOAD LEARNING MATERIAL
  // --------------------------------------------------

  async function createMaterial(event) {
    event.preventDefault();

    clearMessages();

    if (!selectedLesson) {
      setError("Please select a lesson first.");
      return;
    }

    if (!materialForm.selectedFile) {
      setError("Please select a document to upload.");
      return;
    }

    setMaterialUploading(true);

    try {
      const uploadedFile = await uploadCourseFile(
        materialForm.selectedFile
      );

      await api.post(
        `/teacher/lessons/${selectedLesson.id}/materials`,
        {
          title: materialForm.title.trim(),
          fileUrl: uploadedFile.url,
          fileType: materialForm.fileType,
        }
      );

      setMaterialForm(emptyMaterial);

      const materialInput = document.getElementById(
        "course-material-input"
      );

      if (materialInput) {
        materialInput.value = "";
      }

      setMessage("Learning material uploaded successfully.");

      await refreshSelectedCourse();

    } catch (err) {
      setError(getError(err));
    } finally {
      setMaterialUploading(false);
    }
  }

  // --------------------------------------------------
  // PUBLISH COURSE
  // --------------------------------------------------

  async function publishCourse(courseId) {
    clearMessages();

    const confirmed = window.confirm(
      "Publish this course? Students belonging to the assigned class will be able to access it."
    );

    if (!confirmed) return;

    try {
      await api.patch(
        `/teacher/courses/${courseId}/publish`
      );

      setMessage("Course published successfully.");

      setSelectedCourse(null);
      setSelectedChapter(null);
      setSelectedLesson(null);

      await loadData(false);

    } catch (err) {
      setError(getError(err));
    }
  }

  // --------------------------------------------------
  // DELETE DRAFT COURSE
  // --------------------------------------------------

  async function deleteCourse(courseId) {
    clearMessages();

    const confirmed = window.confirm(
      "Are you sure you want to delete this draft course?"
    );

    if (!confirmed) return;

    try {
      await api.delete(`/teacher/courses/${courseId}`);

      setSelectedCourse(null);
      setSelectedChapter(null);
      setSelectedLesson(null);

      setMessage("Draft course deleted successfully.");

      await loadData(false);

    } catch (err) {
      setError(getError(err));
    }
  }

  // --------------------------------------------------
  // LOADING SCREEN
  // --------------------------------------------------

  if (loading) {
    return (
      <div className="course-loading">
        <RefreshCw size={24} className="course-spin" />
        <p>Loading your course workspace...</p>
      </div>
    );
  }

  // --------------------------------------------------
  // MAIN PAGE
  // --------------------------------------------------

  return (
    <div className="teacher-course-page">

      {/* PAGE HEADER */}

      <div className="course-page-heading">
        <div>
          <span>TEACHING WORKSPACE</span>

          <h1>Create Course</h1>

          <p>
            Create structured video courses for your assigned
            classes and subjects.
          </p>
        </div>

        <div className="course-heading-icon">
          <BookOpen size={30} />
        </div>
      </div>

      {/* ALERTS */}

      {error && (
        <div className="course-alert error">
          {error}
          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {message && (
        <div className="course-alert success">
          {message}
          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* COURSE DETAILS AND COURSE LIST */}

      <div className="course-workspace-grid">

        {/* COURSE INFORMATION */}

        <section className="course-panel">

          <h2>
            <Plus size={20} />
            Course Details
          </h2>

          <form
            onSubmit={createCourse}
            className="course-form"
          >

            <label>Course title *</label>

            <input
              name="title"
              value={form.title}
              onChange={updateCourseField}
              placeholder="Example: Introduction to Python"
              required
            />

            <label>Assigned class / subject *</label>

            <select
              name="teachingId"
              value={form.teachingId}
              onChange={updateCourseField}
              required
            >
              <option value="">
                Select your assigned class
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
              <p className="course-help">
                No assigned classes were found. Ask your
                institution administrator to assign a class
                and subject.
              </p>
            )}

            <label>Description</label>

            <textarea
              name="description"
              rows="4"
              value={form.description}
              onChange={updateCourseField}
              placeholder="What will students learn in this course?"
            />

            <label>Thumbnail image URL</label>

            
            <label>Course Thumbnail</label>

<div className="course-upload-box">

  <h4>
    <Upload size={18} />
    Upload Course Thumbnail
  </h4>

  <input
    id="course-thumbnail-input"
    type="file"
    accept="image/jpeg,image/png,image/webp"
    onChange={handleThumbnailSelection}
  />

  <small>
    Supported formats: JPG, PNG and WebP.
    Maximum size: 5 MB.
  </small>

  {thumbnailPreview && (
    <div className="course-thumbnail-preview">
      <img
        src={thumbnailPreview}
        alt="Course thumbnail preview"
      />

      <button
        type="button"
        onClick={() => {
          URL.revokeObjectURL(thumbnailPreview);
          setThumbnailFile(null);
          setThumbnailPreview("");

          const input = document.getElementById(
            "course-thumbnail-input"
          );

          if (input) input.value = "";
        }}
      >
        <X size={15} />
        Remove Thumbnail
      </button>
    </div>
  )}

</div>

            <button
              type="submit"
              className="course-primary-button"
              disabled={saving || classes.length === 0}
            >
              <Save size={17} />

               {saving
  ? thumbnailUploading
    ? "Uploading thumbnail..."
    : "Creating course..."
  : "Create Draft Course"}
            </button>

          </form>
        </section>

        {/* MY TEACHING COURSES */}

        <section className="course-panel course-list-panel">

          <h2>
            <Layers size={20} />
            My Teaching Courses
          </h2>

          {courses.length === 0 ? (

            <div className="course-empty">
              <BookOpen size={35} />

              <h3>No courses created yet</h3>

              <p>
                Your institution teaching courses will appear here.
              </p>
            </div>

          ) : (

            courses.map((course) => (

              <div
                className="course-list-item"
                key={course.id}
              >

                <div className="course-list-info">

                  {course.thumbnail && (
                    <img
                      src={course.thumbnail}
                      alt=""
                      className="course-list-thumbnail"
                    />
                  )}

                  <strong>{course.title}</strong>

                  <span>
                    {course.teaching?.section?.classLevel?.name}
                    {" - "}
                    {course.teaching?.section?.name}
                    {" - "}
                    {course.teaching?.subject?.name}
                  </span>

                  <small
                    className={`course-status ${course.status?.toLowerCase()}`}
                  >
                    {course.status}
                  </small>

                  <small>
                    {course.chapters?.length || 0} chapters
                  </small>

                </div>

                <button
                  type="button"
                  className="course-secondary-button"
                  onClick={() => manageCourse(course)}
                >
                  Manage
                </button>

              </div>

            ))

          )}

        </section>

      </div>

      {/* COURSE BUILDER */}

      {selectedCourse && (

        <section className="course-panel course-builder">

          <div className="course-builder-heading">

            <div>
              <span>COURSE BUILDER</span>

              <h2>{selectedCourse.title}</h2>

              <p>
                Add chapters, video lessons and learning materials.
              </p>
            </div>

            <button
              type="button"
              className="course-close-button"
              onClick={() => {
                setSelectedCourse(null);
                setSelectedChapter(null);
                setSelectedLesson(null);
              }}
            >
              <X size={17} />
              Close
            </button>

          </div>

          {/* ADD CHAPTER */}

          <form
            onSubmit={createChapter}
            className="course-inline-form"
          >

            <input
              value={chapterTitle}
              onChange={(event) =>
                setChapterTitle(event.target.value)
              }
              placeholder="Enter chapter name"
              required
            />

            <button
              type="submit"
              className="course-primary-button"
            >
              <Plus size={17} />
              Add Chapter
            </button>

          </form>

          {/* CHAPTERS */}

          <div className="course-chapter-list">

            {selectedCourse.chapters?.length === 0 && (

              <div className="course-empty">
                <Layers size={30} />

                <h3>No chapters added</h3>

                <p>
                  Start by creating your first chapter.
                </p>
              </div>

            )}

            {selectedCourse.chapters?.map((chapter, index) => (

              <div
                className="course-chapter"
                key={chapter.id}
              >

                <button
                  type="button"
                  className="course-chapter-title"
                  onClick={() => {
                    setSelectedChapter(
                      selectedChapter?.id === chapter.id
                        ? null
                        : chapter
                    );

                    setSelectedLesson(null);
                  }}
                >

                  <Layers size={18} />

                  Chapter {index + 1}: {chapter.title}

                  <span>
                    {chapter.lessons?.length || 0} lessons
                  </span>

                </button>

                {/* CHAPTER CONTENT */}

                {selectedChapter?.id === chapter.id && (

                  <div className="course-chapter-content">

                    {/* ADD VIDEO LESSON */}

                    <form
                      onSubmit={createLesson}
                      className="course-form"
                    >

                      <h3>
                        <Video size={18} />
                        Add Video Lesson
                      </h3>

                      <label>Lesson title *</label>

                      <input
                        value={lessonForm.title}
                        onChange={(event) =>
                          setLessonForm({
                            ...lessonForm,
                            title: event.target.value,
                          })
                        }
                        placeholder="Example: Introduction to Python"
                        required
                      />

                      <label>Lesson description</label>

                      <textarea
                        rows="2"
                        value={lessonForm.description}
                        onChange={(event) =>
                          setLessonForm({
                            ...lessonForm,
                            description: event.target.value,
                          })
                        }
                        placeholder="Briefly describe this lesson."
                      />

                      {/* VIDEO UPLOAD */}

                      <div className="course-upload-box">

                        <h4>
                          <Upload size={18} />
                          Upload video from computer
                        </h4>

                        <input
                          id="course-video-input"
                          type="file"
                          accept="video/mp4,video/webm,video/ogg"
                          onChange={handleVideoSelection}
                        />

                        {videoFile && (
                          <div className="course-upload-info">
                            <Video size={16} />

                            <span>{videoFile.name}</span>

                            <button
                              type="button"
                              onClick={() => {
                                setVideoFile(null);

                                const input = document.getElementById(
                                  "course-video-input"
                                );

                                if (input) input.value = "";
                              }}
                            >
                              <X size={15} />
                            </button>
                          </div>
                        )}

                        <small>
                          Supported formats: MP4, WebM, OGG.
                          Maximum size: 500 MB.
                        </small>

                      </div>

                      <div className="course-divider">
                        OR
                      </div>

                      <label>Use an existing video URL</label>

                      <input
                        type="url"
                        value={lessonForm.videoUrl}
                        onChange={(event) =>
                          setLessonForm({
                            ...lessonForm,
                            videoUrl: event.target.value,
                          })
                        }
                        placeholder="YouTube, Vimeo or hosted video URL"
                      />

                      <label>Lesson notes / content</label>

                      <textarea
                        rows="3"
                        value={lessonForm.content}
                        onChange={(event) =>
                          setLessonForm({
                            ...lessonForm,
                            content: event.target.value,
                          })
                        }
                        placeholder="Add lesson notes or explanations..."
                      />

                      <button
                        type="submit"
                        className="course-primary-button"
                        disabled={videoUploading}
                      >

                        {videoUploading ? (
                          <>
                            <RefreshCw size={17} />
                            Uploading video...
                          </>
                        ) : (
                          <>
                            <Plus size={17} />
                            Add Video Lesson
                          </>
                        )}

                      </button>

                    </form>

                    {/* EXISTING LESSONS */}

                    <div className="course-lesson-list">

                      <h3>
                        <BookOpen size={18} />
                        Chapter Lessons
                      </h3>

                      {chapter.lessons?.length === 0 && (
                        <p className="course-help">
                          No lessons added to this chapter yet.
                        </p>
                      )}

                      {chapter.lessons?.map((lesson, lessonIndex) => (

                        <div
                          className={`course-lesson-item ${
                            selectedLesson?.id === lesson.id
                              ? "active"
                              : ""
                          }`}
                          key={lesson.id}
                        >

                          <button
                            type="button"
                            onClick={() =>
                              setSelectedLesson(lesson)
                            }
                          >
                            <PlayCircle size={17} />

                            <span>
                              {lessonIndex + 1}. {lesson.title}
                            </span>
                          </button>

                          {lesson.videoUrl && (
                            <a
                              href={
                                lesson.videoUrl.startsWith("/")
                                  ? `${api.defaults.baseURL || ""}${lesson.videoUrl}`
                                  : lesson.videoUrl
                              }
                              target="_blank"
                              rel="noreferrer"
                            >
                              <ExternalLink size={14} />
                              Preview
                            </a>
                          )}

                          <small>
                            {lesson.materials?.length || 0} materials
                          </small>

                        </div>

                      ))}

                    </div>

                    {/* ADD MATERIAL */}

                    {selectedLesson && (

                      <form
                        onSubmit={createMaterial}
                        className="course-form course-material-form"
                      >

                        <h3>
                          <FileText size={18} />
                          Add Material to: {selectedLesson.title}
                        </h3>

                        <label>Upload PDF / PPT / DOC</label>

                        <input
                          id="course-material-input"
                          type="file"
                          accept=".pdf,.ppt,.pptx,.doc,.docx"
                          onChange={handleMaterialSelection}
                        />

                        {materialForm.selectedFile && (

                          <div className="course-upload-info">
                            <FileText size={16} />

                            <span>
                              {materialForm.selectedFile.name}
                            </span>
                          </div>

                        )}

                        <button
                          type="submit"
                          className="course-primary-button"
                          disabled={materialUploading}
                        >

                          {materialUploading ? (
                            <>
                              <RefreshCw size={17} />
                              Uploading material...
                            </>
                          ) : (
                            <>
                              <Upload size={17} />
                              Upload Learning Material
                            </>
                          )}

                        </button>

                        {/* EXISTING MATERIALS */}

                        {selectedLesson.materials?.length > 0 && (

                          <div className="course-existing-materials">

                            <h4>Uploaded materials</h4>

                            {selectedLesson.materials.map((material) => (

                              <div
                                className="course-material-item"
                                key={material.id}
                              >

                                <FileText size={16} />

                                <span>{material.title}</span>

                                <a
                                  href={
                                    material.fileUrl.startsWith("/")
                                      ? `${api.defaults.baseURL || ""}${material.fileUrl}`
                                      : material.fileUrl
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  Open
                                </a>

                              </div>

                            ))}

                          </div>

                        )}

                      </form>

                    )}

                  </div>

                )}

              </div>

            ))}

          </div>

          {/* COURSE ACTIONS */}

          <div className="course-builder-actions">

            <button
              type="button"
              className="course-delete-button"
              onClick={() => deleteCourse(selectedCourse.id)}
            >
              <Trash2 size={17} />
              Delete Draft
            </button>

            <button
              type="button"
              className="course-publish-button"
              disabled={selectedCourse.status === "PUBLISHED"}
              onClick={() => publishCourse(selectedCourse.id)}
            >
              <Send size={17} />

              {selectedCourse.status === "PUBLISHED"
                ? "Published"
                : "Publish Course"}
            </button>

          </div>

        </section>

      )}

    </div>
  );
}