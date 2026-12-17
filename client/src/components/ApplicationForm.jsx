import { useState } from 'react';
import FormField from './FormField';
import Alert from './Alert';
import { STATUSES, STATUS_LABELS } from '../utils/constants';
import { toDateInput } from '../utils/format';

const EMPTY = {
  company: '',
  role: '',
  status: 'applied',
  location: '',
  jobUrl: '',
  salary: '',
  appliedDate: toDateInput(new Date()),
  followUpDate: '',
  notes: '',
};

function toFormValues(app) {
  if (!app) return EMPTY;
  return {
    ...EMPTY,
    ...Object.fromEntries(Object.keys(EMPTY).map((k) => [k, app[k] ?? ''])),
    appliedDate: toDateInput(app.appliedDate),
    followUpDate: toDateInput(app.followUpDate),
  };
}

/** Client-side checks mirror the server's rules so users get instant feedback; the server still validates. */
function validate(values) {
  const errors = {};
  if (!values.company.trim()) errors.company = 'Company is required';
  if (!values.role.trim()) errors.role = 'Role is required';
  if (values.jobUrl && !/^https?:\/\/\S+$/i.test(values.jobUrl.trim())) {
    errors.jobUrl = 'Job URL must start with http:// or https://';
  }
  if (values.appliedDate && values.followUpDate && values.followUpDate < values.appliedDate) {
    errors.followUpDate = 'Follow-up date cannot be before the applied date';
  }
  if (values.notes.length > 2000) errors.notes = 'Notes must be at most 2000 characters';
  return errors;
}

export default function ApplicationForm({ initial, onSubmit, submitLabel = 'Save' }) {
  const [values, setValues] = useState(() => toFormValues(initial));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
    if (errors[name]) setErrors((errs) => ({ ...errs, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const clientErrors = validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length) return;

    setSubmitting(true);
    setFormError('');
    try {
      await onSubmit(values);
    } catch (err) {
      setErrors(err.fieldErrors ?? {});
      setFormError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <Alert>{formError}</Alert>
      <div className="grid-2">
        <FormField label="Company *" name="company" value={values.company} onChange={handleChange} error={errors.company} maxLength={100} autoFocus />
        <FormField label="Role *" name="role" value={values.role} onChange={handleChange} error={errors.role} maxLength={100} />
        <FormField label="Status" name="status" as="select" value={values.status} onChange={handleChange} error={errors.status}>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </FormField>
        <FormField label="Location" name="location" value={values.location} onChange={handleChange} error={errors.location} placeholder="Remote, Pune, ..." maxLength={100} />
        <FormField label="Applied date" name="appliedDate" type="date" value={values.appliedDate} onChange={handleChange} error={errors.appliedDate} />
        <FormField label="Follow-up date" name="followUpDate" type="date" value={values.followUpDate} onChange={handleChange} error={errors.followUpDate} />
        <FormField label="Job posting URL" name="jobUrl" type="url" value={values.jobUrl} onChange={handleChange} error={errors.jobUrl} placeholder="https://..." />
        <FormField label="Salary / stipend" name="salary" value={values.salary} onChange={handleChange} error={errors.salary} maxLength={50} />
      </div>
      <FormField label={`Notes (${values.notes.length}/2000)`} name="notes" as="textarea" rows={5} value={values.notes} onChange={handleChange} error={errors.notes} />
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
