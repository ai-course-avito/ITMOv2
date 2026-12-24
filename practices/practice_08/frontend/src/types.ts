export type IssueType = 'bug' | 'feature' | 'task' | 'needs-triage';

export interface IssueItem {
  number: number;
  title: string;
  body: string;
  state: 'open' | 'closed' | string;
  type: IssueType;
  confidence?: number;
  needsTriage?: boolean;
  labels: string[];
  author: string;
  url: string;
  createdAt: string;
}

export interface CreateIssueRequest {
  title: string;
  body: string;
}

export interface CreateIssueResponse {
  issue: IssueItem;
}

export interface ListIssuesResponse {
  items: IssueItem[];
}
