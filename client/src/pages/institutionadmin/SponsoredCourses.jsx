
import { useEffect, useMemo, useState } from "react";

import {
  BookOpen,
  Search,
  ShoppingCart,
  Clock,
  CheckCircle,
  Users,
  GraduationCap,
  Layers,
  ArrowRight,
  X,
  Sparkles,
  RefreshCw,
} from "lucide-react";

import api from "../../services/api";

import "../../styles/institution-theme.css";
import "../../styles/sponsored-courses.css";

function getCategoryName(category) {
  if (!category) return "General";

  if (typeof category === "string") return category;

  return category.name || category.title || "General";
}

function getCourseImage(course) {
  const image = course.thumbnail || course.thumbnailUrl;

  if (!image || typeof image !== "string") return "";

  const value = image.trim();

  if (!value) return "";

  if (
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("data:") ||
    value.startsWith("blob:")
  ) {
    return value;
  }

  const baseURL = api.defaults?.baseURL || window.location.origin;

  try {
    return new URL(
      value.startsWith("/") ? value : `/${value}`,
      baseURL
    ).toString();
  } catch {
    return value;
  }
}

export default function SponsoredCourses() {
  const [tab, setTab] = useState("marketplace");

  const [catalog, setCatalog] = useState({
    courses: [],
    categories: [],
  });

  const [requests, setRequests] = useState([]);

  const [sections, setSections] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");

  const [selected, setSelected] = useState([]);

  const [seatCount, setSeatCount] = useState(50);
  const [note, setNote] = useState("");

  const [activeRequest, setActiveRequest] = useState(null);
  const [activeCourse, setActiveCourse] = useState(null);

  const [selectedSections, setSelectedSections] = useState([]);
  const [selectedDepartments, setSelectedDepartments] = useState([]);

  const [teachersEnabled, setTeachersEnabled] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [failedImages, setFailedImages] = useState([]);

  const notifyError = (e) => {
    setError(
      e.response?.data?.message ||
      "Something went wrong. Please try again."
    );
  };

  const loadCatalog = async () => {
    const response = await api.get(
      "/institution/sponsored/catalog"
    );

    const courses = Array.isArray(response.data?.courses)
      ? response.data.courses
      : [];

    const categories = Array.isArray(response.data?.categories)
      ? response.data.categories
      : [];

    setCatalog({
      courses,
      categories,
    });

    setFailedImages([]);
  };

  const loadRequests = async () => {
    const response = await api.get(
      "/institution/sponsored/requests"
    );

    setRequests(
      Array.isArray(response.data) ? response.data : []
    );
  };

  const loadSetup = async () => {
    const response = await api.get(
      "/institution/setup"
    );

    setSections(response.data.sections || []);
    setDepartments(response.data.departments || []);
  };

  const refresh = async () => {
    setLoading(true);
    setError("");

    try {
      await Promise.all([
        loadCatalog(),
        loadRequests(),
        loadSetup(),
      ]);
    } catch (e) {
      notifyError(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const categoryOptions = useMemo(() => {
    const values = [
      ...catalog.categories.map(getCategoryName),
      ...catalog.courses.map((course) =>
        getCategoryName(course.category)
      ),
    ];

    return [...new Set(
      values
        .map((value) => String(value || "").trim())
        .filter((value) => value && value !== "General")
    )].sort((a, b) => a.localeCompare(b));
  }, [catalog]);

  const filteredCourses = useMemo(() => {
    return catalog.courses.filter((course) => {
      const title = String(course.title || "");
      const description = String(course.description || "");
      const courseCategory = getCategoryName(course.category);

      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        title.toLowerCase().includes(searchValue) ||
        description.toLowerCase().includes(searchValue);

      const matchesCategory =
        !category ||
        courseCategory.toLowerCase() === category.toLowerCase();

      return matchesSearch && matchesCategory;
    });
  }, [catalog, search, category]);

  const toggleCourse = (id) => {
    setSelected((old) =>
      old.includes(id)
        ? old.filter((item) => item !== id)
        : [...old, id]
    );
  };

  const submitRequest = async (e) => {
    e.preventDefault();

    setSaving(true);
    setError("");
    setMessage("");

    try {
      await api.post(
        "/institution/sponsored/requests",
        {
          courseIds: selected,
          seats: Number(seatCount),
          note,
        }
      );

      setSelected([]);
      setNote("");
      setSeatCount(50);

      setMessage(
        "Your purchase request has been submitted successfully."
      );

      await loadRequests();

      setTab("requests");
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  const openAudienceEditor = (request, course) => {
    setActiveRequest(request);
    setActiveCourse(course);

    setSelectedSections(
      course.eligibleSectionIds || []
    );

    setSelectedDepartments(
      course.eligibleDepartmentIds || []
    );

    setTeachersEnabled(
      course.teachersEnabled ?? true
    );
  };

  const saveAudience = async () => {
    if (!activeRequest || !activeCourse) return;

    setSaving(true);
    setError("");

    try {
      await api.put(
        `/institution/sponsored/requests/${activeRequest.id}/courses/${activeCourse.id}/audience`,
        {
          sectionIds: selectedSections,
          departmentIds: selectedDepartments,
          teachersEnabled,
        }
      );

      setMessage(
        "Course availability updated successfully."
      );

      setActiveRequest(null);
      setActiveCourse(null);

      await loadRequests();
    } catch (e) {
      notifyError(e);
    } finally {
      setSaving(false);
    }
  };

  const toggleItem = (id, setter) => {
    setter((old) =>
      old.includes(id)
        ? old.filter((x) => x !== id)
        : [...old, id]
    );
  };

  const activeCount = requests.filter(
    (r) => r.status === "PAID"
  ).length;

  const pendingCount = requests.filter(
    (r) =>
      r.status === "REQUESTED" ||
      r.status === "QUOTED"
  ).length;

  const totalCourses = requests.reduce(
    (total, request) =>
      total + (request.courses?.length || 0),
    0
  );

  if (loading) {
    return (
      <div className="sc-loading">
        <RefreshCw size={22} className="sc-spin" />
        Loading sponsored courses...
      </div>
    );
  }

  return (
    <div className="sc-page">

      {/* HEADER */}

      <div className="sc-header">
        <div>
          <div className="sc-eyebrow">
            <Sparkles size={15} />
            INSTITUTION LEARNING
          </div>

          <h1>Sponsored Courses</h1>

          <p>
            Discover additional learning opportunities
            and make them available to your institution.
          </p>
        </div>

        <button
          className="sc-refresh"
          onClick={refresh}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {/* MESSAGES */}

      {error && (
        <div className="sc-alert error">
          {error}

          <button onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {message && (
        <div className="sc-alert success">
          <CheckCircle size={17} />
          {message}

          <button onClick={() => setMessage("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <div className="sc-stats">
        <div className="sc-stat">
          <div className="sc-stat-icon purple">
            <BookOpen />
          </div>

          <div>
            <span>Marketplace Courses</span>
            <strong>{catalog.courses.length}</strong>
          </div>
        </div>

        <div className="sc-stat">
          <div className="sc-stat-icon green">
            <CheckCircle />
          </div>

          <div>
            <span>Active Purchases</span>
            <strong>{activeCount}</strong>
          </div>
        </div>

        <div className="sc-stat">
          <div className="sc-stat-icon orange">
            <Clock />
          </div>

          <div>
            <span>Pending Requests</span>
            <strong>{pendingCount}</strong>
          </div>
        </div>

        <div className="sc-stat">
          <div className="sc-stat-icon blue">
            <ShoppingCart />
          </div>

          <div>
            <span>Selected Courses</span>
            <strong>{selected.length}</strong>
          </div>
        </div>
      </div>

      {/* TABS */}

      <div className="sc-tabs">
        <button
          className={tab === "marketplace" ? "active" : ""}
          onClick={() => setTab("marketplace")}
        >
          <BookOpen size={17} />
          Course Marketplace
        </button>

        <button
          className={tab === "requests" ? "active" : ""}
          onClick={() => setTab("requests")}
        >
          <ShoppingCart size={17} />
          My Requests

          {pendingCount > 0 && (
            <span className="sc-count">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          className={tab === "purchased" ? "active" : ""}
          onClick={() => setTab("purchased")}
        >
          <GraduationCap size={17} />
          Purchased Courses
        </button>
      </div>

      {/* MARKETPLACE */}

      {tab === "marketplace" && (
        <>
          <div className="sc-market-intro">
            <div>
              <h2>Explore courses</h2>

              <p>
                Choose additional courses for your
                students and teachers.
              </p>
            </div>

            <span>
              {filteredCourses.length} courses available
            </span>
          </div>

          <div className="sc-filters">
            <div className="sc-search">
              <Search size={18} />

              <input
                placeholder="Search courses..."
                value={search}
                onChange={(e) =>
                  setSearch(e.target.value)
                }
              />
            </div>

            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value)
              }
            >
              <option value="">
                All categories
              </option>

              {categoryOptions.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="sc-course-grid">
            {filteredCourses.map((course) => {
              const isSelected =
                selected.includes(course.id);

              const imageUrl = getCourseImage(course);

              const imageFailed =
                failedImages.includes(course.id);

              return (
                <div
                  className={`sc-course-card ${
                    isSelected ? "selected" : ""
                  }`}
                  key={course.id}
                >
                  <div className="sc-course-image">

                    {imageUrl && !imageFailed ? (
                      <img
                        src={imageUrl}
                        alt={course.title}
                        loading="lazy"
                        onError={() => {
                          setFailedImages((old) =>
                            old.includes(course.id)
                              ? old
                              : [...old, course.id]
                          );
                        }}
                      />
                    ) : (
                      <div className="sc-image-fallback">
                        <BookOpen size={38} />
                      </div>
                    )}

                    <span>
                      {getCategoryName(course.category)}
                    </span>
                  </div>

                  <div className="sc-course-content">
                    <div className="sc-course-level">
                      {course.level || "All Levels"}
                    </div>

                    <h3>{course.title}</h3>

                    <p>
                      {course.description?.slice(0, 110) ||
                        "Explore this course and provide additional learning opportunities to your institution."}
                    </p>

                    <div className="sc-course-footer">
                      <strong>
                        {course.isFree
                          ? "Free"
                          : `₹${course.price}`}
                      </strong>

                      <button
                        className={
                          isSelected
                            ? "sc-selected-btn"
                            : "sc-select-btn"
                        }
                        onClick={() =>
                          toggleCourse(course.id)
                        }
                      >
                        {isSelected ? (
                          <>
                            <CheckCircle size={15} />
                            Selected
                          </>
                        ) : (
                          "Select Course"
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredCourses.length === 0 && (
            <div className="sc-empty">
              <BookOpen size={35} />
              <h3>No courses found</h3>
              <p>Try another search or category.</p>
            </div>
          )}

          {/* REQUEST FORM */}

          {selected.length > 0 && (
            <form
              className="sc-request-panel"
              onSubmit={submitRequest}
            >
              <div>
                <h3>
                  <ShoppingCart size={19} />
                  Purchase request
                </h3>

                <p>
                  {selected.length} course(s) selected.
                  Choose the required number of student
                  seats per course.
                </p>
              </div>

              <label>
                Student seats per course

                <input
                  type="number"
                  min="1"
                  max="10000"
                  value={seatCount}
                  onChange={(e) =>
                    setSeatCount(e.target.value)
                  }
                  required
                />
              </label>

              <label>
                Additional information

                <textarea
                  rows="2"
                  value={note}
                  onChange={(e) =>
                    setNote(e.target.value)
                  }
                  placeholder="Mention your requirements..."
                />
              </label>

              <button
                type="submit"
                disabled={saving}
              >
                {saving
                  ? "Submitting..."
                  : "Submit Purchase Request"}

                <ArrowRight size={17} />
              </button>
            </form>
          )}
        </>
      )}

      {/* REQUESTS */}

      {tab === "requests" && (
        <div className="sc-request-list">
          <h2>Purchase Requests</h2>

          <p>
            Track your course purchase requests and
            payment status.
          </p>

          {requests.length === 0 && (
            <div className="sc-empty">
              <ShoppingCart size={35} />
              <h3>No purchase requests</h3>
              <p>
                Your submitted requests will appear here.
              </p>
            </div>
          )}

          {requests.map((request) => (
            <div
              className="sc-request-card"
              key={request.id}
            >
              <div className="sc-request-top">
                <div>
                  <h3>
                    Purchase Request #
                    {request.id.slice(0, 8)}
                  </h3>

                  <span>
                    {new Date(
                      request.createdAt
                    ).toLocaleDateString()}
                  </span>
                </div>

                <span
                  className={`sc-status ${request.status.toLowerCase()}`}
                >
                  {request.status}
                </span>
              </div>

              <div className="sc-request-courses">
                {request.courses.map((course) => (
                  <div key={course.id}>
                    <BookOpen size={17} />

                    <span>{course.title}</span>

                    <small>
                      {getCategoryName(course.category)}
                    </small>
                  </div>
                ))}
              </div>

              <div className="sc-request-details">
                <span>
                  <Users size={16} />
                  {request.seats} seats per course
                </span>

                {request.amount != null && (
                  <strong>
                    Quoted amount: ₹{request.amount}
                  </strong>
                )}
              </div>

              {request.status === "REQUESTED" && (
                <div className="sc-info">
                  Your request is waiting for Super Admin
                  review.
                </div>
              )}

              {request.status === "QUOTED" && (
                <div className="sc-info">
                  Your request has been quoted. Please
                  complete the payment process.
                </div>
              )}

              {request.status === "PAID" && (
                <div className="sc-success">
                  <CheckCircle size={17} />
                  Payment confirmed. Your courses are
                  ready for configuration.
                </div>
              )}

              {request.status === "REJECTED" && (
                <div className="sc-info rejected">
                  This purchase request was rejected.
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* PURCHASED COURSES */}

      {tab === "purchased" && (
        <div className="sc-purchased">
          <h2>Purchased Courses</h2>

          <p>
            Configure which students and teachers can
            discover each purchased course.
          </p>

          {requests
            .filter((r) => r.status === "PAID")
            .map((request) => (
              <div
                className="sc-purchase-group"
                key={request.id}
              >
                <div className="sc-purchase-heading">
                  <div>
                    <h3>
                      Purchase #
                      {request.id.slice(0, 8)}
                    </h3>

                    <span>
                      {request.seats} student seats per
                      course
                    </span>
                  </div>

                  <span className="sc-status paid">
                    ACTIVE
                  </span>
                </div>

                {request.courses.map((course) => (
                  <div
                    className="sc-purchased-course"
                    key={course.id}
                  >
                    <div className="sc-purchased-icon">
                      <BookOpen size={23} />
                    </div>

                    <div className="sc-purchased-info">
                      <h4>{course.title}</h4>

                      <span>
                        {getCategoryName(course.category)}
                      </span>

                      <div className="sc-seat-progress">
                        <div>
                          <span>
                            {course.enrolled} enrolled
                          </span>

                          <span>
                            {request.seats} seats
                          </span>
                        </div>

                        <div className="sc-progress-track">
                          <div
                            style={{
                              width: `${
                                Math.min(
                                  100,
                                  request.seats > 0
                                    ? (course.enrolled /
                                        request.seats) *
                                      100
                                    : 0
                                )
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <button
                      className="sc-configure-btn"
                      onClick={() =>
                        openAudienceEditor(
                          request,
                          course
                        )
                      }
                    >
                      Configure Audience
                    </button>
                  </div>
                ))}
              </div>
            ))}

          {activeCount === 0 && (
            <div className="sc-empty">
              <GraduationCap size={35} />
              <h3>No purchased courses yet</h3>
              <p>
                Courses will appear here after payment
                confirmation by Super Admin.
              </p>
            </div>
          )}
        </div>
      )}

      {/* AUDIENCE CONFIGURATION MODAL */}

      {activeCourse && (
        <div className="sc-modal-backdrop">
          <div className="sc-modal">
            <button
              className="sc-modal-close"
              onClick={() => {
                setActiveCourse(null);
                setActiveRequest(null);
              }}
            >
              <X />
            </button>

            <div className="sc-modal-icon">
              <GraduationCap size={25} />
            </div>

            <h2>Configure course availability</h2>

            <p className="sc-modal-course">
              {activeCourse.title}
            </p>

            <p>
              Select the classes and departments that
              are eligible to discover this course.
              Students will still need to enrol
              voluntarily.
            </p>

            <div className="sc-modal-section">
              <h3>
                <Layers size={18} />
                Eligible student classes
              </h3>

              <div className="sc-check-list">
                {sections.map((section) => (
                  <label key={section.id}>
                    <input
                      type="checkbox"
                      checked={selectedSections.includes(
                        section.id
                      )}
                      onChange={() =>
                        toggleItem(
                          section.id,
                          setSelectedSections
                        )
                      }
                    />

                    {section.label || section.name}
                  </label>
                ))}
              </div>

              {sections.length === 0 && (
                <p>
                  No classes configured in your institution.
                </p>
              )}
            </div>

            <div className="sc-modal-section">
              <h3>
                <Users size={18} />
                Eligible teacher departments
              </h3>

              <div className="sc-check-list">
                {departments.map((department) => (
                  <label key={department.id}>
                    <input
                      type="checkbox"
                      checked={selectedDepartments.includes(
                        department.id
                      )}
                      onChange={() =>
                        toggleItem(
                          department.id,
                          setSelectedDepartments
                        )
                      }
                    />

                    {department.name}
                  </label>
                ))}
              </div>
            </div>

            <label className="sc-teacher-toggle">
              <input
                type="checkbox"
                checked={teachersEnabled}
                onChange={(e) =>
                  setTeachersEnabled(e.target.checked)
                }
              />

              Allow eligible teachers to access this course
            </label>

            <div className="sc-modal-note">
              <Sparkles size={17} />

              Students are not automatically enrolled.
              They can choose whether to join the course.
            </div>

            <button
              className="sc-save-btn"
              disabled={saving}
              onClick={saveAudience}
            >
              {saving
                ? "Saving..."
                : "Save Availability"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
