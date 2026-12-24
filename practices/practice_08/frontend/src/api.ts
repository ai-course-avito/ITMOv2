import type {
  CreateIssueRequest,
  CreateIssueResponse,
  IssueItem,
  ListIssuesResponse,
} from './types';

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = null;
    }
  }
  if (!res.ok) {
    const serverMessage =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `Ошибка сервера (HTTP ${res.status})`;
    throw new Error(serverMessage);
  }
  if (!data || typeof data !== 'object') {
    throw new Error('Некорректный формат ответа от сервера');
  }
  return data as T;
}

export async function fetchIssues(): Promise<IssueItem[]> {
  const res = await fetch('/api/issues', {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  const data = await parseJsonOrThrow<ListIssuesResponse>(res);
  return Array.isArray(data.items) ? data.items : [];
}

export async function submitIssue(payload: CreateIssueRequest): Promise<IssueItem> {
  const res = await fetch('/api/triage', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonOrThrow<CreateIssueResponse>(res);
  if (!data.issue) {
    throw new Error('Сервер не вернул данные созданного Issue');
  }
  return data.issue;
}
