import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';

export function ModulePlaceholderPage({ title, description, icon }) {
  return (
    <Card>
      <CardHeader
        title={title}
        description="Module shell configured with React Router and Tailwind CSS."
      />
      <CardContent>
        <EmptyState
          icon={icon}
          title={`${title} is ready for Phase 4+`}
          description={description}
          action={
            <Link to="/">
              <Button variant="secondary" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Dashboard
              </Button>
            </Link>
          }
        />
      </CardContent>
    </Card>
  );
}

