import { useI18n } from '../i18n/I18nContext';
import { CheckCircleIcon } from './ui/Icons';

interface StepIndicatorProps {
  currentStep: 1 | 2 | 3 | 4;
}

/**
 * Lightweight orientation bar showing devotees where they are in the booking flow.
 * `currentStep === 4` indicates all 3 steps are complete.
 */
export function StepIndicator({ currentStep }: StepIndicatorProps) {
  const { t } = useI18n();

  const steps = [
    { number: 1, label: t.stepChooseStay },
    { number: 2, label: t.stepPickRoom },
    { number: 3, label: t.stepEnterDetails },
  ] as const;

  return (
    <ol
      aria-label={t.bookingStepsLabel}
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-sandal-200 bg-white/90 px-4 py-3 text-xs shadow-sm sm:gap-4 sm:text-sm"
    >
      {steps.map((step, index) => {
        const isDone = currentStep > step.number;
        const isActive = currentStep === step.number;

        return (
          <li key={step.number} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                isDone
                  ? 'bg-emerald-700 text-white'
                  : isActive
                    ? 'bg-maroon-700 text-white'
                    : 'bg-sandal-200 text-stone-700'
              }`}
            >
              {isDone ? <CheckCircleIcon className="h-4 w-4" /> : step.number}
            </span>
            <span
              aria-current={isActive ? 'step' : undefined}
              className={
                isActive
                  ? 'font-bold text-maroon-900'
                  : isDone
                    ? 'font-semibold text-emerald-900'
                    : 'font-medium text-stone-600'
              }
            >
              {step.label}
            </span>
            {index < steps.length - 1 ? (
              <span aria-hidden="true" className="hidden text-stone-400 sm:inline">
                →
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
