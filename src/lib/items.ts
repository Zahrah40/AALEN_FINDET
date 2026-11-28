//This is the storage management file. t handles reading, writing and retrieving items.

import "server-only";

import { promises as fs } from "node:fs";
import * as path from "node:path";
import type { StoredItem, PublicItem } from "@/types/item";

const DATA_FILE = path.join(
  process.cwd(),
  "data",
  "items.json"
);

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDataFile() {
  await fs.mkdir(path.dirname(DATA_FILE), {
    recursive: true,
  });

  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, "[]", "utf8");
  }
}

export async function getAllItems(): Promise<StoredItem[]> {
  await ensureDataFile();

  const content = await fs.readFile(DATA_FILE, "utf8");

  const parsed: unknown = JSON.parse(content);

  if (!Array.isArray(parsed)) {
    throw new Error("Invalid items database");
  }

  return parsed as StoredItem[];
}

export async function saveAllItems(
  items: StoredItem[]
): Promise<void> {
  const operation = writeQueue.then(async () => {
    await ensureDataFile();

    const tempFile = `${DATA_FILE}.tmp`;

    await fs.writeFile(
      tempFile,
      JSON.stringify(items, null, 2),
      "utf8"
    );

    await fs.rename(tempFile, DATA_FILE);
  });

  writeQueue = operation.catch(() => undefined);

  return operation;
}

export async function getItemById(
  id: string
): Promise<StoredItem | undefined> {
  const items = await getAllItems();

  return items.find((item) => item.id === id);
}

export async function createItem(
  item: StoredItem
): Promise<StoredItem> {
  const items = await getAllItems();

  items.push(item);

  await saveAllItems(items);

  return item;
}

export async function updateItem(
  id: string,
  updates: Partial<StoredItem>
): Promise<StoredItem | null> {
  const items = await getAllItems();

  const index = items.findIndex((item) => item.id === id);

  if (index === -1) return null;

  items[index] = {
    ...items[index],
    ...updates,
    id: items[index].id,
  };

  await saveAllItems(items);

  return items[index];
}

export function toPublicItem(
  item: StoredItem
): PublicItem {
  return {
    id: item.id,
    type: item.type,
    title: item.title,
    publicDescription: item.publicDescription,
    category: item.category,
    location: item.location,
    createdAt: item.createdAt,
    image: item.image
      ? { blurredUrl: item.image.blurredUrl }
      : undefined,
  };
}