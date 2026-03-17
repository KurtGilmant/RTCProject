"use client";
import { Member } from "@/types";
import { useState } from "react";
import ContextMenu from "@/components/chat/context-menu";
import { useMutation } from "@tanstack/react-query";
import { useQueryClient } from "@tanstack/react-query";
import { changeRole, transferOwnership } from "@/lib/api/endpoints/members";
import { Crown, Shield, Ban as BanIcon } from "lucide-react";
import { useUserRole } from "@/hooks/use-user-role";
import { useUserStore } from "@/lib/store/auth-store";
import { kickMember } from "@/lib/api/endpoints/servers";
import { banMember } from "@/lib/api/endpoints/bans";
import BanDurationModal from "@/components/modals/ban-duration-modal";
import BansListModal from "@/components/modals/bans-list-modal";
import { useTranslation } from "@/lib/i18n/language-context";
import { useMemberPresence } from "@/hooks/use-member-presence";

interface MembersListProps {
  members: Member[];
  serverId: string;
}

export default function MembersList({ members, serverId }: MembersListProps) {
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    member: Member;
  } | null>(null);
  const [banModalMember, setBanModalMember] = useState<Member | null>(null);
  const [showBansList, setShowBansList] = useState(false);
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  const mutation = useMutation({
    mutationFn: changeRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
  const transferOwnershipMutation = useMutation({
    mutationFn: transferOwnership,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });
  const kickMutation = useMutation({
    mutationFn: kickMember,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
    },
  });

  const banMutation = useMutation({
    mutationFn: banMember,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["bans", serverId] });
    },
  });

  const { isOwner, isAdmin } = useUserRole(members);
  const me = useUserStore.getState().user;

  const membersWithPresence = useMemberPresence(members);

  const onlineMembers = membersWithPresence.filter((member) => member.displayStatus !== "offline");
  const offlineMembers = membersWithPresence.filter((member) => member.displayStatus === "offline");

  const handleContextMenu = (e: React.MouseEvent, member: Member) => {
    e.preventDefault();
    setContextMenu({ x: e.clientX, y: e.clientY, member });
  };

  const closeContextMenu = () => {
    setContextMenu(null);
  };

  const handlePromoteAdmin = (member: Member) => {
    mutation.mutate({
      user_id: member.user_id,
      role: "admin",
      server_id: serverId,
    });
  };

  const handleDemoteToMember = (member: Member) => {
    mutation.mutate({
      user_id: member.user_id,
      role: "member",
      server_id: serverId,
    });
  };
  const handleKickMember = (member: Member) => {
    kickMutation.mutate({ serverId: serverId, memberId: member.user_id });
  };

  const handleBanMember = (member: Member) => {
    setBanModalMember(member);
    closeContextMenu();
  };

  const handleBanConfirm = (durationHours?: number) => {
    if (banModalMember) {
      banMutation.mutate({
        serverId,
        memberId: banModalMember.user_id,
        duration_hours: durationHours,
      });
      setBanModalMember(null);
    }
  };

  const handleTransferOwnership = (member: Member) => {
    transferOwnershipMutation.mutate({
      new_owner_id: member.user_id,
      server_id: serverId,
    });
  };
  return (
    <div className="w-60 bg-sidebar-bg text-gray-900 flex flex-col">
      <div className="p-4 pb-5 border-b border-gray-300 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-600">
            {t('members.title')} — {members.length}
        </h3>
        {(isOwner || isAdmin) && (
          <button
            onClick={() => setShowBansList(true)}
            className="p-1.5 hover:bg-sidebar-hover rounded transition-colors"
            title="Voir les bannis"
          >
            <BanIcon size={16} className="text-red-600" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {onlineMembers.length > 0 && (
          <div className="mb-4">
            <h4 className="text-xs font-semibold text-gray-600 uppercase mb-2 px-2">
              {t("members.online")} — {onlineMembers.length}
            </h4>
            {onlineMembers.map((member) => (
              <div
                key={member.id}
                className={`flex items-center px-2 py-1 rounded hover:bg-sidebar-hover ${(isOwner || isAdmin) && member.user_id !== me?.id ? 'cursor-pointer' : 'cursor-default'}`}
                onContextMenu={(e) => handleContextMenu(e, member)}
              >
                <div className="relative">
                  {member.role === "owner" ? (
                    <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center text-sm font-semibold">
                      <Crown size={16} className="text-gold-dark" />
                    </div>
                  ) : member.role === "admin" ? (
                    <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center text-sm font-semibold">
                      <Shield size={16} className="text-gold-dark" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 bg-steel-blue rounded-full flex items-center justify-center text-sm font-semibold text-white">
                      {member.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  {member.displayStatus === "online" ? (
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-sidebar-bg"></div>
                  ) : member.displayStatus === "away" ? (
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-yellow-500 rounded-full border-2 border-sidebar-bg"></div>
                  ) : member.displayStatus === "donotdisturb" ? (
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-red-600 rounded-full border-2 border-sidebar-bg"></div>
                  ) : (
                    <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-gray-400 rounded-full border-2 border-sidebar-bg"></div>
                  )}
                </div>
                <span className="ml-3 text-sm text-gray-900">
                  {member.username}
                </span>
              </div>
            ))}
          </div>
        )}

        {offlineMembers.length > 0 && (
          <div>
            <h4 className="text-xs font-semibold text-gray-600 uppercase mb-2 px-2">
              {t("members.offline")} — {offlineMembers.length}
            </h4>
            {offlineMembers.map((member) => (
              <div
                key={member.id}
                className={`flex items-center px-2 py-1 rounded hover:bg-sidebar-hover opacity-50 ${(isOwner || isAdmin) && member.user_id !== me?.id ? 'cursor-pointer' : 'cursor-default'}`}
                onContextMenu={(e) => handleContextMenu(e, member)}
              >
                <div className="relative">
                  {member.role === "owner" ? (
                    <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center text-sm font-semibold">
                      <Crown size={16} className="text-gold-dark" />
                    </div>
                  ) : member.role === "admin" ? (
                    <div className="w-8 h-8 bg-gold rounded-full flex items-center justify-center text-sm font-semibold">
                      <Shield size={16} className="text-gold-dark" />
                    </div>
                  ) : (
                    <div className="w-8 h-8 bg-gray-400 rounded-full flex items-center justify-center text-sm font-semibold text-white">
                      {member.username.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-gray-400 rounded-full border-2 border-sidebar-bg"></div>
                </div>
                <span className="ml-3 text-sm text-gray-600 opacity-70">
                  {member.username}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {contextMenu && isOwner && contextMenu.member.user_id != me?.id && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          title={contextMenu.member.username}
          subtitle={`#${contextMenu.member.role}`}
          items={[
            {
              label: t("members.transferOwnership"),
              onClick: () => handleTransferOwnership(contextMenu.member),
            },
            {
              label: t("members.promoteAdmin"),
              onClick: () => handlePromoteAdmin(contextMenu.member),
              disabled:
                contextMenu.member.role === "admin" ||
                contextMenu.member.role === "owner",
            },
            {
              label: t("members.demoteMember"),
              onClick: () => handleDemoteToMember(contextMenu.member),
              disabled:
                contextMenu.member.role === "member" ||
                contextMenu.member.role === "owner",
            },
            {
              label: t("members.kick"),
              onClick: () => handleKickMember(contextMenu.member),
            },
            {
              label: t("members.ban"),
              onClick: () => handleBanMember(contextMenu.member),
              variant: "danger",
            },
          ]}
          onClose={closeContextMenu}
        />
      )}

      {contextMenu && isAdmin && !isOwner && contextMenu.member.user_id != me?.id && contextMenu.member.role === "member" && (
        <ContextMenu
          x={contextMenu.x}
          y={contextMenu.y}
          title={contextMenu.member.username}
          subtitle={`#${contextMenu.member.role}`}
          items={[
            {
              label: t("members.ban"),
              onClick: () => handleBanMember(contextMenu.member),
              variant: "danger",
            },
          ]}
          onClose={closeContextMenu}
        />
      )}

      {banModalMember && (
        <BanDurationModal
          memberName={banModalMember.username}
          onConfirm={handleBanConfirm}
          onClose={() => setBanModalMember(null)}
        />
      )}

      {showBansList && (
        <BansListModal
          serverId={serverId}
          onClose={() => setShowBansList(false)}
        />
      )}
    </div>
  );
}
