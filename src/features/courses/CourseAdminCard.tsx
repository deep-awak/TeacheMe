import type { Course } from '../../../../api_teachme/packages/shared/src';
import { CourseAssetUpload } from '@/features/courses/CourseAssets';
import { Card, CardContent, Separator } from '@/components/ui';

export function CourseAdminCard({
  course,
  isSuperadmin,
  uploading,
  onUpload,
}: {
  course: Course;
  isSuperadmin: boolean;
  uploading: boolean;
  onUpload: (courseId: string, file: File) => void;
}) {
  return (
    <Card className="h-full">
      <CardContent className="flex flex-1 flex-col justify-between gap-4">
        <div className="space-y-2">
          <p className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-accent-foreground">
            <span>{course.matiere}</span>
            <span aria-hidden="true">·</span>
            <span>{course.classeNom}</span>
            <span aria-hidden="true">·</span>
            <span>{course.typeRessource ?? 'LECON'}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{course.anneeScolaire}</span>
            {course.isPublic && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-primary">Public</span>
              </>
            )}
          </p>
          {course.chapitre && <p className="text-xs font-semibold text-muted-foreground">{course.chapitre}</p>}
          <h3 className="font-display text-lg font-semibold text-foreground">{course.titre}</h3>
          <p className="text-sm leading-relaxed text-muted-foreground">{course.description}</p>
          {course.assets && course.assets.length > 0 && (
            <p className="text-xs font-medium text-accent-foreground">
              {course.assets.length} média(s) public(s)
            </p>
          )}
          {isSuperadmin && course.isPublic && (
            <CourseAssetUpload courseId={course.id} disabled={uploading} onUpload={onUpload} />
          )}
        </div>
        <div className="space-y-3">
          <Separator />
          <p className="text-xs text-muted-foreground">Proposé par {course.auteurNom}</p>
        </div>
      </CardContent>
    </Card>
  );
}
