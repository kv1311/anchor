"use client";

import { navigation } from "@/lib/navigation";

export default function Sidebar() {
    return (
        <aside className="w-72 shrink-0 px-8 py-8">
            <h1 className="text-3xl font-semibold tracking-tight">
                Anchor
            </h1>

            <p className="mt-2 text-sm text-zinc-500">
                Everything important.
            </p>

            <nav className="mt-12 flex flex-col gap-2">
                {navigation.map((item, index) => {
                    if ("divider" in item) {
                        return (
                            <div
                                key={index}
                                className="my-3 border-b border-white/5"
                            />
                        );
                    }

                    const Icon = item.icon;

                    return (
                        <button
                            key={item.name}
                            className={`flex items-center gap-3 rounded-2xl px-4 py-3 transition-all
                            ${
                                item.name === "Home"
                                    ? "bg-white text-black"
                                    : "text-zinc-400 hover:bg-white/5 hover:text-white"
                            }`}
                        >
                            <Icon size={18} />
                            {item.name}
                        </button>
                    );
                })}
            </nav>
        </aside>
    );
}