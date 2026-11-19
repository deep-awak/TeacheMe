import type { Course } from '@teachme/shared';
import { CourseAssetUpload } from '@/features/courses/CourseAssets';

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
    <article className="bg-white rounded-2xl border border-[#E7E3DD] p-6 flex flex-col justify-between gap-4">
      <div className="space-y-2">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#A82E0E]">
          <span>{course.matiere} · {course.classeNom}</span>
          <span className="rounded-full bg-[#FDF2EE] px-2 py-0.5">{course.typeRessource ?? 'LECON'}</span>
          <span className="rounded-full bg-[#F3F1ED] px-2 py-0.5">{course.anneeScolaire}</span>
          {course.isPublic && <span className="ml-2 rounded-full bg-[#FDF2EE] px-2 py-0.5 text-[#A82E0E]">Public</span>}
        </p>
        {course.chapitre && <p className="text-xs font-semibold text-[#788296]">{course.chapitre}</p>}
        <h3 className="font-display font-semibold text-lg text-[#1E2430]">{course.titre}</h3>
        <p className="text-sm text-[#525C6E] leading-relaxed">{course.description}</p>
        {course.assets && course.assets.length > 0 && (
          <p className="text-xs font-medium text-[#A82E0E]">{course.assets.length} média(s) public(s)</p>
        )}
        {isSuperadmin && course.isPublic && (
          <CourseAssetUpload courseId={course.id} disabled={uploading} onUpload={onUpload} />
        )}
      </div>
      <p className="text-xs text-[#788296] pt-3 border-t border-[#E7E3DD]">
        Proposé par {course.auteurNom}
      </p>
    </article>
  );
}
