import React, { useState, useEffect } from "react";
import { X, Save, Trash2 } from "lucide-react";

export default function HighlightNoteEditor({
  isOpen,
  onClose,
  onSave,
  onDelete,
  onColorChange,
  initialNote = "",
  initialColor = "yellow",
  highlightText = "",
}) {
  const [note, setNote] = useState(initialNote);
  const [selectedColor, setSelectedColor] = useState(initialColor);

  const colors = [
    { name: "yellow", class: "bg-yellow-200", label: "Yellow" },
    { name: "green", class: "bg-green-200", label: "Green" },
    { name: "blue", class: "bg-blue-200", label: "Blue" },
    { name: "purple", class: "bg-purple-200", label: "Purple" },
  ];

  useEffect(() => {
    setNote(initialNote);
    setSelectedColor(initialColor);
  }, [initialNote, initialColor]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave(note);
    if (selectedColor !== initialColor && onColorChange) {
      onColorChange(selectedColor);
    }
    onClose();
  };

  const handleDelete = () => {
    if (onDelete) {
      onDelete();
    }
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40" onClick={onClose}></div>
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-lg w-full max-w-md">
          <div className="p-4 border-b border-black/10 flex justify-between items-center">
            <h3 className="font-medium">Edit Highlight</h3>
            <button
              onClick={onClose}
              className="p-1 rounded-full hover:bg-black/5"
            >
              <X size={18} />
            </button>
          </div>

          {highlightText && (
            <div className="p-4 border-b border-black/10">
              <p className="text-sm text-black/70 italic">
                &quot;{highlightText}&quot;
              </p>
            </div>
          )}

          {/* Color Selection */}
          <div className="p-4 border-b border-black/10">
            <h4 className="text-sm font-medium mb-3">Highlight Color</h4>
            <div className="flex gap-2">
              {colors.map((color) => (
                <button
                  key={color.name}
                  onClick={() => setSelectedColor(color.name)}
                  className={`w-8 h-8 rounded-full border-2 transition-all ${
                    selectedColor === color.name
                      ? "border-black scale-110"
                      : "border-black/20 hover:border-black/40"
                  } ${color.class}`}
                  title={color.label}
                />
              ))}
            </div>
          </div>

          <div className="p-4">
            <h4 className="text-sm font-medium mb-3">Note</h4>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add your note here..."
              className="w-full h-32 p-3 border border-black/20 rounded resize-none focus:outline-none focus:ring-1 focus:ring-black/30"
              autoFocus
            />
          </div>

          <div className="p-4 border-t border-black/10 flex justify-between">
            <button
              onClick={handleDelete}
              className="px-4 py-2 text-sm border border-red-300 text-red-600 rounded hover:bg-red-50 flex items-center gap-2"
            >
              <Trash2 size={14} />
              Delete
            </button>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm border border-black/20 rounded hover:bg-black/5"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-2 text-sm bg-black text-white rounded hover:bg-black/80 flex items-center gap-2"
              >
                <Save size={14} />
                Save
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
