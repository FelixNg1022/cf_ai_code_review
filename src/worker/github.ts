import type { GitHubPR, Env, UserPullRequest, UserPullRequestsResponse, PostCommentResponse } from './types';

interface GitHubPRResponse {
  title: string;
  user: { login: string };
  base: { ref: string };
  head: { ref: string };
  html_url: string;
  number: number;
  state: string;
  additions: number;
  deletions: number;
  changed_files: number;
}

// Parse GitHub PR URL
export function parsePRUrl(url: string): { owner: string; repo: string; prNumber: number } | null {
  // Match formats:
  // https://github.com/owner/repo/pull/123
  // https://www.github.com/owner/repo/pull/123
  const match = url.match(/github\.com\/([^/]+)\/([^/]+)\/pull\/(\d+)/);
  if (!match) return null;

  return {
    owner: match[1],
    repo: match[2],
    prNumber: parseInt(match[3], 10),
  };
}

// Fetch PR info from GitHub API
export async function fetchPRInfo(
  owner: string,
  repo: string,
  prNumber: number,
  token?: string
): Promise<GitHubPR> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'AI-Code-Review-Assistant',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
    { headers }
  );

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Pull request not found. Make sure the repository is public or provide a valid token.');
    }
    if (response.status === 403) {
      throw new Error('Rate limit exceeded or access denied. Try again later or provide a GitHub token.');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const data = await response.json() as GitHubPRResponse;

  return {
    title: data.title,
    author: data.user.login,
    baseBranch: data.base.ref,
    headBranch: data.head.ref,
    url: data.html_url,
    number: data.number,
    state: data.state,
    additions: data.additions,
    deletions: data.deletions,
    changedFiles: data.changed_files,
  };
}

// Fetch PR diff from GitHub API
export async function fetchPRDiff(
  owner: string,
  repo: string,
  prNumber: number,
  token?: string
): Promise<string> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3.diff',
    'User-Agent': 'AI-Code-Review-Assistant',
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/pulls/${prNumber}`,
    { headers }
  );

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('Pull request not found. Make sure the repository is public or provide a valid token.');
    }
    if (response.status === 403) {
      throw new Error('Rate limit exceeded or access denied. Try again later or provide a GitHub token.');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  const diff = await response.text();

  if (!diff || diff.length === 0) {
    throw new Error('No diff content found for this pull request.');
  }

  return diff;
}

// Combined function to fetch both PR info and diff
export async function fetchPRData(
  prUrl: string,
  env: Env,
  userToken?: string
): Promise<{ prInfo: GitHubPR; diff: string }> {
  const parsed = parsePRUrl(prUrl);
  if (!parsed) {
    throw new Error('Invalid GitHub PR URL. Expected format: https://github.com/owner/repo/pull/123');
  }

  const { owner, repo, prNumber } = parsed;
  // Prioritize user token for private repo access
  const token = userToken || env.GITHUB_TOKEN;

  // Fetch PR info and diff in parallel
  const [prInfo, diff] = await Promise.all([
    fetchPRInfo(owner, repo, prNumber, token),
    fetchPRDiff(owner, repo, prNumber, token),
  ]);

  return { prInfo, diff };
}

// Fetch user's open pull requests using GitHub Search API
export async function fetchUserOpenPRs(
  token: string,
  page: number = 1,
  perPage: number = 30
): Promise<UserPullRequestsResponse> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'AI-Code-Review-Assistant',
    Authorization: `Bearer ${token}`,
  };

  // Search for open PRs authored by the authenticated user
  const searchQuery = encodeURIComponent('is:pr is:open author:@me');
  const response = await fetch(
    `https://api.github.com/search/issues?q=${searchQuery}&sort=updated&order=desc&page=${page}&per_page=${perPage}`,
    { headers }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('GitHub authentication failed. Please sign in again.');
    }
    if (response.status === 403) {
      throw new Error('Rate limit exceeded or access denied.');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  interface GitHubSearchItem {
    id: number;
    number: number;
    title: string;
    html_url: string;
    repository_url: string;
    created_at: string;
    updated_at: string;
    pull_request?: {
      url: string;
      html_url: string;
    };
  }

  interface GitHubSearchResponse {
    total_count: number;
    items: GitHubSearchItem[];
  }

  const data = await response.json() as GitHubSearchResponse;

  // Fetch repository details for each PR to get private status
  const pulls: UserPullRequest[] = await Promise.all(
    data.items.map(async (item) => {
      // Extract owner/repo from repository_url
      const repoMatch = item.repository_url.match(/repos\/([^/]+\/[^/]+)$/);
      const fullName = repoMatch ? repoMatch[1] : '';

      // Fetch repo details to get private status
      let isPrivate = false;
      let headRef = '';
      let baseRef = '';

      try {
        // Fetch PR details to get branch info and private status
        if (item.pull_request?.url) {
          const prResponse = await fetch(item.pull_request.url, { headers });
          if (prResponse.ok) {
            const prData = await prResponse.json() as {
              head: { ref: string };
              base: { ref: string; repo: { private: boolean } };
            };
            headRef = prData.head.ref;
            baseRef = prData.base.ref;
            isPrivate = prData.base.repo.private;
          }
        }
      } catch {
        // Silently continue if we can't fetch details
      }

      return {
        id: item.id,
        number: item.number,
        title: item.title,
        html_url: item.html_url,
        repository: {
          full_name: fullName,
          private: isPrivate,
        },
        head: { ref: headRef },
        base: { ref: baseRef },
        created_at: item.created_at,
        updated_at: item.updated_at,
      };
    })
  );

  return {
    pulls,
    totalCount: data.total_count,
  };
}

// Post a comment to a GitHub PR
export async function postPRComment(
  owner: string,
  repo: string,
  prNumber: number,
  comment: string,
  token: string
): Promise<PostCommentResponse> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'AI-Code-Review-Assistant',
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
  };

  // Use the Issues API to post a comment (works for PRs)
  const response = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/issues/${prNumber}/comments`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ body: comment }),
    }
  );

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('GitHub authentication failed. Please sign in again.');
    }
    if (response.status === 403) {
      throw new Error('You do not have permission to comment on this pull request.');
    }
    if (response.status === 404) {
      throw new Error('Pull request not found or you do not have access.');
    }
    throw new Error(`GitHub API error: ${response.status}`);
  }

  interface GitHubCommentResponse {
    id: number;
    html_url: string;
  }

  const data = await response.json() as GitHubCommentResponse;

  return {
    success: true,
    commentUrl: data.html_url,
    commentId: data.id,
  };
}
