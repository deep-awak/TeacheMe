import type { FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { SchoolClass } from '../../../../api_teachme/packages/shared/src';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Separator } from '@/components/ui';

export function AdminClassesPanel({
  classes,
  name,
  level,
  onNameChange,
  onLevelChange,
  onSubmit,
}: {
  classes: SchoolClass[];
  name: string;
  level: string;
  onNameChange: (value: string) => void;
  onLevelChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-display font-semibold">
          Classes scolaires configurées ({classes.length})
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
          {classes.map((schoolClass) => (
            <div
              key={schoolClass.id}
              className="rounded-xl border border-border bg-background/70 px-3.5 py-2"
            >
              <strong className="text-foreground">{schoolClass.nom}</strong> · {schoolClass.niveau}
            </div>
          ))}
        </div>
        <Separator />
        <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
          <Input
            required
            value={name}
            onChange={(event) => onNameChange(event.target.value)}
            placeholder="Nom de classe (ex: Seconde A)"
            className="flex-1"
          />
          <Input
            required
            value={level}
            onChange={(event) => onLevelChange(event.target.value)}
            placeholder="Niveau (ex: Lycée)"
            className="flex-1"
          />
          <Button type="submit">
            <Plus className="h-4 w-4" />
            <span>Ajouter la classe</span>
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
