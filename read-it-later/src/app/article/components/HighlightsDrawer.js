import React from "react";
import { Pencil, Trash2, X } from "lucide-react";

export default function HighlightsDrawer({
  highlights,
  isOpen,
  onClose,
  onDelete,
  onEdit,
  articleTitle,
}) {
  if (!isOpen) return null;

  const getColorClass = (color) => {
    switch (color) {
      case "yellow":
        return "bg-yellow-300";
      case "green":
        return "bg-green-300";
      case "blue":
        return "bg-blue-300";
      case "purple":
        return "bg-purple-300";
      default:
        return "bg-yellow-300";
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose}></div>
      <div className="fixed right-0 top-0 bottom-0 w-[380px] bg-white shadow-lg z-50 flex flex-col">
        <div className="p-4 border-b border-black/10 flex justify-between items-center">
          <h2 className="font-medium">Highlights</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-full hover:bg-black/5"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 border-b border-black/10">
          <p className="text-sm text-black/70 italic">{articleTitle}</p>
          <p className="text-xs text-black/60 mt-1">
            {highlights.length} highlights
          </p>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {highlights.length === 0 ? (
            <div className="text-center text-black/60 py-8">
              <p>No highlights yet</p>
              <p className="text-xs mt-2">
                Select text in the article to highlight it
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {highlights.map((highlight) => (
                <div
                  key={highlight.id}
                  className="border border-black/10 rounded-md p-3"
                >
                  <div className="flex justify-between items-start">
                    <div
                      className={`w-3 h-3 rounded-full mt-1 flex-shrink-0 ${getColorClass(
                        highlight.color
                      )}`}
                    ></div>
                    <div className="flex-1 mx-2">
                      <p className="text-sm">&quot;{highlight.text}&quot;</p>
                      {highlight.note && (
                        <div className="mt-2 p-2 bg-black/5 rounded text-xs">
                          {highlight.note}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => onEdit(highlight.id)}
                        className="p-1 text-black/60 hover:text-black hover:bg-black/5 rounded"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        onClick={() => onDelete(highlight.id)}
                        className="p-1 text-black/60 hover:text-red-600 hover:bg-black/5 rounded"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
