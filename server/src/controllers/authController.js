import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { signToken } from '../middleware/auth.js';

export async function register(req, res) {
  const { name, email, password } = req.validated.body;

  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({ name, email, password });
  res.status(201).json({ user, token: signToken(user._id) });
}

export async function login(req, res) {
  const { email, password } = req.validated.body;

  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password -> don't reveal which accounts exist.
  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  res.json({ user, token: signToken(user._id) });
}

export function me(req, res) {
  res.json({ user: req.user });
}
