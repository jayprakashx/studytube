const bcrypt = require("bcryptjs");
const prisma = require("../config/db");
const AppError = require("../utils/AppError");
const { signToken } = require("../utils/jwt");
const { registerSchema, loginSchema } = require("../validators/auth.validator");

function formatUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatar_url,
    createdAt: user.created_at,
  };
}

const register = async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid input";
      return next(new AppError(firstIssue, 400));
    }

    const { name, email, password } = parsed.data;

    const existingUser = await prisma.users.findUnique({ where: { email } });
    if (existingUser) {
      return next(new AppError("An account with this email already exists.", 409));
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await prisma.users.create({
      data: {
        name,
        email,
        password_hash: passwordHash,
        role: "USER",
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatar_url: true,
        created_at: true,
      },
    });

    const token = signToken({ sub: user.id, role: user.role });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: formatUser(user),
    });
  } catch (err) {
    if (err.code === "P2002") {
      return next(new AppError("An account with this email already exists.", 409));
    }
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message || "Invalid input";
      return next(new AppError(firstIssue, 400));
    }

    const { email, password } = parsed.data;

    const user = await prisma.users.findUnique({ where: { email } });
    if (!user) {
      return next(new AppError("Invalid email or password.", 401));
    }

    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return next(new AppError("Invalid email or password.", 401));
    }

    const token = signToken({ sub: user.id, role: user.role });

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: formatUser(user),
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
};

const logout = async (req, res) => {
  res.json({
    success: true,
    message: "Logged out successfully. Please remove the token on the client.",
  });
};

module.exports = { register, login, getMe, logout };