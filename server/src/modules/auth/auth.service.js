import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import { prisma } from "../../config/database.js";
import { env } from "../../config/environment.js";

const PUBLIC_ROLES = ["INDIVIDUAL_LEARNER", "INSTRUCTOR"];

function createToken(user) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      name: user.name,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
}

function formatUser(user) {
  return {
    id: user.id,
    name: user.name,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
  };
}

export async function register(data) {
  const firstName = data.firstName.trim();
  const lastName = data.lastName.trim();
  const email = data.email.trim().toLowerCase();
  const password = data.password;
  const role = data.role;

  if (!PUBLIC_ROLES.includes(role)) {
    throw Object.assign(
      new Error("You cannot register with this role."),
      { status: 403 }
    );
  }

  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw Object.assign(
      new Error("An account with this email already exists."),
      { status: 409 }
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const user = await prisma.user.create({
    data: {
      firstName,
      lastName,
      name: `${firstName} ${lastName}`,
      email,
      passwordHash,
      role,

      // Independent instructors require approval.
      isActive: role === "INDIVIDUAL_LEARNER",
    },
  });

  if (role === "INSTRUCTOR") {
    return {
      pendingApproval: true,
      message:
        "Your instructor registration was submitted successfully. Your account will be available after approval.",
    };
  }

  const token = createToken(user);

  return {
    token,
    user: formatUser(user),
    message: "Registration successful.",
  };
}

export async function login(email, password) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw Object.assign(
      new Error("Invalid email or password."),
      { status: 401 }
    );
  }

  if (!user.isActive) {
    const message =
      user.role === "INSTRUCTOR"
        ? "Your instructor account is awaiting approval."
        : "Your account is inactive. Contact your administrator.";

    throw Object.assign(new Error(message), { status: 403 });
  }

  const validPassword = await bcrypt.compare(
    password,
    user.passwordHash
  );

  if (!validPassword) {
    throw Object.assign(
      new Error("Invalid email or password."),
      { status: 401 }
    );
  }

  return {
    token: createToken(user),
    user: formatUser(user),
    message: "Login successful.",
  };
}

export async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user || !user.isActive) {
    throw Object.assign(
      new Error("Your account is unavailable."),
      { status: 401 }
    );
  }

  return formatUser(user);
}