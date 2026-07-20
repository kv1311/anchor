"use client";

import Link from "next/link";
import { Record } from "@/types/record";
import {
    Car,
    CreditCard,
    FileText,
    Laptop,
    Package,
    Plane,
    Shield,
    ArrowRight,
} from "lucide-react";

type Props = {
    record: Record;
};

function getIcon(category: string) {
    switch (category) {
        case "Vehicle":
            return Car;

        case "Finance":
            return CreditCard;

        case "Identity":
            return Shield;

        case "Electronics":
            return Laptop;

        case "Travel":
            return Plane;

        case "Property":
            return FileText;

        default:
            return Package;
    }
}

function getAccent(category: string) {
    switch (category) {
        case "Vehicle":
            return "bg-amber-500";

        case "Finance":
            return "bg-emerald-500";

        case "Identity":
            return "bg-indigo-500";

        case "Electronics":
            return "bg-sky-500";

        case "Travel":
            return "bg-cyan-500";

        case "Property":
            return "bg-orange-500";

        default:
            return "bg-zinc-600";
    }
}

export default function RecordCard({ record }: Props) {
    const Icon = getIcon(record.category);

    return (
        <Link
            href={`/records/${record.id}`}
            className="
                group
                block
                rounded-3xl
                border
                border-white/5
                bg-white/[0.03]
                p-6
                transition-all
                duration-200
                hover:-translate-y-1
                hover:border-white/10
                hover:bg-white/[0.05]
            "
        >
            <div className="flex items-center justify-between">

                <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl ${getAccent(record.category)}`}
                >
                    <Icon className="text-white" size={22} />
                </div>

                <ArrowRight
                    size={18}
                    className="text-zinc-500 transition group-hover:translate-x-1"
                />

            </div>

            <h2 className="mt-6 text-xl font-semibold">
                {record.title}
            </h2>

            <p className="mt-2 line-clamp-2 text-sm text-zinc-500">
                {record.description || "No description"}
            </p>

            <div className="mt-8 flex justify-between">

                <div>

                    <p className="text-xs text-zinc-500">
                        Purchase
                    </p>

                    <p className="mt-1">
                        {record.purchaseDate || "-"}
                    </p>

                </div>

                <div className="text-right">

                    <p className="text-xs text-zinc-500">
                        Price
                    </p>

                    <p className="mt-1">
                        {record.purchasePrice
                            ? `₹${record.purchasePrice.toLocaleString()}`
                            : "-"}
                    </p>

                </div>

            </div>

        </Link>
    );
}