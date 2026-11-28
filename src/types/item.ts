// this establishes consistent data structures. 
// For example, every item must have an ID, category, location and creation date.


export type ItemType = "lost" | "found";

export type ItemCategory =
  | "Electronics"
  | "Key"
  | "Clothing"
  | "Bag"
  | "Document"
  | "Miscellaneous";

export interface ItemLocation {
  label: string;
  lat: number;
  lng: number;  
} //Map location coordinates 

export interface ItemMessage {
  id: string;
  sender: "finder" | "owner";
  text: string;
  createdAt: string;
}

export interface VerificationData {
  question: string;
  answerHash: string;
  attempts: number;
  passed: boolean;
}

export interface StoredItem {
  id: string;
  type: ItemType;
  title: string;
  publicDescription: string;
  category: ItemCategory;
  location: ItemLocation;
  createdAt: string;
  image?: {
    blurredUrl?: string;
    privateUrl?: string;
  };
  verification?: VerificationData;
  messages: ItemMessage[];
}

export type PublicItem = Omit<
  StoredItem,
  "verification" | "messages" | "image"
> & {
  image?: {
    blurredUrl?: string;
  };
};

export interface MatchResult {
  itemId: string;
  score: number;
  explanation: string[];
}