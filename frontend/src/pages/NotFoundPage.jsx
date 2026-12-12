import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';

export function NotFoundPage() {
  return (
    <div className="py-12">
      <EmptyState
        icon={FileQuestion}
        title="Page not found"
        description="The page you requested does not exist in StudyMate AI."
        action={
          <Link to="/">
            <Button size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Return to Dashboard
            </Button>
          </Link>
        }
      />
    </div>
  );
}

