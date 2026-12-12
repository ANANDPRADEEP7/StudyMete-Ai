import { BrainCircuit, Sparkles } from 'lucide-react';
import { Card, CardContent } from '../ui/Card';

const STEPS = [
  'Analyzing topics and exam countdown',
  'Distributing hours by preparation level',
  'Scheduling study, practice, revision & breaks',
  'Validating every session against your exam date',
];

export function AiGeneratingState({ subjectName }) {
  return (
    <Card className="overflow-hidden border-indigo-200 bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/70">
      <CardContent className="flex flex-col items-center py-12 text-center">
        <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-500/25">
          <BrainCircuit className="h-8 w-8 animate-pulse" />
          <Sparkles className="absolute -right-2 -top-2 h-5 w-5 animate-bounce text-amber-400" />
        </div>

        <h3 className="mt-5 text-base font-bold text-slate-900">
          Crafting your personalized {subjectName || 'study'} plan...
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          StudyMate AI is querying the server-side AI engine and validating structured
          schedules. This may take a few seconds.
        </p>

        <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
          {STEPS.map((step, index) => (
            <div
              key={step}
              className="flex items-center gap-2 rounded-lg border border-indigo-100 bg-white/90 px-3 py-2 text-left text-xs text-slate-700"
            >
              <span className="h-2 w-2 shrink-0 animate-ping rounded-full bg-indigo-500" />
              <span>
                {index + 1}. {step}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
