import { useCallback, useEffect, useState } from 'react';
import { getFieldErrorEntries, normalizeErrorFields } from '../api/client.js';
import { getStaffJobs } from '../api/staff.js';

function toLoadError(reason) {
  const status = Number.isInteger(reason?.status) ? reason.status : null;
  const fields = normalizeErrorFields(reason?.fields);
  const baseMessage =
    status !== null
      ? reason.message
      : reason instanceof TypeError
        ? 'Không thể kết nối để tải công việc. Kiểm tra mạng rồi thử lại.'
        : reason?.message || 'Không thể tải công việc. Vui lòng thử lại.';
  const extraFields = getFieldErrorEntries(fields)
    .filter(([field, msg]) => field !== 'date' && !baseMessage.includes(msg))
    .map(([, msg]) => msg);
  const message = [baseMessage, ...extraFields].filter(Boolean).join(' ');

  return { status, message, fields, code: reason?.code || 'INTERNAL_ERROR' };
}

export function useStaffJobs(date) {
  const [jobs, setJobs] = useState([]);
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setPhase('loading');
    setError(null);
    getStaffJobs(date, controller.signal)
      .then((data) => {
        if (!active) return;
        if (!Array.isArray(data.jobs))
          throw new Error('Dữ liệu công việc chưa hợp lệ. Vui lòng thử lại.');
        setJobs(data.jobs);
        setPhase('ready');
      })
      .catch((reason) => {
        if (!active || reason.name === 'AbortError') return;
        setError(toLoadError(reason));
        setPhase('error');
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [date, revision]);
  const reload = useCallback(() => {
    setPhase('loading');
    setRevision((value) => value + 1);
  }, []);
  const replaceJob = useCallback(
    (updated) =>
      setJobs((current) => current.map((job) => (job.id === updated.id ? updated : job))),
    [],
  );
  return { jobs, phase, error, reload, replaceJob };
}
