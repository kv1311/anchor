import {
    Home,
    Folder,
    Activity,
    Wallet,
    Car,
    IdCard,
    Laptop,
    Settings,
} from "lucide-react";

export const navigation = [
    { name: "Home", icon: Home },
    { name: "Library", icon: Folder },
    { name: "Activity", icon: Activity },

    { divider: true },

    { name: "Finance", icon: Wallet },
    { name: "Identity", icon: IdCard },
    { name: "Vehicles", icon: Car },
    { name: "Electronics", icon: Laptop },

    { divider: true },

    { name: "Settings", icon: Settings },
];