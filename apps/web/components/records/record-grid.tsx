"use client";

import { Record } from "@/types/record";
import RecordCard from "./record-card";
import { Plus } from "lucide-react";

type Props = {
    records: Record[];
    onCreate?: () => void;
};

export default function RecordGrid({
    records,
    onCreate,
}: Props) {
    if (records.length === 0) {
        return (
            <div
                className="
                    rounded-3xl
                    border
                    border-dashed
                    border-white/10
                    py-24
                    text-center
                "
            >
                <div
                    className="
                        mx-auto
                        flex
                        h-16
                        w-16
                        items-center
                        justify-center
                        rounded-full
                        bg-white/5
                    "
                >
                    <Plus size={28} />
                </div>

                <h2 className="mt-6 text-2xl font-semibold">
                    Your archive is empty
                </h2>

                <p className="mt-3 text-zinc-500">
                    Create your first record to start tracking
                    purchases, warranties and documents.
                </p>

                <button
                    onClick={onCreate}
                    className="
                        mt-8
                        rounded-2xl
                        bg-white
                        px-6
                        py-3
                        font-medium
                        text-black
                        transition
                        hover:scale-[1.02]
                    "
                >
                    Create Record
                </button>
            </div>
        );
    }

    return (
        <div
            className="
                grid
                gap-6
                md:grid-cols-2
                xl:grid-cols-3
            "
        >
            {records.map((record) => (
                <RecordCard
                    key={record.id}
                    record={record}
                />
            ))}
        </div>
    );
}