const fs = require("fs");
const file = "src/App.jsx";
const oldLink = "https://greenteapress.com/thinkjava7/thinkjava7.pdf";
const newLink = "https://greenteapress.com/wp/think-java-2e/";

let code = fs.readFileSync(file, "utf8");
code = code.split(oldLink).join(newLink);

// browser-la save aana pazhaya link-um maaranum
code = code.replace(
  'JSON.parse(localStorage.getItem("lms3")) || START',
  'JSON.parse((localStorage.getItem("lms3") || "null").split("' + oldLink + '").join("' + newLink + '")) || START'
);

fs.writeFileSync(file, code);
console.log("Link fixed!");