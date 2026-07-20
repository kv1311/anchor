import { Bell, Search } from "lucide-react";

export default function Header() {
    return (
        <header className="mb-10 flex h-20 items-center justify-between">

            <div>

                <h1 className="text-3xl font-semibold">
                    Anchor
                </h1>

                <p className="mt-2 text-zinc-500">
                    Your digital archive
                </p>

            </div>

            <div className="flex items-center gap-4">

                <button className="rounded-xl border border-white/10 p-3 hover:bg-white/5">
                    <Search size={18} />
                </button>

                <button className="rounded-xl border border-white/10 p-3 hover:bg-white/5">
                    <Bell size={18} />
                </button>

            </div>

        </header>
    );
}