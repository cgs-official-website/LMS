// Realistic dummy data shared between Institution Admin and Super Admin Support modules.

export const INSTITUTION_ADMINS = [
  { institution: "Green Valley College", adminName: "Dr. Priya Menon", adminEmail: "priya.menon@greenvalley.edu" },
  { institution: "Sunrise Engineering College", adminName: "Rajeshwari Iyer", adminEmail: "admin@sunrise.edu" },
  { institution: "Hill View Medical College", adminName: "Dr. Karthik Subramanian", adminEmail: "karthik.s@hillview.edu" },
  { institution: "Metro Tech Academy", adminName: "Nikhil Deshmukh", adminEmail: "nikhil@metrotech.edu" },
  { institution: "St. Xavier's Institute", adminName: "Sr. Clara Thomas", adminEmail: "clara@xaviers.edu" },
];

export const REPORT_CATEGORIES = [
  "Technical Issue",
  "Billing & Payments",
  "User & Access",
  "Course Content",
  "Compliance & Audit",
  "Feature Request",
  "Other",
];

export const REPORT_PRIORITIES = ["Low", "Medium", "High", "Critical"];
export const REPORT_STATUSES = ["Open", "In Review", "Resolved", "Closed"];

export const INITIAL_SUPPORT_REPORTS = [
  {
    id: "REP-2026-101",
    institution: "Sunrise Engineering College",
    adminName: "Rajeshwari Iyer",
    adminEmail: "admin@sunrise.edu",
    category: "Technical Issue",
    subject: "Bulk CSV student enrollment failing for CSE Batch B",
    description:
      "When uploading the semester-2 student roster CSV (185 records) under the Engineering department, the import stalls at 60% and throws a validation timeout error. Single student additions work normally. Attached the sanitized CSV sample and browser console screenshot.",
    priority: "High",
    date: "2026-12-15",
    status: "Open",
    attachments: [
      {
        id: "att-101-1",
        name: "cse-batch-b-sample.csv",
        type: "text/csv",
        size: 14280,
        sampleText: "roll_no,full_name,email,department\n26CSE101,Aarav Sharma,aarav.s@sunrise.edu,CSE\n26CSE102,Meera Nair,meera.n@sunrise.edu,CSE\n26CSE103,Karthik Vel,karthik@sunrise.edu,CSE",
      },
      {
        id: "att-101-2",
        name: "import-error-trace.txt",
        type: "text/plain",
        size: 3840,
        sampleText: "[2026-12-15 10:14:22] POST /api/enrollments/bulk -> 504 Gateway Timeout after 30000ms\nProcessed: 112/185 rows\nLast valid row: 26CSE112",
      },
    ],
    replies: [],
  },
  {
    id: "REP-2026-102",
    institution: "Green Valley College",
    adminName: "Dr. Priya Menon",
    adminEmail: "priya.menon@greenvalley.edu",
    category: "Billing & Payments",
    subject: "Annual Pro Plan GST invoice shows previous billing address",
    description:
      "Our annual subscription payment (TXN-1001) succeeded on 14 Dec 2026, but the generated tax invoice still lists our old campus block address instead of the updated Main Academic Complex address. Please regenerate the invoice with our current GSTIN details.",
    priority: "Medium",
    date: "2026-12-14",
    status: "In Review",
    attachments: [
      {
        id: "att-102-1",
        name: "updated-gst-certificate.txt",
        type: "text/plain",
        size: 5120,
        sampleText: "Institution: Green Valley College\nGSTIN: 33AAACG1234F1Z5\nUpdated Address: 42 Main Academic Complex, Coimbatore - 641004",
      },
    ],
    replies: [
      {
        id: "rep-msg-1",
        author: "Super Admin",
        text: "Received your updated GST certificate. Forwarding to the billing team to reissue the invoice.",
        date: "2026-12-14",
      },
    ],
  },
  {
    id: "REP-2026-103",
    institution: "Hill View Medical College",
    adminName: "Dr. Karthik Subramanian",
    adminEmail: "karthik.s@hillview.edu",
    category: "Course Content",
    subject: "Request expedited review for Anatomy I & Clinical Physiology",
    description:
      "Our MBBS Term-1 classes begin next Monday and both Anatomy I and Clinical Physiology modules have been updated with complete quiz banks and lab notes. Requesting Super Admin approval so enrolled first-year cohorts can access the curriculum on time.",
    priority: "Critical",
    date: "2026-12-13",
    status: "Open",
    attachments: [
      {
        id: "att-103-1",
        name: "mbbs-term1-schedule.txt",
        type: "text/plain",
        size: 2890,
        sampleText: "Hill View Medical College - Term 1 Kickoff Schedule\nStart Date: 2026-12-21\nCourses Pending Approval: Anatomy I (22h), Clinical Physiology (19.5h)",
      },
    ],
    replies: [],
  },
  {
    id: "REP-2026-104",
    institution: "Metro Tech Academy",
    adminName: "Nikhil Deshmukh",
    adminEmail: "nikhil@metrotech.edu",
    category: "User & Access",
    subject: "Enable SSO / Google Workspace login for newly onboarded instructors",
    description:
      "We added 14 new bootcamp instructors this week and want domain-restricted Google Workspace SSO enabled for @metrotech.edu accounts. Attached the verified domain ownership snippet.",
    priority: "Low",
    date: "2026-12-10",
    status: "Resolved",
    attachments: [
      {
        id: "att-104-1",
        name: "sso-domain-config.json",
        type: "application/json",
        size: 1640,
        sampleText: '{\n  "institution": "Metro Tech Academy",\n  "domain": "metrotech.edu",\n  "ssoProvider": "Google Workspace",\n  "enforceDomain": true\n}',
      },
    ],
    replies: [
      {
        id: "rep-msg-2",
        author: "Super Admin",
        text: "SSO domain whitelist for @metrotech.edu has been enabled and verified for all 14 instructor accounts.",
        date: "2026-12-11",
      },
    ],
  },
];
