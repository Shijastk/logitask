// Shared transport types that mirror the backend envelopes. Domain types live
// in their entity slices; these describe only the cross-cutting API shapes.

export interface PageMetadata {
  page: number;
  page_size: number;
  total: number;
  pages: number;
}

/** Envelope returned by every list endpoint. */
export interface Page<T> {
  items: T[];
  pagination: PageMetadata;
}

/** RFC 9457 problem-details body returned by the backend's error handlers. */
export interface ProblemDetail {
  type: string;
  title: string;
  status: number;
  detail: string;
  instance?: string | null;
  errors?: Array<Record<string, unknown>> | null;
}

/** Normalized error surfaced by the axios interceptor to the UI/query layer. */
export class ApiError extends Error {
  readonly status: number;
  readonly title: string;
  readonly detail: string;
  readonly problem?: ProblemDetail;

  constructor(params: {
    status: number;
    title: string;
    detail: string;
    problem?: ProblemDetail;
  }) {
    super(params.detail || params.title);
    this.name = "ApiError";
    this.status = params.status;
    this.title = params.title;
    this.detail = params.detail;
    this.problem = params.problem;
  }
}
