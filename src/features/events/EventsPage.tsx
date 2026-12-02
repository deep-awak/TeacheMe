import { useState, type FormEvent } from 'react';
import {
  CreateEventProposalSchema,
  type CreateEventProposalInput,
} from '../../../../api_teachme/packages/shared/src';
import { EventHero, EventFormatCards } from '@/features/events/EventIntroSections';
import { EventProposalForm } from '@/features/events/EventProposalForm';

type EventsPageProps = {
  onNavigateHome: () => void;
  onSubmitProposal: (input: CreateEventProposalInput) => Promise<void>;
};

const emptyProposal: CreateEventProposalInput = {
  nomComplet: '',
  email: '',
  organisation: '',
  titre: '',
  type: 'SALON_ETUDIANT',
  format: 'EN_LIGNE',
  lieu: '',
  periodeSouhaitee: '',
  description: '',
  engagementBenevole: false,
  consentementCoordonnees: false,
};

export function EventsPage({ onNavigateHome, onSubmitProposal }: EventsPageProps) {
  const [form, setForm] = useState<CreateEventProposalInput>(emptyProposal);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const updateField = <K extends keyof CreateEventProposalInput>(
    key: K,
    value: CreateEventProposalInput[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
    setSubmitted(false);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const parsed = CreateEventProposalSchema.safeParse(form);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Veuillez vérifier les informations saisies.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitProposal(parsed.data);
      setForm(emptyProposal);
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'La demande n’a pas pu être envoyée.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main>
      <EventHero onNavigateHome={onNavigateHome} />
      <EventFormatCards />
      <EventProposalForm
        form={form}
        error={error}
        submitted={submitted}
        submitting={submitting}
        onUpdateField={updateField}
        onSubmit={handleSubmit}
      />
    </main>
  );
}
