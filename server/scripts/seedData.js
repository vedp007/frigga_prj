import User from '../src/models/User.js';
import Application from '../src/models/Application.js';

export const DEMO_USER = { name: 'Demo User', email: 'demo@applytrack.dev', password: 'demo1234' };

const daysFromNow = (n) => new Date(Date.now() + n * 24 * 60 * 60 * 1000);

/** Idempotent: does nothing if the demo user already exists. */
export async function seedDemoData() {
  if (await User.exists({ email: DEMO_USER.email })) {
    console.log('Demo data already present, skipping seed');
    return;
  }
  const user = await User.create(DEMO_USER);
  const samples = [
    { company: 'Frigga Cloud', role: 'Software Developer Intern', status: 'interview', location: 'Remote', appliedDate: daysFromNow(-6), followUpDate: daysFromNow(2), notes: 'Technical assessment: build a MERN app.' },
    { company: 'Acme Corp', role: 'Frontend Intern', status: 'applied', location: 'Pune', appliedDate: daysFromNow(-3), followUpDate: daysFromNow(4) },
    { company: 'Globex', role: 'Backend Developer Intern', status: 'rejected', location: 'Bengaluru', appliedDate: daysFromNow(-20) },
    { company: 'Initech', role: 'Full Stack Intern', status: 'offer', location: 'Hybrid - Mumbai', salary: '30k / month', appliedDate: daysFromNow(-30) },
    { company: 'Umbrella Labs', role: 'Node.js Intern', status: 'wishlist', jobUrl: 'https://example.com/jobs/123' },
  ];
  // create() one by one so the pre-save hook builds each statusHistory.
  for (const s of samples) await Application.create({ ...s, user: user._id });
  console.log(`Seeded demo user ${DEMO_USER.email} / ${DEMO_USER.password} with ${samples.length} applications`);
}
