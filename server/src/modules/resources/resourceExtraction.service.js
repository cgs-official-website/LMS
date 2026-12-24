import fs from "fs/promises";
import path from "path";
import { createRequire } from "module";
import mammoth from "mammoth";
import officeparser from "officeparser";
import * as XLSX from "xlsx";

const textExtensions = [".txt"];
const imageExtensions = [".jpg", ".jpeg", ".png"];
const require = createRequire(import.meta.url);
const pdf = require("pdf-parse/lib/pdf-parse.js");

export async function extractResourceText(filePath) {
  const extension = path.extname(filePath).toLowerCase();

  if (imageExtensions.includes(extension)) {
    return "";
  }

  if (textExtensions.includes(extension)) {
    return await fs.readFile(filePath, "utf8");
  }

  if (extension === ".pdf") {
    const buffer = await fs.readFile(filePath);
    const result = await pdf(buffer);

    return result.text || "";
  }

  if (extension === ".docx") {
    const result = await mammoth.extractRawText({
      path: filePath,
    });

    return result.value || "";
  }

  if (extension === ".xlsx" || extension === ".xls") {
    const workbook = XLSX.readFile(filePath);

    return workbook.SheetNames.map((sheetName) => {
      const sheet = workbook.Sheets[sheetName];

      return XLSX.utils.sheet_to_txt(sheet);
    }).join("\n\n");
  }

  if (
    [".doc", ".ppt", ".pptx"].includes(extension)
  ) {
    const parsed = await officeparser.parseOffice(filePath);

    return parsed.toText();
  }

  return "";
}