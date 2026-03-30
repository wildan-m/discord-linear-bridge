import { Snowflake } from "discord.js";

/** Maps a Discord channel to a Linear team and optional project. */
export interface ChannelMapping {
  linearTeamId: string;
  linearProjectId?: string;
  labelIds?: string[];
}

/** Application configuration loaded from environment and channel-map.json. */
export interface AppConfig {
  discord: {
    token: string;
    clientId: string;
  };
  linear: {
    apiKey: string;
    defaultTeamId: string;
  };
  channelMappings: Map<Snowflake, ChannelMapping>;
}

/** Persisted record that a Linear issue was already created for a Discord message. */
export interface CreatedIssueRecord {
  messageId: Snowflake;
  channelId: Snowflake;
  issueId: string;
  issueIdentifier: string;
  issueUrl: string;
  createdAt: string;
}

/** Metadata embedded in a Discord button custom ID. */
export interface ButtonPayload {
  action: "confirm_create" | "cancel_create";
  messageId: Snowflake;
  channelId: Snowflake;
}
