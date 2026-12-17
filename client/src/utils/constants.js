export const STATUSES = ['wishlist', 'applied', 'interview', 'offer', 'rejected'];

export const STATUS_LABELS = {
  wishlist: 'Wishlist',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
};

export const SORT_OPTIONS = [
  { value: '-updatedAt', label: 'Recently updated' },
  { value: '-appliedDate', label: 'Applied date (newest)' },
  { value: 'appliedDate', label: 'Applied date (oldest)' },
  { value: 'company', label: 'Company (A-Z)' },
];
