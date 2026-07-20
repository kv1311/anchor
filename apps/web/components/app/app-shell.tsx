import Sidebar from "./sidebar";
import Header from "./header";

type Props = {
    children: React.ReactNode;
};

export default function AppShell({
    children,
}: Props) {
    return (
        <div className="min-h-screen bg-[#09090B] text-white">
            <div className="mx-auto flex max-w-[1700px]">
                <Sidebar />

                <main className="flex flex-1 flex-col px-10 py-8">
                    <Header />

                    <div className="mt-10">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
}