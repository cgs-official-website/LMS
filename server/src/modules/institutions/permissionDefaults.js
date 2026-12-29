
export const ROLES = ["CLASS_TEACHER", "SUBJECT_TEACHER"];

export const MODULES = [
  "students",
  "courses",
  "liveClasses",
  "attendance",
  "assessments",
  "marks",
  "announcements",
];

export const ACTIONS = ["view", "add", "edit", "delete"];

const all = {
  view: true,
  add: true,
  edit: true,
  delete: true,
};

const read = {
  view: true,
  add: false,
  edit: false,
  delete: false,
};

const work = {
  view: true,
  add: true,
  edit: true,
  delete: false,
};

const noAccess = {
  view: false,
  add: false,
  edit: false,
  delete: false,
};

const build = (pick) =>
  Object.fromEntries(
    MODULES.map((module) => [module, pick(module)])
  );

export const DEFAULTS = {
  CLASS_TEACHER: build(() => all),

  SUBJECT_TEACHER: build((module) => {
    if (module === "attendance") return noAccess;

    if (module === "students") return read;

    if (module === "announcements") {
      return {
        ...read,
        add: true,
      };
    }

    return work;
  }),
};
