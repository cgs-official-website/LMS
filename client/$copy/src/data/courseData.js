// Dummy data shared by the Super Admin and Teacher dashboards.
// ONE course record shape is used everywhere (no separate Super Admin / Teacher copies):
// { id, title, description, category, type: "Free"|"Paid", price, hours, institution|null, instructorId, instructor,
//   status: "Draft"|"Pending"|"Published"|"Unpublished"|"Rejected", reviewNote, createdAt, enrolled, rating, ratings,
//   learn: [string], modules: [{ id, title, lessons: [{ id, title }] }],
//   materials: [{ id, name, type, moduleId }], quizzes: [{ id, title, moduleId, questions }],
//   assignments: [{ id, title, moduleId, dueDate, points }] }
// instructorId must match the logged-in teacher's id in the Teacher Dashboard.

export const INSTRUCTORS = [
  [1, "Emily Johnson", "emily@example.com"], [2, "John Smith", "john@example.com"], [3, "Sarah Williams", "sarah@example.com"],
  [4, "Dr. Rekha Pillai", "rekha@example.com"], [5, "Meena Raj", "meena@sunrise.edu"], [6, "Arun Kumar", "arun@greenvalley.edu"],
  [7, "Suresh Babu", "suresh@sunrise.edu"], [8, "Priya Nair", "priya@hillview.edu"], [9, "Kavya Iyer", "kavya@hillview.edu"],
  [10, "Ravi Shankar", "ravi@example.com"],
].map(([id, name, email]) => ({ id: `ins-${id}`, name, email }));

let n = 0;
const mod = (title, lessons) => ({ id: `m${++n}`, title, lessons: lessons.split("|").map((t) => ({ id: `l${++n}`, title: t })) });
const idOf = (name) => INSTRUCTORS.find((i) => i.name === name).id;

