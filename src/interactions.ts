import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageContextMenuCommandInteraction,
  ButtonInteraction,
  Message,
} from "discord.js";
import { AppConfig, ButtonPayload, ChannelMapping } from "./types";
import { LinearService, CreatedIssue } from "./linear-client";
import { DuplicateStore } from "./duplicate-store";

/** Maximum characters to include from the Discord message in the issue body. */
const MAX_DESCRIPTION_LENGTH = 4000;

/** Encode a button payload into a custom ID string. */
function encodeButtonId(payload: ButtonPayload): string {
  return `${payload.action}:${payload.channelId}:${payload.messageId}`;
}

/** Decode a custom ID string back into a button payload. */
export function decodeButtonId(customId: string): ButtonPayload | null {
  const parts = customId.split(":");
  if (parts.length !== 3) return null;

  const [action, channelId, messageId] = parts;
  if (action !== "confirm_create" && action !== "cancel_create") return null;

  return { action, channelId, messageId };
}

/** Resolve the Linear team (and optional project/labels) for a channel. */
function resolveMapping(
  channelId: string,
  config: AppConfig
): ChannelMapping {
  return (
    config.channelMappings.get(channelId) ?? {
      linearTeamId: config.linear.defaultTeamId,
    }
  );
}

/** Truncate text to a maximum length, appending an ellipsis if needed. */
function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, max - 3) + "...";
}

/** Build a Markdown description for the Linear issue from a Discord message. */
function buildDescription(message: Message): string {
  const lines: string[] = [];

  lines.push(`> From Discord — #${(message.channel as any).name ?? "unknown"}`);
  lines.push(`> Author: ${message.author.tag}`);
  lines.push(`> [Jump to message](${message.url})`);
  lines.push("");
  lines.push(message.content || "(no text content)");

  if (message.attachments.size > 0) {
    lines.push("");
    lines.push("**Attachments:**");
    for (const [, attachment] of message.attachments) {
      lines.push(`- [${attachment.name}](${attachment.url})`);
    }
  }

  return truncate(lines.join("\n"), MAX_DESCRIPTION_LENGTH);
}

/**
 * Handle the "Create Issue from Message" context menu command.
 * Shows a confirmation prompt with buttons before actually creating anything.
 */
export async function handleContextMenu(
  interaction: MessageContextMenuCommandInteraction,
  config: AppConfig,
  store: DuplicateStore
): Promise<void> {
  const message = interaction.targetMessage;

  // Duplicate check
  const existing = store.get(message.id);
  if (existing) {
    const embed = new EmbedBuilder()
      .setColor(0xfbbf24)
      .setTitle("Issue Already Exists")
      .setDescription(
        `This message was already linked to [${existing.issueIdentifier}](${existing.issueUrl}).`
      );

    await interaction.reply({ embeds: [embed], ephemeral: true });
    return;
  }

  const mapping = resolveMapping(interaction.channelId, config);
  const preview = truncate(message.content || "(no text)", 100);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle("Create Linear Issue?")
    .setDescription(`**Message preview:**\n${preview}`)
    .addFields(
      { name: "Author", value: message.author.tag, inline: true },
      { name: "Team ID", value: mapping.linearTeamId, inline: true }
    );

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(
        encodeButtonId({
          action: "confirm_create",
          channelId: interaction.channelId,
          messageId: message.id,
        })
      )
      .setLabel("Create Issue")
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId(
        encodeButtonId({
          action: "cancel_create",
          channelId: interaction.channelId,
          messageId: message.id,
        })
      )
      .setLabel("Cancel")
      .setStyle(ButtonStyle.Secondary)
  );

  await interaction.reply({
    embeds: [embed],
    components: [row],
    ephemeral: true,
  });
}

/**
 * Handle a button press from the confirmation prompt.
 */
export async function handleButton(
  interaction: ButtonInteraction,
  config: AppConfig,
  linearService: LinearService,
  store: DuplicateStore
): Promise<void> {
  const payload = decodeButtonId(interaction.customId);
  if (!payload) return;

  if (payload.action === "cancel_create") {
    await interaction.update({
      content: "Issue creation cancelled.",
      embeds: [],
      components: [],
    });
    return;
  }

  // Re-check for duplicates (race condition guard)
  if (store.has(payload.messageId)) {
    const existing = store.get(payload.messageId)!;
    await interaction.update({
      content: `Issue already exists: [${existing.issueIdentifier}](${existing.issueUrl})`,
      embeds: [],
      components: [],
    });
    return;
  }

  await interaction.deferUpdate();

  try {
    const channel = await interaction.client.channels.fetch(payload.channelId);
    if (!channel || !channel.isTextBased()) {
      throw new Error("Could not fetch the source channel");
    }

    const message = await (channel as any).messages.fetch(payload.messageId);
    if (!message) {
      throw new Error("Could not fetch the source message");
    }

    const mapping = resolveMapping(payload.channelId, config);
    const title = truncate(
      message.content || `Message from ${message.author.tag}`,
      200
    );

    const issue: CreatedIssue = await linearService.createIssue({
      teamId: mapping.linearTeamId,
      title,
      description: buildDescription(message),
      projectId: mapping.linearProjectId,
      labelIds: mapping.labelIds,
    });

    store.add({
      messageId: payload.messageId,
      channelId: payload.channelId,
      issueId: issue.id,
      issueIdentifier: issue.identifier,
      issueUrl: issue.url,
      createdAt: new Date().toISOString(),
    });

    const embed = new EmbedBuilder()
      .setColor(0x22c55e)
      .setTitle("Issue Created")
      .setDescription(
        `[${issue.identifier}: ${issue.title}](${issue.url})`
      );

    await interaction.editReply({
      embeds: [embed],
      components: [],
    });
  } catch (err) {
    console.error("Failed to create Linear issue:", err);

    const embed = new EmbedBuilder()
      .setColor(0xef4444)
      .setTitle("Error")
      .setDescription(
        `Failed to create issue: ${err instanceof Error ? err.message : "unknown error"}`
      );

    await interaction.editReply({
      embeds: [embed],
      components: [],
    });
  }
}
