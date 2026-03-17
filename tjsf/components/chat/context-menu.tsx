interface ContextMenuItem {
  label: string;
  icon?: string;
  onClick: () => void;
  disabled?: boolean;
  variant?: "default" | "warning" | "danger";
}

interface ContextMenuProps {
  x: number;
  y: number;
  title?: string;
  subtitle?: string;
  items: ContextMenuItem[];
  onClose: () => void;
}

export default function ContextMenu({
  x,
  y,
  title,
  subtitle,
  items,
  onClose,
}: ContextMenuProps) {
  const getItemClassName = (item: ContextMenuItem) => {
    const baseClass =
      "w-full text-left px-3 py-2 text-sm transition-colors disabled:text-gray-400 disabled:cursor-not-allowed disabled:hover:bg-transparent disabled:hover:text-gray-400";

    switch (item.variant) {
      case "warning":
        return `${baseClass} text-warning hover:bg-orange-50 hover:text-warning-hover font-medium border-l-2 border-warning`;
      case "danger":
        return `${baseClass} text-danger hover:bg-red-50 hover:text-danger-hover font-semibold border-l-2 border-danger`;
      default:
        return `${baseClass} text-gray-700 hover:bg-gray-100 hover:text-gray-900`;
    }
  };

  const handleItemClick = (item: ContextMenuItem) => {
    if (!item.disabled) {
      item.onClick();
      onClose();
    }
  };

  // Ajuster la position pour rester dans la fenêtre
  const adjustedX = Math.min(x, window.innerWidth - 200); // 200px = largeur approximative du menu
  const adjustedY = Math.min(y, window.innerHeight - (items.length * 40 + 80)); // 40px par item + header

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div
        className="fixed z-50 bg-white border border-gray-200 rounded-lg shadow-xl py-2 min-w-48"
        style={{ left: adjustedX, top: adjustedY }}
      >
        {(title || subtitle) && (
          <div className="px-3 py-2 border-b border-gray-200">
            {title && (
              <span className="text-gray-900 font-medium text-sm">{title}</span>
            )}
            {subtitle && (
              <span className="text-gray-600 text-xs ml-2">{subtitle}</span>
            )}
          </div>
        )}

        {items.map((item, index) => (
          <button
            key={index}
            onClick={() => handleItemClick(item)}
            disabled={item.disabled}
            className={getItemClassName(item)}
          >
            {item.icon && <span className="mr-2">{item.icon}</span>}
            {item.label}
          </button>
        ))}
      </div>
    </>
  );
}
