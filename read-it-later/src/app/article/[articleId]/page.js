"use client";

import { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  MoreHorizontal,
  Highlighter,
  FileCheck,
  Archive,
  ArchiveRestore,
  ExternalLink,
  Clock,
  Calendar,
} from "lucide-react";
import AxiosInstance from "../../../lib/axiosInstance";
import { format } from "date-fns";
import { getCookie } from "cookies-next";
import HighlightColorPicker from "../components/HighlightColorPicker";
import HighlightNoteEditor from "../components/HighlightNoteEditor";
import HighlightsDrawer from "../components/HighlightsDrawer";
import { createHighlight } from "../../types/highlights.js";

export default function Article() {
  const params = useParams();
  const router = useRouter();
  const articleId = decodeURIComponent(params.articleId);
  const [id, title] = articleId.split("+");

  // Article state
  const [article, setArticle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Highlighting state
  const [highlights, setHighlights] = useState([]);
  const [selectedText, setSelectedText] = useState("");
  const [selectionRange, setSelectionRange] = useState(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [currentHighlight, setCurrentHighlight] = useState(null);

  const [showHighlightsDrawer, setShowHighlightsDrawer] = useState(false);

  // UI state
  const [readingProgress, setReadingProgress] = useState(0);

  // Refs
  const contentRef = useRef(null);
  const highlightIdCounter = useRef(1);

  // Load fonts
  useEffect(() => {
    const linkPlayfair = document.createElement("link");
    linkPlayfair.href =
      "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700&display=swap";
    linkPlayfair.rel = "stylesheet";
    document.head.appendChild(linkPlayfair);

    const linkDMSans = document.createElement("link");
    linkDMSans.href =
      "https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap";
    linkDMSans.rel = "stylesheet";
    document.head.appendChild(linkDMSans);
  }, []);

  // Fetch article data and highlights
  useEffect(() => {
    const fetchArticle = async () => {
      try {
        const token = getCookie("token");
        const [articleResponse, highlightsResponse] = await Promise.all([
          AxiosInstance.get(`/articles/${id}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
          AxiosInstance.get(`/articles/${id}/highlights`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }).catch(() => ({ data: [] })), // If highlights fail, continue with empty array
        ]);

        setArticle(articleResponse.data.article);

        // Convert backend highlights to frontend format
        const backendHighlights = highlightsResponse.data || [];
        const frontendHighlights = backendHighlights.map((h) => ({
          id: h.id,
          text: h.highlighted_text,
          color: h.color,
          articleId: h.article_id,
          note: h.note || "",
          createdAt: new Date(h.created_at),
        }));
        setHighlights(frontendHighlights);

        setIsLoading(false);
      } catch (error) {
        console.error("Error fetching article:", error);
        setError("Failed to load article");
        setIsLoading(false);
      }
    };

    if (id) {
      fetchArticle();
    }
  }, [id]);

  // Handle text selection for highlighting
  useEffect(() => {
    const handleSelection = () => {
      const selection = window.getSelection();
      if (selection.rangeCount > 0 && !selection.isCollapsed) {
        const range = selection.getRangeAt(0);
        const text = selection.toString().trim();

        if (
          text.length > 0 &&
          contentRef.current?.contains(range.commonAncestorContainer)
        ) {
          setSelectedText(text);
          setSelectionRange(range.cloneRange());
          setShowColorPicker(true);
        }
      } else {
        setShowColorPicker(false);
        setSelectedText("");
        setSelectionRange(null);
      }
    };

    document.addEventListener("mouseup", handleSelection);
    document.addEventListener("keyup", handleSelection);

    return () => {
      document.removeEventListener("mouseup", handleSelection);
      document.removeEventListener("keyup", handleSelection);
    };
  }, []);

  // Reading progress tracking
  useEffect(() => {
    let progressSaveTimeout;

    const handleScroll = () => {
      const scrollTop = window.pageYOffset;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      const progress = (scrollTop / docHeight) * 100;
      const newProgress = Math.min(100, Math.max(0, progress));
      setReadingProgress(newProgress);

      // Debounce progress saving to avoid too many API calls
      clearTimeout(progressSaveTimeout);
      progressSaveTimeout = setTimeout(() => {
        updateReadingProgress(newProgress);
      }, 2000); // Save progress after 2 seconds of no scrolling
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(progressSaveTimeout);
    };
  }, [id]);

  // Set initial reading progress from database
  useEffect(() => {
    if (article?.progress) {
      setReadingProgress(article.progress);
      // Scroll to the saved position
      setTimeout(() => {
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        const scrollPosition = (article.progress / 100) * docHeight;
        window.scrollTo({ top: scrollPosition, behavior: "smooth" });
      }, 500); // Wait for content to load
    }
  }, [article]);

  // Highlight functions
  const handleColorSelect = async (color) => {
    if (selectedText && selectionRange) {
      try {
        const token = getCookie("token");

        // Save highlight to backend
        const response = await AxiosInstance.post(
          `/articles/${id}/highlights`,
          {
            highlighted_text: selectedText,
            color: color,
            note: "",
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        // Convert backend response to frontend format
        const backendHighlight = response.data;
        const highlight = {
          id: backendHighlight.id,
          text: backendHighlight.highlighted_text,
          color: backendHighlight.color,
          articleId: backendHighlight.article_id,
          note: backendHighlight.note || "",
          createdAt: new Date(backendHighlight.created_at),
        };

        setHighlights((prev) => [...prev, highlight]);

        // Apply highlight to DOM
        applyHighlightToDOM(selectionRange, color, highlight.id);

        setShowColorPicker(false);
        setSelectedText("");
        setSelectionRange(null);

        // Clear selection
        window.getSelection().removeAllRanges();
      } catch (error) {
        console.error("Error saving highlight:", error);
        // Still apply highlight locally even if backend fails
        const highlight = createHighlight(
          Date.now(), // Use timestamp as temporary ID
          selectedText,
          color,
          id
        );

        setHighlights((prev) => [...prev, highlight]);
        applyHighlightToDOM(selectionRange, color, highlight.id);

        setShowColorPicker(false);
        setSelectedText("");
        setSelectionRange(null);
        window.getSelection().removeAllRanges();
      }
    }
  };

  const applyHighlightToDOM = (range, color, highlightId) => {
    try {
      const span = document.createElement("span");
      span.className = `highlight highlight-${color}`;
      span.setAttribute("data-highlight-id", highlightId);
      span.style.cursor = "pointer";

      range.surroundContents(span);

      // Add click handler for editing highlights
      span.addEventListener("click", (e) => {
        e.stopPropagation();
        const highlight = highlights.find(
          (h) => h.id === parseInt(highlightId)
        );
        if (highlight) {
          setCurrentHighlight(highlight);
          setNoteEditorPosition({
            top: e.pageY + 10,
            left: e.pageX,
          });
          setShowNoteEditor(true);
        }
      });
    } catch (error) {
      console.error("Error applying highlight:", error);
    }
  };

  const handleAddNote = () => {
    setShowNoteEditor(true);
    setShowColorPicker(false);
  };

  const handleSaveNote = async (note) => {
    if (currentHighlight) {
      try {
        const token = getCookie("token");

        // Update note in backend
        await AxiosInstance.put(
          `/articles/highlights/${currentHighlight.id}/note`,
          {
            note: note,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        // Update local state
        setHighlights((prev) =>
          prev.map((h) => (h.id === currentHighlight.id ? { ...h, note } : h))
        );
      } catch (error) {
        console.error("Error updating note:", error);
        // Still update locally even if backend fails
        setHighlights((prev) =>
          prev.map((h) => (h.id === currentHighlight.id ? { ...h, note } : h))
        );
      }
    } else if (selectedText && selectionRange) {
      // Create new highlight with note
      try {
        const token = getCookie("token");

        // Save highlight with note to backend
        const response = await AxiosInstance.post(
          `/articles/${id}/highlights`,
          {
            highlighted_text: selectedText,
            color: "yellow", // default color
            note: note,
          },
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        // Convert backend response to frontend format
        const backendHighlight = response.data;
        const highlight = {
          id: backendHighlight.id,
          text: backendHighlight.highlighted_text,
          color: backendHighlight.color,
          articleId: backendHighlight.article_id,
          note: backendHighlight.note || "",
          createdAt: new Date(backendHighlight.created_at),
        };

        setHighlights((prev) => [...prev, highlight]);
        applyHighlightToDOM(selectionRange, "yellow", highlight.id);

        setSelectedText("");
        setSelectionRange(null);
        window.getSelection().removeAllRanges();
      } catch (error) {
        console.error("Error saving highlight with note:", error);
        // Still create highlight locally even if backend fails
        const highlight = createHighlight(
          Date.now(), // Use timestamp as temporary ID
          selectedText,
          "yellow",
          id,
          note
        );

        setHighlights((prev) => [...prev, highlight]);
        applyHighlightToDOM(selectionRange, "yellow", highlight.id);

        setSelectedText("");
        setSelectionRange(null);
        window.getSelection().removeAllRanges();
      }
    }

    setShowNoteEditor(false);
    setCurrentHighlight(null);
  };

  const handleDeleteHighlight = async (highlightId) => {
    try {
      const token = getCookie("token");

      // Delete from backend
      await AxiosInstance.delete(`/highlights/${highlightId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      // Remove from local state
      setHighlights((prev) => prev.filter((h) => h.id !== highlightId));

      // Remove from DOM
      const highlightElement = document.querySelector(
        `[data-highlight-id="${highlightId}"]`
      );
      if (highlightElement) {
        const parent = highlightElement.parentNode;
        parent.replaceChild(
          document.createTextNode(highlightElement.textContent),
          highlightElement
        );
        parent.normalize();
      }
    } catch (error) {
      console.error("Error deleting highlight:", error);
      // Still remove locally even if backend fails
      setHighlights((prev) => prev.filter((h) => h.id !== highlightId));

      const highlightElement = document.querySelector(
        `[data-highlight-id="${highlightId}"]`
      );
      if (highlightElement) {
        const parent = highlightElement.parentNode;
        parent.replaceChild(
          document.createTextNode(highlightElement.textContent),
          highlightElement
        );
        parent.normalize();
      }
    }
  };

  const handleColorChange = async (newColor) => {
    if (!currentHighlight) return;

    try {
      const token = getCookie("token");

      // Update color in backend
      await AxiosInstance.put(
        `/highlights/${currentHighlight.id}`,
        {
          color: newColor,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update local state
      setHighlights((prev) =>
        prev.map((h) =>
          h.id === currentHighlight.id ? { ...h, color: newColor } : h
        )
      );

      // Update DOM element
      const highlightElement = document.querySelector(
        `[data-highlight-id="${currentHighlight.id}"]`
      );
      if (highlightElement) {
        // Remove old color classes
        highlightElement.className = highlightElement.className.replace(
          /highlight-\w+/g,
          ""
        );
        // Add new color class
        highlightElement.classList.add(`highlight-${newColor}`);
      }

      // Update current highlight for the editor
      setCurrentHighlight((prev) => ({ ...prev, color: newColor }));
    } catch (error) {
      console.error("Error updating highlight color:", error);
    }
  };

  const handleEditHighlight = (highlightId) => {
    const highlight = highlights.find((h) => h.id === highlightId);
    if (highlight) {
      setCurrentHighlight(highlight);
      setNoteEditorPosition({
        top: window.scrollY + 200,
        left: window.innerWidth / 2 - 150,
      });
      setShowNoteEditor(true);
    }
  };

  const handleArchiveToggle = async () => {
    try {
      const token = getCookie("token");
      const endpoint = article.is_archived
        ? `/articles/${id}/unarchive`
        : `/articles/${id}/archive`;

      await AxiosInstance.put(
        endpoint,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Update local state
      setArticle((prev) => ({
        ...prev,
        is_archived: !prev.is_archived,
      }));

      // No redirect - user can continue reading
    } catch (error) {
      console.error("Error toggling archive status:", error);
    }
  };

  const updateReadingProgress = async (progress) => {
    try {
      const token = getCookie("token");
      await AxiosInstance.put(
        `/article/${id}/progress`,
        { progress: Math.round(progress) },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );
    } catch (error) {
      console.error("Error updating reading progress:", error);
    }
  };

  const getMainDomain = (url) => {
    if (!url) return "";
    try {
      const domain = new URL(url).hostname;
      return domain.replace(/^www\./, "");
    } catch {
      return url;
    }
  };

  const fixRelativeUrls = (htmlContent, baseUrl) => {
    if (!htmlContent || !baseUrl) return htmlContent;

    try {
      const base = new URL(baseUrl);
      const baseOrigin = base.origin;

      // Fix relative image URLs
      let fixedContent = htmlContent.replace(
        /src=["']([^"']+)["']/g,
        (match, url) => {
          if (url.startsWith("http") || url.startsWith("//")) {
            return match; // Already absolute
          }
          if (url.startsWith("/")) {
            return `src="${baseOrigin}${url}"`;
          }
          return `src="${baseOrigin}/${url}"`;
        }
      );

      // Fix relative link URLs
      fixedContent = fixedContent.replace(
        /href=["']([^"']+)["']/g,
        (match, url) => {
          if (
            url.startsWith("http") ||
            url.startsWith("//") ||
            url.startsWith("#")
          ) {
            return match; // Already absolute or anchor
          }
          if (url.startsWith("/")) {
            return `href="${baseOrigin}${url}"`;
          }
          return `href="${baseOrigin}/${url}"`;
        }
      );

      return fixedContent;
    } catch (error) {
      console.error("Error fixing relative URLs:", error);
      return htmlContent;
    }
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <div className="w-10 h-10 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
        <p className="mt-4 text-black/60">Loading article...</p>
      </div>
    );
  }

  if (error || !article) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <p className="text-red-600 mb-4">{error || "Article not found"}</p>
        <button
          onClick={() => router.push("/home")}
          className="px-4 py-2 bg-black text-white rounded hover:bg-black/90 transition-colors"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-white"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
    >
      {/* Reading Progress Bar */}
      <div className="fixed top-0 left-0 w-full h-1 bg-black/10 z-50">
        <motion.div
          className="h-full bg-black"
          style={{ width: `${readingProgress}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>

      {/* Header */}
      <header className="sticky top-0 bg-white/95 backdrop-blur-sm border-b border-black/10 z-40">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="p-2 hover:bg-black/5 rounded-full transition-colors"
            >
              <ArrowLeft size={20} className="text-black/70" />
            </button>

            <div className="hidden md:block">
              <div className="text-sm text-black/60">
                {article.date_published && (
                  <div className="flex items-center gap-2">
                    <Calendar size={14} />
                    {format(new Date(article.date_published), "MMM d, yyyy")}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHighlightsDrawer(true)}
              className="p-2 hover:bg-black/5 rounded-full transition-colors relative"
              title="View highlights"
            >
              <FileCheck size={20} className="text-black/70" />
              {highlights.length > 0 && (
                <span className="absolute -top-1 -right-1 bg-black text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {highlights.length}
                </span>
              )}
            </button>

            <div className="relative group">
              <button className="p-2 hover:bg-black/5 rounded-full transition-colors">
                <MoreHorizontal size={20} className="text-black/70" />
              </button>

              <div className="absolute right-0 top-full mt-2 w-48 bg-white border border-black/10 rounded-lg shadow-lg opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all">
                <button
                  onClick={handleArchiveToggle}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-black/5 transition-colors"
                >
                  {article?.is_archived ? (
                    <>
                      <ArchiveRestore size={16} className="text-black/60" />
                      Unarchive Article
                    </>
                  ) : (
                    <>
                      <Archive size={16} className="text-black/60" />
                      Archive Article
                    </>
                  )}
                </button>

                <a
                  href={article.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-black/5 transition-colors"
                >
                  <ExternalLink size={16} className="text-black/60" />
                  View Original
                </a>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Article Content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        <article className="prose prose-lg max-w-none">
          {/* Article Header */}
          <header className="mb-8 pb-8 border-b border-black/10">
            <div className="mb-4">
              <span className="inline-block px-3 py-1 bg-black/5 text-black/70 text-sm rounded-full">
                {getMainDomain(article.url)}
              </span>
            </div>

            <h1
              className="text-4xl md:text-5xl font-serif leading-tight mb-6 text-black/90"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              {article.title}
            </h1>

            {article.author && (
              <div className="flex items-center gap-4 text-black/60 mb-4">
                <span>By {article.author}</span>
                {article.date_published && (
                  <>
                    <span>•</span>
                    <div className="flex items-center gap-1">
                      <Clock size={14} />
                      <span>
                        {format(new Date(article.date_published), "h:mm a")}
                      </span>
                    </div>
                  </>
                )}
              </div>
            )}

            {article.lead_image && (
              <div className="mb-6">
                <img
                  src={article.lead_image}
                  alt={article.title}
                  className="w-full rounded-lg"
                />
              </div>
            )}
          </header>

          {/* Article Body */}
          <div
            ref={contentRef}
            className="prose prose-lg max-w-none"
            dangerouslySetInnerHTML={{
              __html: fixRelativeUrls(article.content, article.url),
            }}
          />
        </article>
      </main>

      {/* Highlight Color Picker */}
      <AnimatePresence>
        {showColorPicker && (
          <div className="fixed inset-0 flex items-center justify-center z-50">
            <HighlightColorPicker
              onColorSelect={handleColorSelect}
              onClose={() => setShowColorPicker(false)}
              onAddNote={handleAddNote}
              currentColor="yellow"
              hasNote={false}
            />
          </div>
        )}
      </AnimatePresence>

      {/* Note Editor */}
      <HighlightNoteEditor
        isOpen={showNoteEditor}
        initialNote={currentHighlight?.note || ""}
        initialColor={currentHighlight?.color || "yellow"}
        highlightText={currentHighlight?.text || selectedText}
        onSave={handleSaveNote}
        onDelete={() => handleDeleteHighlight(currentHighlight?.id)}
        onColorChange={handleColorChange}
        onClose={() => {
          setShowNoteEditor(false);
          setCurrentHighlight(null);
        }}
      />

      {/* Highlights Drawer */}
      <HighlightsDrawer
        highlights={highlights}
        isOpen={showHighlightsDrawer}
        onClose={() => setShowHighlightsDrawer(false)}
        onDelete={handleDeleteHighlight}
        onEdit={handleEditHighlight}
        articleTitle={article.title}
      />
    </div>
  );
}
