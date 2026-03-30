import {
  Client,
  GatewayIntentBits,
  Events,
  MessageContextMenuCommandInteraction,
  ButtonInteraction,
} from "discord.js";
import * as dotenv from "dotenv";
import { loadConfig } from "./config";
import { LinearService } from "./linear-client";
import { DuplicateStore } from "./duplicate-store";
import { handleContextMenu, handleButton, decodeButtonId } from "./interactions";

dotenv.config();

async function main(): Promise<void> {
  const config = loadConfig();

  const linearService = new LinearService(config.linear.apiKey);
  const store = new DuplicateStore();

  // Verify Linear connection at startup
  try {
    const userName = await linearService.verifyConnection();
    console.log(`Connected to Linear as: ${userName}`);
  } catch (err) {
    console.error("Failed to connect to Linear:", err);
    process.exit(1);
  }

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.once(Events.ClientReady, (c) => {
    console.log(`Discord bot ready as: ${c.user.tag}`);
    console.log(`Channel mappings loaded: ${config.channelMappings.size}`);
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    try {
      if (interaction.isMessageContextMenuCommand()) {
        const menuInteraction = interaction as MessageContextMenuCommandInteraction;
        if (menuInteraction.commandName === "Create Issue from Message") {
          await handleContextMenu(menuInteraction, config, store);
        }
        return;
      }

      if (interaction.isButton()) {
        const buttonInteraction = interaction as ButtonInteraction;
        const payload = decodeButtonId(buttonInteraction.customId);
        if (payload) {
          await handleButton(buttonInteraction, config, linearService, store);
        }
        return;
      }
    } catch (err) {
      console.error("Unhandled interaction error:", err);
    }
  });

  await client.login(config.discord.token);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
