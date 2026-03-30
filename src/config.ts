import * as fs from "fs";
import * as path from "path";
import { AppConfig, ChannelMapping } from "./types";
import { Snowflake } from "discord.js";

/**
 * Load channel mappings from an optional JSON file.
 *
 * Expected format:
 * {
 *   "<discord_channel_id>": {
 *     "linearTeamId": "...",
 *     "linearProjectId": "...",   // optional
 *     "labelIds": ["..."]          // optional
 *   }
 * }
 */
function loadChannelMappings(): Map<Snowflake, ChannelMapping> {
  const mappings = new Map<Snowflake, ChannelMapping>();
  const filePath = path.resolve(process.cwd(), "channel-map.json");

  if (!fs.existsSync(filePath)) {
    return mappings;
  }

  try {
    const raw = JSON.parse(fs.readFileSync(filePath, "utf-8"));
    for (const [channelId, mapping] of Object.entries(raw)) {
      mappings.set(channelId, mapping as ChannelMapping);
    }
  } catch (err) {
    console.warn("Failed to parse channel-map.json, using defaults:", err);
  }

  return mappings;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/** Build the application config from environment variables and config files. */
export function loadConfig(): AppConfig {
  return {
    discord: {
      token: requireEnv("DISCORD_BOT_TOKEN"),
      clientId: requireEnv("DISCORD_CLIENT_ID"),
    },
    linear: {
      apiKey: requireEnv("LINEAR_API_KEY"),
      defaultTeamId: requireEnv("LINEAR_DEFAULT_TEAM_ID"),
    },
    channelMappings: loadChannelMappings(),
  };
}
