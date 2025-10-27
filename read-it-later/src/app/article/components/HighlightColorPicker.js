import React from "react";

const colors = [
  { name: "yellow", class: "bg-yellow-300" },
  { name: "green", class: "bg-green-300" },
  { name: "blue", class: "bg-blue-300" },
  { name: "purple", class: "bg-purple-300" },
];

export default function HighlightColorPicker({
  onColorSelect,
  currentColor,
  onClose,
  onAddNote,
  hasNote,
}) {
  return (
    <div className="absolute z-50 bg-white shadow-lg rounded-md border border-black/10 p-2 flex flex-col gap-2 w-[180px]">
      <div className="flex gap-2 justify-between">
        {colors.map((color) => (
          <button
            key={color.name}
            className={`${
              color.class
            } w-8 h-8 rounded-full flex items-center justify-center
              ${
                currentColor === color.name
                  ? "ring-2 ring-black ring-offset-1"
                  : "hover:ring-1 hover:ring-black/30 hover:ring-offset-1"
              }`}
            onClick={() => onColorSelect(color.name)}
            aria-label={`Highlight with ${color.name}`}
          >
            {currentColor === color.name && (
              <div className="w-2 h-2 bg-black rounded-full"></div>
            )}
          </button>
        ))}
      </div>

      <div className="w-full h-px bg-black/10 my-1"></div>

      <div className="flex justify-between">
        <button
          onClick={onAddNote}
          className="text-xs px-3 py-1.5 hover:bg-black/5 rounded flex items-center gap-1.5"
        >
          {hasNote ? "Edit note" : "Add note"}
        </button>
        <button
          onClick={onClose}
          className="text-xs px-3 py-1.5 hover:bg-black/5 rounded"
        >
          Close
        </button>
      </div>
    </div>
  );
}
