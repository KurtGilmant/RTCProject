import {useUserStore} from "@/lib/store/auth-store";
import {Crown, Shield} from "lucide-react";
import {useUserStatus} from "@/hooks/use-user-status";
import {StoredUserStatus} from "@/types";
import ContextMenu from "@/components/chat/context-menu";
import {useState} from "react";

export default function Profile() {
    const user = useUserStore.getState().user;
    
    if (!user) return null;
    
    const member = user;
    const { updateStatus } = useUserStatus();
    const [contextMenu, setContextMenu] = useState<{ x: number; y: number } | null>(null);

    const handleContextMenu = (e: React.MouseEvent) => {
        e.preventDefault();
        setContextMenu({ x: e.clientX, y: e.clientY });
    };

    const handleStatusChange = (status: StoredUserStatus) => {
        updateStatus(status);
    };
    return (
        <>
            <div className="flex items-center  w-full py-3 border-t-1 border-b-1 border-gray-300">
                <div className="w-full px-2">
                    <div
                        key={member.id}
                        className="flex items-center px-2 py-1 rounded hover:bg-sidebar-hover cursor-pointer"
                        onClick={handleContextMenu}
                    >
                        <div className="relative">
                            <div
                                className="w-8 h-8 bg-steel-blue rounded-full flex items-center justify-center text-sm font-semibold text-white">
                                {member.username.charAt(0).toUpperCase()}
                            </div>
                            {member?.status === "online" ? (
                                <div
                                    className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-sidebar-bg"></div>
                            ) : member.status === "away" ? (
                                <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-yellow-500 rounded-full border-2 border-sidebar-bg"></div>
                            ) : member.status === "donotdisturb" ? (
                                <div
                                    className="absolute -bottom-1 -right-1 w-3 h-3 bg-red-600 rounded-full border-2 border-sidebar-bg"></div>
                            ): (
                                <div
                                className="absolute -bottom-1 -right-1 w-3 h-3 bg-gray-400 rounded-full border-2 border-sidebar-bg"></div>
                                )}

                        </div>
                        <span className="ml-3 text-sm text-gray-900">
                            {member.username}
                        </span>
                    </div>
                </div>

                {contextMenu && (
                    <ContextMenu
                        x={contextMenu.x}
                        y={contextMenu.y}
                        title="Status"
                        items={[
                            { label: "En ligne", onClick: () => handleStatusChange('online') },
                            { label: "Absent(e)", onClick: () => handleStatusChange('away') },
                            { label: "Ne pas dérange", onClick: () => handleStatusChange('donotdisturb') },
                            { label: "Invisible", onClick: () => handleStatusChange('invisible') },
                        ]}
                        onClose={() => setContextMenu(null)}
                    />
                )}

            </div>
        </>

    );
}
