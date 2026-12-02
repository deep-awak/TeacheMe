import { useEffect } from 'react';
import { applyDocumentSeo, type SeoMetadata } from '@/lib/seo';

export function useDocumentSeo(metadata: SeoMetadata) {
  useEffect(() => {
    applyDocumentSeo(metadata);
  }, [metadata.title, metadata.description, metadata.canonicalPath]);
}
