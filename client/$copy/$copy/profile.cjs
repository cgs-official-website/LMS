const fs = require("fs");
const file = "src/App.jsx";
let code = fs.readFileSync(file, "utf8");

const start = code.indexOf('case "Profile":');
const end = code.indexOf('case "', start + 10);

if (code.includes("./Profile.jsx")) console.log("Already added.");
else if (start < 0 || end < 0) console.log("Profile code kidaikkala.");
else {
  code = code.slice(0, start) + 'case "Profile":\n        return <Profile key={role} role={role} user={user} saved={data.profile[role]} onSubmit={submit("profile")} />;\n      ' + code.slice(end);
  fs.writeFileSync(file, 'import Profile from "./Profile.jsx";\n' + code);

  // records page-la ella profile details-um kaatta
  const server = "../backend/server.cjs";
  const old = "({ Role, Name: p.name, About: p.about })";
  fs.writeFileSync(server, fs.readFileSync(server, "utf8").replace(old, "({ Role, ...p })"));
  console.log("Profile updated!");
}