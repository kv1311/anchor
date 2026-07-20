"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { RecordCategory } from "@/types/record";

type Props = {
    open: boolean;
    onClose: () => void;
    onCreate: (record: {
        title: string;
        description: string;
        category: RecordCategory;
        purchasePrice?: number;
        purchaseDate?: string;
    }) => void;
};

const categories: RecordCategory[] = [
    "Finance",
    "Identity",
    "Vehicle",
    "Electronics",
    "Travel",
    "Property",
    "Other",
];

export default function CreateRecordDialog({
    open,
    onClose,
    onCreate,
}: Props) {
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] =
        useState<RecordCategory>("Other");
    const [price, setPrice] = useState("");
    const [date, setDate] = useState("");

    if (!open) return null;

    function create() {
        if (!title.trim()) return;

        onCreate({
            title,
            description,
            category,
            purchasePrice: price
                ? Number(price)
                : undefined,
            purchaseDate: date || undefined,
        });

        setTitle("");
        setDescription("");
        setCategory("Other");
        setPrice("");
        setDate("");

        onClose();
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <div className="w-full max-w-xl rounded-3xl border border-white/10 bg-zinc-950 p-8">

                <div className="mb-8 flex items-center justify-between">

                    <h2 className="text-2xl font-semibold">
                        Create Record
                    </h2>

                    <button onClick={onClose}>
                        <X />
                    </button>

                </div>

                <div className="space-y-5">

                    <input
                        placeholder="Title"
                        value={title}
                        onChange={(e) =>
                            setTitle(e.target.value)
                        }
                        className="w-full rounded-2xl border border-white/10 bg-transparent p-4 outline-none"
                    />

                    <textarea
                        placeholder="Description"
                        rows={3}
                        value={description}
                        onChange={(e) =>
                            setDescription(e.target.value)
                        }
                        className="w-full rounded-2xl border border-white/10 bg-transparent p-4 outline-none"
                    />

                    <select
                        value={category}
                        onChange={(e) =>
                            setCategory(
                                e.target
                                    .value as RecordCategory
                            )
                        }
                        className="w-full rounded-2xl border border-white/10 bg-zinc-950 p-4"
                    >
                        {categories.map((c) => (
                            <option key={c}>
                                {c}
                            </option>
                        ))}
                    </select>

                    <div className="grid grid-cols-2 gap-4">

                        <input
                            type="number"
                            placeholder="Purchase Price"
                            value={price}
                            onChange={(e) =>
                                setPrice(e.target.value)
                            }
                            className="rounded-2xl border border-white/10 bg-transparent p-4 outline-none"
                        />

                        <input
                            type="date"
                            value={date}
                            onChange={(e) =>
                                setDate(e.target.value)
                            }
                            className="rounded-2xl border border-white/10 bg-transparent p-4 outline-none"
                        />

                    </div>

                    <button
                        onClick={create}
                        className="w-full rounded-2xl bg-white py-4 font-semibold text-black"
                    >
                        Create Record
                    </button>

                </div>

            </div>
        </div>
    );
}