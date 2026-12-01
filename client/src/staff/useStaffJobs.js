import { useCallback, useEffect, useState } from 'react';
import { getStaffJobs } from '../api/staff.js';

export function useStaffJobs(date) {
  const [jobs, setJobs] = useState([]);
  const [phase, setPhase] = useState('loading');
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setPhase('loading');
    setError('');
    getStaffJobs(date, controller.signal).then(data => {
      if (!active) return;
      if (!Array.isArray(data.jobs)) throw new Error('Dữ liệu công việc chưa hợp lệ. Vui lòng thử lại.');
      setJobs(data.jobs);
      setPhase('ready');
    }).catch(reason => {
      if (!active || reason.name === 'AbortError') return;
      setError(reason.message || 'Không thể kết nối để tải công việc.');
      setPhase('error');
    });
    return () => { active = false; controller.abort(); };
  }, [date, revision]);
  const reload = useCallback(() => {
    setPhase('loading');
    setRevision(value => value + 1);
  }, []);
  const replaceJob = useCallback(updated => setJobs(current => current.map(job => job.id === updated.id ? updated : job)), []);
  return { jobs, phase, error, reload, replaceJob };
}
