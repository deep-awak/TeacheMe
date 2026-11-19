import { Button } from '@/components/ui/button';

type LoadMoreButtonProps = {
  hasNextPage?: boolean;
  isFetching?: boolean;
  onLoadMore: () => void;
  label?: string;
};

export function LoadMoreButton({
  hasNextPage,
  isFetching = false,
  onLoadMore,
  label = 'Charger plus',
}: LoadMoreButtonProps) {
  if (!hasNextPage) return null;
  return (
    <div className="flex justify-center pt-2">
      <Button
        type="button"
        variant="outline"
        disabled={isFetching}
        onClick={onLoadMore}
      >
        {isFetching ? 'Chargement…' : label}
      </Button>
    </div>
  );
}
