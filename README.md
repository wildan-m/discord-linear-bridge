# Discord to Linear Bridge

Convert Discord messages into Linear issues with a right-click context menu command and button confirmation flow.

## Features

- **Context menu command** -- right-click any message and select "Create Issue from Message"
- **Confirmation prompt** with preview before creating the issue
- **Channel-to-team mapping** -- route issues to different Linear teams based on the Discord channel
- **Duplicate detection** -- prevents creating multiple Linear issues from the same message
- **Rich issue descriptions** -- includes message content, author, attachments, and a link back to Discord

## Setup

1. Clone and install dependencies:

```
npm install
```

2. Copy `.env.example` to `.env` and fill in credentials:

```
cp .env.example .env
```

3. Optionally create `channel-map.json` from the example to map channels to Linear teams:

```
cp channel-map.example.json channel-map.json
```

4. Register the context menu command with Discord:

```
npm run register
```

5. Start the bot:

```
npm start        # production (requires npm run build first)
npm run dev       # development with ts-node
```

## Architecture

```
src/
  index.ts              - Entry point, Discord client setup
  config.ts             - Environment and file-based configuration
  types.ts              - Shared TypeScript interfaces
  linear-client.ts      - Linear SDK wrapper
  duplicate-store.ts    - File-backed duplicate detection
  interactions.ts       - Context menu and button handlers
  register-commands.ts  - One-time command registration script
```

## How It Works

1. User right-clicks a Discord message and selects "Create Issue from Message"
2. Bot shows an ephemeral confirmation embed with a preview and Create/Cancel buttons
3. On confirmation, the bot creates a Linear issue with the message content as the description
4. The bot records the message-to-issue mapping to prevent duplicate creation
5. A success embed with a link to the new issue is shown

## Configuration

### Environment Variables

| Variable | Description |
|---|---|
| `DISCORD_BOT_TOKEN` | Discord bot token |
| `DISCORD_CLIENT_ID` | Discord application client ID |
| `LINEAR_API_KEY` | Linear personal or OAuth API key |
| `LINEAR_DEFAULT_TEAM_ID` | Fallback team ID when no channel mapping exists |

### Channel Mapping

Create `channel-map.json` to route specific Discord channels to specific Linear teams and projects. See `channel-map.example.json` for the format. Channels not listed fall back to `LINEAR_DEFAULT_TEAM_ID`.

## License

MIT
