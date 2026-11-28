
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { LostFoundItem } from "./matching";

export interface StoredItem extends LostFoundItem {
  status: "active" | "resolved";
  createdAt: string;
}

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "items.json");

// Ensure the data directory and JSON file exist.
async function ensureStorage(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });

  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, "[]", "utf-8");
  }
}

// Read all reports.
export async function getItems(): Promise<StoredItem[]> {
  await ensureStorage();

  const data = await fs.readFile(DATA_FILE, "utf-8");

  try {
    const items: unknown = JSON.parse(data);

    if (!Array.isArray(items)) {
      throw new Error("Invalid items storage format.");
    }

    return items as StoredItem[];
  } catch {
    throw new Error("Could not read item reports.");
  }
}

// Retrieve one report by ID.
export async function getItemById(
  id: string
): Promise<StoredItem | undefined> {
  const items = await getItems();

  return items.find((item) => item.id === id);
}

// Save a new report.
export async function createItem(
  item: Omit<StoredItem, "id" | "createdAt" | "status">
): Promise<StoredItem> {
  const items = await getItems();

  const newItem: StoredItem = {
    ...item,
    id: randomUUID(),
    status: "active",
    createdAt: new Date().toISOString(),
  };

  items.push(newItem);

  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(items, null, 2),
    "utf-8"
  );

  return newItem;
}

// Update an existing report.
export async function updateItem(
  id: string,
  updates: Partial<Omit<StoredItem, "id" | "createdAt">>
): Promise<StoredItem | null> {
  const items = await getItems();

  const index = items.findIndex((item) => item.id === id);

  if (index === -1) return null;

  items[index] = {
    ...items[index],
    ...updates,
    id: items[index].id,
    createdAt: items[index].createdAt,
  };

  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(items, null, 2),
    "utf-8"
  );

  return items[index];
}

// Delete a report.
export async function deleteItem(id: string): Promise<boolean> {
  const items = await getItems();

  const filteredItems = items.filter((item) => item.id !== id);

  if (filteredItems.length === items.length) {
    return false;
  }

  await fs.writeFile(
    DATA_FILE,
    JSON.stringify(filteredItems, null, 2),
    "utf-8"
  );

  return true;
}