// [id, title, instructor, institution, category, price, enrolled, created, status, hours, rating, ratings, description, learn, modules, reviewNote]
const rows = [
  [1, "Python for Beginners", "Emily Johnson", null, "Programming", 1999, 1240, "2026-03-12", "Published", 12.5, 4.7, 312, "A gentle start to programming. Learn Python syntax, write loops and functions, and finish with a small project.", ["Write and run Python programs", "Use loops, functions and data structures", "Build a command-line project"],
    [mod("Getting Started", "Installing Python|Your first program|Variables and types"), mod("Control Flow", "Conditions|Loops|Practice problems"), mod("Functions and Data", "Writing functions|Lists and dictionaries|Mini project")]],
  [2, "React: The Complete Guide", "John Smith", null, "Web Development", 3499, 860, "2026-02-03", "Published", 24, 4.8, 240, "Build modern interfaces with React: components, hooks, routing and state, finishing with a full application.", ["Build reusable components", "Manage state with hooks", "Ship a routed single-page app"],
    [mod("React Basics", "JSX and components|Props and state|Handling events"), mod("Hooks", "useState and useEffect|Custom hooks|Context"), mod("Real Apps", "Routing|Forms and validation|Final project")]],
  [3, "Digital Marketing Mastery", "Sarah Williams", null, "Marketing", 2499, 410, "2026-04-20", "Published", 8.3, 4.4, 98, "Plan and measure campaigns across search, social and email with practical templates.", ["Plan a multi-channel campaign", "Understand SEO basics", "Report results to stakeholders"],
    [mod("Foundations", "Marketing funnel|Know your audience"), mod("Channels", "SEO basics|Social media|Email campaigns"), mod("Measuring", "Analytics tour|Campaign report")]],
  [4, "Intro to Statistics", "Dr. Rekha Pillai", null, "Mathematics", 0, 2300, "2026-01-15", "Published", 10.8, 4.6, 540, "A free, friendly introduction to descriptive statistics, probability and sampling.", ["Summarise data with averages and spread", "Understand probability rules", "Read simple statistical reports"],
    [mod("Describing Data", "Mean, median, mode|Spread and variance|Charts"), mod("Probability", "Basic rules|Distributions|Practice quiz")]],
  [5, "Data Science with Python", "Meena Raj", null, "Data Science", 4999, 0, "2026-12-08", "Pending", 18, 0, 0, "Clean, analyse and visualise data with pandas, then build a first predictive model.", ["Clean real datasets with pandas", "Create clear visualisations", "Train and evaluate a simple model"],
    [mod("Data Wrangling", "Loading data|Cleaning missing values|Grouping"), mod("Visualisation", "Charts with matplotlib|Telling a story"), mod("Modelling", "Regression basics|Evaluating models|Capstone")]],
  [6, "Business Studies", "Arun Kumar", "Green Valley College", "Management", 4500, 120, "2026-06-10", "Published", 14, 4.3, 64, "Core ideas of business: organisations, finance, operations and ethics.", ["Explain how organisations are structured", "Read basic financial statements", "Discuss business ethics"],
    [mod("Organisations", "Types of business|Structure and roles"), mod("Finance", "Budgets|Financial statements"), mod("Operations", "Supply chains|Quality|Ethics case study")]],
  [7, "Marketing Basics", "Arun Kumar", "Green Valley College", "Marketing", 0, 95, "2026-07-02", "Published", 6.7, 4.1, 41, "An introductory marketing course for first-year students.", ["Describe the marketing mix", "Segment a market", "Write a one-page plan"],
    [mod("The Marketing Mix", "Product and price|Place and promotion"), mod("Customers", "Segmentation|Consumer behaviour|Plan workshop")]],
  [8, "Data Structures", "Meena Raj", "Sunrise Engineering College", "Computer Science", 5200, 210, "2026-05-18", "Published", 20.3, 4.5, 112, "Arrays, linked lists, trees and graphs with complexity analysis and coding labs.", ["Choose the right data structure", "Analyse time complexity", "Implement trees and graphs"],
    [mod("Linear Structures", "Arrays|Linked lists|Stacks and queues"), mod("Trees", "Binary trees|Search trees|Heaps"), mod("Graphs", "Representations|BFS and DFS|Lab")]],
  [9, "Thermodynamics", "Suresh Babu", "Sunrise Engineering College", "Engineering", 4800, 75, "2026-05-25", "Unpublished", 16.5, 4, 30, "Laws of thermodynamics, energy balances and cycles for engineering students.", ["State the laws of thermodynamics", "Solve energy balance problems", "Analyse basic cycles"],
    [mod("Basics", "Systems and properties|First law"), mod("Cycles", "Second law|Carnot cycle|Problem session")]],
  [10, "Anatomy I", "Priya Nair", "Hill View Medical College", "Medicine", 6500, 0, "2026-12-11", "Pending", 22, 0, 0, "Introductory human anatomy: skeletal, muscular and cardiovascular systems.", ["Name major bones and muscles", "Describe the circulatory system", "Use anatomical terminology"],
    [mod("Skeletal System", "Axial skeleton|Appendicular skeleton"), mod("Muscular System", "Muscle types|Major muscle groups"), mod("Cardiovascular", "The heart|Blood vessels|Lab review")]],
  [11, "Physiology", "Kavya Iyer", "Hill View Medical College", "Medicine", 6500, 0, "2026-11-28", "Rejected", 19.5, 0, 0, "How the body's systems work together to maintain health.", ["Explain homeostasis", "Describe nervous system signalling", "Relate organ systems"],
    [mod("Homeostasis", "Feedback loops|Cells and tissues"), mod("Nervous System", "Neurons|Reflexes")], "Quiz questions are missing and two lessons have no content. Please complete them and resubmit."],
  [12, "UI/UX Basics", "Ravi Shankar", null, "Design", 0, 650, "2026-08-09", "Published", 7.3, 4.5, 150, "A free primer on user research, wireframes and usability testing.", ["Run a quick user interview", "Sketch wireframes", "Test a prototype"],
    [mod("Research", "Talking to users|Personas"), mod("Design", "Wireframes|Prototyping|Usability test")]],
  // Created by Super Admin, waiting for the instructor to add content (Draft)
  [13, "Cloud Computing Essentials", "Ravi Shankar", null, "IT", 2999, 0, "2026-12-15", "Draft", 9, 0, 0, "Cloud service models, storage, networking and deployment basics.", [],
    [mod("Cloud Basics", "What is the cloud|Service models"), mod("Deploying", "Storage and networking|Your first deployment")]],
];

export const INITIAL_COURSES = rows.map(([id, title, instructor, institution, category, price, enrolled, createdAt, status, hours, rating, ratings, description, learn, modules, reviewNote]) => {
  const started = status !== "Draft"; // finished courses already have resources
  return {
    id, title, description, category, type: price ? "Paid" : "Free", price, hours, institution, instructorId: idOf(instructor), instructor,
    status, reviewNote: reviewNote || "", createdAt, enrolled, rating, ratings, learn, modules,
    materials: started ? modules.map((m, i) => ({ id: `mt${id}-${i}`, name: `${m.title} notes.pdf`, type: "PDF", moduleId: m.id })) : [],
    quizzes: started ? modules.map((m, i) => ({ id: `q${id}-${i}`, title: `${m.title} quiz`, moduleId: m.id, questions: 10 })) : [],
    assignments: started ? modules.map((m, i) => ({ id: `a${id}-${i}`, title: `Assignment ${i + 1}: ${m.title}`, moduleId: m.id, dueDate: "2027-01-15", points: 20 })) : [],
  };
});
