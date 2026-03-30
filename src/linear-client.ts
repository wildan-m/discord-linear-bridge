import { LinearClient, Issue } from "@linear/sdk";

export interface CreateIssueParams {
  teamId: string;
  title: string;
  description: string;
  projectId?: string;
  labelIds?: string[];
}

export interface CreatedIssue {
  id: string;
  identifier: string;
  url: string;
  title: string;
}

/**
 * Thin wrapper around the Linear SDK that exposes only the operations
 * this bridge needs. Makes it straightforward to swap or mock.
 */
export class LinearService {
  private client: LinearClient;

  constructor(apiKey: string) {
    this.client = new LinearClient({ apiKey });
  }

  /** Create a new issue and return its essential fields. */
  async createIssue(params: CreateIssueParams): Promise<CreatedIssue> {
    const result = await this.client.createIssue({
      teamId: params.teamId,
      title: params.title,
      description: params.description,
      projectId: params.projectId,
      labelIds: params.labelIds,
    });

    const issue: Issue | undefined = await result.issue;
    if (!issue) {
      throw new Error("Linear createIssue succeeded but returned no issue");
    }

    return {
      id: issue.id,
      identifier: issue.identifier,
      url: issue.url,
      title: issue.title,
    };
  }

  /** Verify the API key is valid by fetching the authenticated user. */
  async verifyConnection(): Promise<string> {
    const viewer = await this.client.viewer;
    return viewer.name ?? viewer.email ?? "unknown";
  }
}
