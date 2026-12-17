import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationsApi } from '../api/applications';
import ApplicationForm from '../components/ApplicationForm';
import Spinner from '../components/Spinner';
import Alert from '../components/Alert';

/** Used for both /applications/new and /applications/:id/edit. */
export default function ApplicationFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [initial, setInitial] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEdit) return;
    applicationsApi
      .get(id)
      .then(({ application }) => setInitial(application))
      .catch((err) => setError(err.message));
  }, [id, isEdit]);

  const handleSubmit = async (values) => {
    const { application } = isEdit
      ? await applicationsApi.update(id, values)
      : await applicationsApi.create(values);
    navigate(`/applications/${application._id}`);
  };

  if (error) return <Alert>{error}</Alert>;
  if (isEdit && !initial) return <Spinner />;

  return (
    <div className="stack narrow">
      <Link to={isEdit ? `/applications/${id}` : '/applications'} className="muted">
        &larr; Cancel
      </Link>
      <h1>{isEdit ? `Edit ${initial.company}` : 'New application'}</h1>
      <ApplicationForm initial={initial} onSubmit={handleSubmit} submitLabel={isEdit ? 'Save changes' : 'Add application'} />
    </div>
  );
}
