const fs = require("fs");
const file = "src/App.jsx";
let code = fs.readFileSync(file, "utf8");

if (code.includes("./SupportVector.jsx")) console.log("Already added.");
else if (!code.includes("{content()}")) console.log("{content()} kidaikkala.");
else {
  code = code.replace("{content()}", () => '{content()}\n        {page === "Dashboard" && role !== "Super Admin" && <SupportVector onHelp={() => go("Help & Support")} />}');
  code = 'import SupportVector from "./SupportVector.jsx";\n' + code;
  fs.writeFileSync(file, code);
  console.log("Support vector added!");
}