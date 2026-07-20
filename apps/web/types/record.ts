export type RecordCategory =
    | "Finance"
    | "Identity"
    | "Vehicle"
    | "Electronics"
    | "Travel"
    | "Property"
    | "Other";

export interface Record {
    id: string;
    title: string;
    description: string;
    category: RecordCategory;

    purchasePrice?: number;
    purchaseDate?: string;

    createdAt: string;
    updatedAt: string;
}