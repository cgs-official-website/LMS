import * as authService from "./auth.service.js";

export async function registerController(req, res, next) {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      role,
    } = req.body;

    if (
      !firstName?.trim() ||
      !lastName?.trim() ||
      !email?.trim() ||
      !password ||
      !role
    ) {
      return res.status(400).json({
        message: "All fields are required.",
      });
    }

    if (firstName.trim().length > 50 || lastName.trim().length > 50) {
      return res.status(400).json({
        message: "Name fields cannot exceed 50 characters.",
      });
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters.",
      });
    }

    if (password.length > 72) {
      return res.status(400).json({
        message: "Password cannot exceed 72 characters.",
      });
    }

    const result = await authService.register({
      firstName,
      lastName,
      email,
      password,
      role,
    });

    res.status(result.pendingApproval ? 202 : 201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function loginController(req, res, next) {
  try {
    const { email, password } = req.body || {};

    if (typeof email !== "string" || !email.trim() || typeof password !== "string" || !password) {
      return res.status(400).json({
        message: "Email and password are required.",
      });
    }

    const result = await authService.login(email, password);

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function meController(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user.id);

    res.json(user);
  } catch (error) {
    next(error);
  }
}
export async function changePasswordController(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        message: "Current password and new password are required.",
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        message: "New password must contain at least 8 characters.",
      });
    }

    if (newPassword.length > 72) {
      return res.status(400).json({
        message: "New password cannot exceed 72 characters.",
      });
    }

    const result = await authService.changePassword(
      req.user.id,
      currentPassword,
      newPassword
    );

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function verifyInstructorActivationController(req, res, next) {
  try {
    const result = await authService.verifyInstructorActivationToken(req.query.token);
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function activateInstructorController(req, res, next) {
  try {
    const result = await authService.activateInstructorAccount(req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function resendInstructorActivationController(req, res, next) {
  try {
    const result = await authService.resendInstructorActivationLink(req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function instructorCheckoutController(req, res, next) {
  try {
    const result = await authService.createInstructorSubscriptionCheckout(req.body || {});
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
}

export async function instructorVerifyPaymentController(req, res, next) {
  try {
    const result = await authService.verifyInstructorSubscriptionPayment(req.body || {});
    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function subscriptionSummaryController(req, res, next) {
  try {
    const data = await authService.getSubscriptionSummaryForUser(req.user.id);
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
}