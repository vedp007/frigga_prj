import Application, { STATUSES } from '../models/Application.js';
import ApiError from '../utils/ApiError.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every query is scoped to the logged-in user so nobody can read or edit someone else's data. */
async function findOwned(id, userId) {
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) throw ApiError.notFound('Application not found');
  return application;
}

export async function listApplications(req, res) {
  const { status, search, sort, page, limit } = req.validated.query;

  const filter = { user: req.user._id };
  if (status) filter.status = status;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: rx }, { role: rx }, { location: rx }];
  }

  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  res.json({
    items,
    pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
  });
}

export async function getApplication(req, res) {
  const application = await findOwned(req.params.id, req.user._id);
  res.json({ application });
}

export async function createApplication(req, res) {
  const application = await Application.create({ ...req.validated.body, user: req.user._id });
  res.status(201).json({ application });
}

export async function updateApplication(req, res) {
  const application = await findOwned(req.params.id, req.user._id);
  // Load-modify-save (instead of findOneAndUpdate) so the pre('save') hook records status history.
  application.set(req.validated.body);
  await application.save();
  res.json({ application });
}

export async function deleteApplication(req, res) {
  const application = await findOwned(req.params.id, req.user._id);
  await application.deleteOne();
  res.status(204).end();
}

/** Dashboard numbers: counts per status, response rate and upcoming follow-ups. */
export async function getStats(req, res) {
  const userId = req.user._id;
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [grouped, upcomingFollowUps] = await Promise.all([
    Application.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({ user: userId, followUpDate: { $gte: startOfDay(now), $lte: inSevenDays } })
      .sort('followUpDate')
      .limit(5)
      .select('company role status followUpDate'),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of grouped) byStatus[_id] = count;

  const total = Object.values(byStatus).reduce((a, b) => a + b, 0);
  // Of the applications actually sent, how many got any reply (interview, offer or rejection)?
  const sent = total - byStatus.wishlist;
  const responded = byStatus.interview + byStatus.offer + byStatus.rejected;
  const responseRate = sent > 0 ? Math.round((responded / sent) * 100) : 0;

  res.json({ total, byStatus, responseRate, upcomingFollowUps });
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}
