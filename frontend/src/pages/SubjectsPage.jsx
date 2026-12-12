import { BookMarked, Loader2, Plus, Search, X } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { DeleteSubjectModal } from '../components/subjects/DeleteSubjectModal';
import { SubjectCard } from '../components/subjects/SubjectCard';
import { SubjectFormModal } from '../components/subjects/SubjectFormModal';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import subjectService from '../services/subjectService';

export function SubjectsPage() {
  const [subjects, setSubjects] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formModalState, setFormModalState] = useState({
    open: false,
    subject: null,
  });
  const [deletingSubject, setDeletingSubject] = useState(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadSubjects = useCallback((query, showLoading = true) => {
    if (showLoading) {
      setLoading(true);
    }
    setError('');
    return subjectService
      .getSubjects(query)
      .then((res) => {
        setSubjects(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err) => {
        setError(err.message || 'Unable to load subjects.');
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let active = true;

    subjectService
      .getSubjects(debouncedSearch)
      .then((res) => {
        if (active) {
          setSubjects(Array.isArray(res.data) ? res.data : []);
          setError('');
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load subjects.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch]);

  const handleSaveSubject = async (payload) => {
    if (formModalState.subject) {
      await subjectService.updateSubject(formModalState.subject.id, payload);
    } else {
      await subjectService.createSubject(payload);
    }
    await loadSubjects(debouncedSearch, false);
  };

  const handleDeleteSubject = async (subject) => {
    await subjectService.deleteSubject(subject.id);
    await loadSubjects(debouncedSearch, false);
  };

  return (
    <div className="space-y-6">
      {/* Toolbar: Search + Add button */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by subject name or code..."
            aria-label="Search subjects"
            className="block w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Clear search"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <Button
          onClick={() => setFormModalState({ open: true, subject: null })}
          className="shrink-0"
        >
          <Plus className="h-4 w-4" />
          Add Subject
        </Button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <span>{error}</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => loadSubjects(debouncedSearch)}
          >
            Retry
          </Button>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white py-16">
          <div className="flex items-center gap-2.5 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
            <span>Loading subjects...</span>
          </div>
        </div>
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={BookMarked}
          title={
            debouncedSearch
              ? 'No subjects match your search'
              : 'No subjects created yet'
          }
          description={
            debouncedSearch
              ? `No subjects matched "${debouncedSearch}". Try a different name or subject code.`
              : 'Add your first course or subject to organize study notes, tasks, and AI tutoring.'
          }
          action={
            debouncedSearch ? (
              <Button variant="secondary" size="sm" onClick={() => setSearchInput('')}>
                Clear Search
              </Button>
            ) : (
              <Button
                size="sm"
                onClick={() => setFormModalState({ open: true, subject: null })}
              >
                <Plus className="h-4 w-4" />
                Add Your First Subject
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {subjects.map((subject) => (
            <SubjectCard
              key={subject.id}
              subject={subject}
              onEdit={(item) => setFormModalState({ open: true, subject: item })}
              onDelete={(item) => setDeletingSubject(item)}
            />
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      {formModalState.open && (
        <SubjectFormModal
          initialSubject={formModalState.subject}
          onClose={() => setFormModalState({ open: false, subject: null })}
          onSubmit={handleSaveSubject}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingSubject && (
        <DeleteSubjectModal
          subject={deletingSubject}
          onClose={() => setDeletingSubject(null)}
          onConfirm={handleDeleteSubject}
        />
      )}
    </div>
  );
}
