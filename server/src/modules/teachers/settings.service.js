import bcrypt from "bcryptjs";
import { prisma } from "../../config/database.js";

function createError(message, status = 400) {
  return Object.assign(new Error(message), { status });
}

const DEFAULT_SETTINGS = {
  classReminders: true,
  assessmentReminders: true,
  studentAlerts: true,
  systemUpdates: true,
  theme: "LIGHT",
};

async function verifyTeacher(userId) {
  const teacher = await prisma.teacherProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      userId: true,
    },
  });

  if (!teacher) {
    throw createError("Teacher profile not found.", 404);
  }

  return teacher;
}

// GET SETTINGS

export async function getSettings(userId) {
  await verifyTeacher(userId);

  const [user, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        firstName: true,
        lastName: true,
        name: true,
        email: true,
        role: true,
      },
    }),

    prisma.teacherSettings.upsert({
      where: { userId },
      create: {
        userId,
        ...DEFAULT_SETTINGS,
      },
      update: {},
    }),
  ]);

  if (!user) {
    throw createError("Account not found.", 404);
  }

  const profile = await prisma.teacherProfile.findUnique({
    where: { userId },
    include: {
      institution: {
        select: { name: true },
      },
      department: {
        select: { name: true },
      },
    },
  });

  return {
    account: {
      ...user,
      employeeCode: profile.employeeCode,
      institution: profile.institution.name,
      department: profile.department?.name || "Not assigned",
    },

    preferences: {
      classReminders: settings.classReminders,
      assessmentReminders: settings.assessmentReminders,
      studentAlerts: settings.studentAlerts,
      systemUpdates: settings.systemUpdates,
      theme: settings.theme,
    },
  };
}

// UPDATE PREFERENCES

export async function updatePreferences(userId, data) {
  await verifyTeacher(userId);

  const allowedBooleanFields = [
    "classReminders",
    "assessmentReminders",
    "studentAlerts",
    "systemUpdates",
  ];

  const updateData = {};

  for (const field of allowedBooleanFields) {
    if (data[field] !== undefined) {
      if (typeof data[field] !== "boolean") {
        throw createError(`${field} must be true or false.`);
      }

      updateData[field] = data[field];
    }
  }

  if (data.theme !== undefined) {
    if (!["LIGHT", "DARK", "SYSTEM"].includes(data.theme)) {
      throw createError("Invalid appearance preference.");
    }

    updateData.theme = data.theme;
  }

  if (Object.keys(updateData).length === 0) {
    throw createError("No valid settings were provided.");
  }

  const settings = await prisma.teacherSettings.upsert({
    where: { userId },

    create: {
      userId,
      ...DEFAULT_SETTINGS,
      ...updateData,
    },

    update: updateData,
  });

  return {
    message: "Settings updated successfully.",

    preferences: {
      classReminders: settings.classReminders,
      assessmentReminders: settings.assessmentReminders,
      studentAlerts: settings.studentAlerts,
      systemUpdates: settings.systemUpdates,
      theme: settings.theme,
    },
  };
}

// CHANGE PASSWORD

export async function changePassword(userId, data) {
  await verifyTeacher(userId);

  const {
    currentPassword,
    newPassword,
    confirmPassword,
  } = data;

  if (!currentPassword || !newPassword || !confirmPassword) {
    throw createError("All password fields are required.");
  }

  if (newPassword.length < 8) {
    throw createError(
      "New password must contain at least 8 characters."
    );
  }

  if (newPassword.length > 72) {
    throw createError(
      "New password cannot exceed 72 characters."
    );
  }

  if (newPassword !== confirmPassword) {
    throw createError(
      "New password and confirmation do not match."
    );
  }

  if (currentPassword === newPassword) {
    throw createError(
      "New password must be different from the current password."
    );
  }

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      passwordHash: true,
    },
  });

  if (!user) {
    throw createError("Account not found.", 404);
  }

  const validPassword = await bcrypt.compare(
    currentPassword,
    user.passwordHash
  );

  if (!validPassword) {
    throw createError("Current password is incorrect.", 401);
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash },
  });

  return {
    message: "Password changed successfully.",
  };
}