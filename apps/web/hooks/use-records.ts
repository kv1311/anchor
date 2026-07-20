"use client";

import { useEffect, useMemo, useState } from "react";
import { Record } from "@/types/record";

const STORAGE_KEY = "anchor-records";

export function useRecords() {
    const [records, setRecords] = useState<Record[]>([]);
    const [loaded, setLoaded] = useState(false);

    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);

            if (stored) {
                setRecords(JSON.parse(stored));
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoaded(true);
        }
    }, []);

    useEffect(() => {
        if (!loaded) return;

        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(records)
        );
    }, [records, loaded]);

    function addRecord(
        data: Omit<Record, "id" | "createdAt" | "updatedAt">
    ) {
        const record: Record = {
            id: crypto.randomUUID(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            ...data,
        };

        setRecords((prev) => [record, ...prev]);
    }

    function getRecord(id: string) {
        return records.find((r) => r.id === id);
    }

    function updateRecord(updatedRecord: Record) {
        setRecords((prev) =>
            prev.map((record) =>
                record.id === updatedRecord.id
                    ? {
                          ...updatedRecord,
                          updatedAt:
                              new Date().toISOString(),
                      }
                    : record
            )
        );
    }

    function deleteRecord(id: string) {
        setRecords((prev) =>
            prev.filter((record) => record.id !== id)
        );
    }

    const value = useMemo(
        () => ({
            records,
            loaded,
            addRecord,
            getRecord,
            updateRecord,
            deleteRecord,
        }),
        [records, loaded]
    );

    return value;
}