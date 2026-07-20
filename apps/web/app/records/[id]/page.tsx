"use client";

import { useParams } from "next/navigation";
import { useRecords } from "@/hooks/use-records";

export default function RecordPage() {
    const params = useParams();

    const id = params.id as string;

    const { getRecord, loaded } = useRecords();

    const record = getRecord(id);

    if (!loaded) {
        return (
            <div className="p-10 text-zinc-500">
                Loading...
            </div>
        );
    }

    if (!record) {
        return (
            <div className="p-10">
                <h1 className="text-3xl font-semibold">
                    Record not found
                </h1>

                <p className="mt-3 text-zinc-500">
                    This record doesn't exist.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-8 p-10">

            <div>
                <p className="text-sm text-zinc-500">
                    {record.category}
                </p>

                <h1 className="mt-2 text-5xl font-semibold">
                    {record.title}
                </h1>
            </div>

            <div className="rounded-3xl border border-white/10 p-8">

                <h2 className="mb-6 text-2xl font-semibold">
                    Overview
                </h2>

                <div className="space-y-4">

                    <div>
                        <p className="text-sm text-zinc-500">
                            Description
                        </p>

                        <p className="mt-1">
                            {record.description ||
                                "No description"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-zinc-500">
                            Purchase Date
                        </p>

                        <p className="mt-1">
                            {record.purchaseDate ||
                                "-"}
                        </p>
                    </div>

                    <div>
                        <p className="text-sm text-zinc-500">
                            Purchase Price
                        </p>

                        <p className="mt-1">
                            {record.purchasePrice
                                ? `₹${record.purchasePrice.toLocaleString()}`
                                : "-"}
                        </p>
                    </div>

                </div>

            </div>

        </div>
    );
}