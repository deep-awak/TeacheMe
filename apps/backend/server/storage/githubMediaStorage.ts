import crypto from 'node:crypto';
import { ServiceUnavailableError } from '../errors.js';

export type GitHubMediaConfig = {
  owner: string;
  repo: string;
  branch: string;
  token: string;
};

export type PublicMediaFolder = 'images' | 'videos' | 'pdf';

export type PublicMediaStorage = {
  put: (
    buffer: Buffer,
    folder: PublicMediaFolder,
    extension: string,
  ) => Promise<{ path: string; url: string }>;
};

export function createGitHubMediaStorage(config: GitHubMediaConfig): PublicMediaStorage {
  return {
    async put(buffer, folder, extension) {
      const cleanExtension = extension.startsWith('.') ? extension : `.${extension}`;
      const filePath = `teachme/${folder}/${crypto.randomUUID()}${cleanExtension}`;
      const encodedPath = filePath.split('/').map(encodeURIComponent).join('/');
      const endpoint = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${encodedPath}`;
      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          Accept: 'application/vnd.github+json',
          Authorization: `Bearer ${config.token}`,
          'X-GitHub-Api-Version': '2022-11-28',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: `Add public TeachMe ${folder} asset`,
          content: buffer.toString('base64'),
          branch: config.branch,
        }),
      });

      if (!response.ok) {
        throw new ServiceUnavailableError(
          `GitHub a refusé le média (HTTP ${response.status}). Vérifiez le dépôt, la branche et les droits du token.`,
        );
      }

      const branch = config.branch.split('/').map(encodeURIComponent).join('/');
      const rawPath = filePath.split('/').map(encodeURIComponent).join('/');
      return {
        path: filePath,
        url: `https://raw.githubusercontent.com/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/${branch}/${rawPath}`,
      };
    },
  };
}
