"use client";

import { useState } from "react";
import { useRecords } from "@/hooks/use-records";
import RecordGrid from "@/components/records/record-grid";
import CreateRecordDialog from "@/components/records/create-record-dialog";

export default function HomePage() {
    const {
        records,
        addRecord,
    } = useRecords();

    const [open, setOpen] = useState(false);

    return (
        <>
            <CreateRecordDialog
                open={open}
                onClose={() => setOpen(false)}
                onCreate={addRecord}
            />

            <div className="mb-10 flex items-center justify-between">

                <div>

                    <h2 className="text-4xl font-semibold">
                        Your Archive
                    </h2>

                    <p className="mt-2 text-zinc-500">
                        Store everything important in one place.
                    </p>

                </div>

                <button
                    onClick={() => setOpen(true)}
                    className="rounded-2xl bg-white px-6 py-3 font-medium text-black"
                >
                    + New Record
                </button>

            </div>

            <RecordGrid
                records={records}
                onCreate={() => setOpen(true)}
            />
        </>
    );
}