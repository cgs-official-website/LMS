const fs = require("fs");
const file = "src/App.jsx";
let code = fs.readFileSync(file, "utf8");

const start = code.indexOf('case "Assignments":');
const end = code.indexOf('case "Live classes":');

if (code.includes("./Assignments.jsx")) console.log("Already added.");
else if (start < 0 || end < 0) console.log("Assignments code kidaikkala.");
else {
  code = code.slice(0, start) + 'case "Assignments":\n        return <Assignments role={role} user={user} data={data} setData={setData} mine={mine} saveFiles={saveFiles} File={Lesson} />;\n      ' + code.slice(end);
  code = 'import Assignments from "./Assignments.jsx";\n' + code;
  fs.writeFileSync(file, code);
  console.log("Assignment PDF added!");
}