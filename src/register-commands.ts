import { REST, Routes, ApplicationCommandType } from "discord.js";
import * as dotenv from "dotenv";
import { loadConfig } from "./config";

dotenv.config();

/**
 * Register the message context menu command with Discord.
 * Run this once after setting up the bot: `npm run register`
 */
async function main(): Promise<void> {
  const config = loadConfig();
  const rest = new REST({ version: "10" }).setToken(config.discord.token);

  const commands = [
    {
      name: "Create Issue from Message",
      type: ApplicationCommandType.Message,
    },
  ];

  console.log("Registering application commands...");

  await rest.put(Routes.applicationCommands(config.discord.clientId), {
    body: commands,
  });

  console.log("Commands registered successfully.");
}

main().catch((err) => {
  console.error("Failed to register commands:", err);
  process.exit(1);
});
