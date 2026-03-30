import * as fs from "fs";
import * as path from "path";
import { CreatedIssueRecord } from "./types";
import { Snowflake } from "discord.js";

const STORE_FILE = path.resolve(process.cwd(), "created-issues.json");

/**
 * Simple file-backed store that tracks which Discord messages have already
 * been turned into Linear issues, preventing duplicate ticket creation.
 */
export class DuplicateStore {
  private records: Map<Snowflake, CreatedIssueRecord>;

  constructor() {
    this.records = new Map();
    this.load();
  }

  /** Check whether an issue was already created for a given message. */
  has(messageId: Snowflake): boolean {
    return this.records.has(messageId);
  }

  /** Retrieve the record for a previously created issue. */
  get(messageId: Snowflake): CreatedIssueRecord | undefined {
    return this.records.get(messageId);
  }

  /** Record that an issue was created for a message and persist to disk. */
  add(record: CreatedIssueRecord): void {
    this.records.set(record.messageId, record);
    this.save();
  }

  private load(): void {
    if (!fs.existsSync(STORE_FILE)) {
      return;
    }

    try {
      const raw: CreatedIssueRecord[] = JSON.parse(
        fs.readFileSync(STORE_FILE, "utf-8")
      );
      for (const record of raw) {
        this.records.set(record.messageId, record);
      }
    } catch {
      console.warn("Failed to load duplicate store, starting fresh");
    }
  }

  private save(): void {
    const data = Array.from(this.records.values());
    fs.writeFileSync(STORE_FILE, JSON.stringify(data, null, 2), "utf-8");
  }
}
