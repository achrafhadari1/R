"use client";
import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import "../style/home.css";
import { AddArticle } from "./components/addArticle";
import { ArticleContainerGrid } from "./components/ArticleContainerGrid";
import AxiosInstance from "../../lib/axiosInstance";
import { RiArrowDownDoubleFill } from "react-icons/ri";
import { getCookie } from "cookies-next";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ChevronRight,
  Copy,
  ExternalLink,
  Globe,
  Menu,
  Rss,
  Search,
  X,
  Plus,
  Archive,
  ArchiveRestore,
} from "lucide-react";
import FeedModal from "../../components/FeedModal";

import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { AddFeed } from "./components/addFeed";

// Function to get domain color based on domain name
const getDomainColor = (domain) => {
  if (!domain) return "bg-black";

  const colors = [
    "bg-blue-600",
    "bg-red-600",
    "bg-green-600",
    "bg-purple-600",
    "bg-orange-600",
    "bg-teal-600",
    "bg-pink-600",
    "bg-indigo-600",
    "bg-yellow-600",
    "bg-gray-600",
    "bg-emerald-600",
    "bg-violet-600",
  ];

  // Create a simple hash from domain name
  let hash = 0;
  for (let i = 0; i < domain.length; i++) {
    hash = domain.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
};

// Function to clean domain name (remove extensions)
const cleanDomainName = (domain) => {
  if (!domain) return "";

  // Remove common extensions
  const cleanDomain = domain
    .replace(
      /\.(com|org|net|edu|gov|mil|int|co|uk|de|fr|jp|cn|au|ca|br|in|ru|it|es|nl|se|no|dk|fi|pl|be|ch|at|cz|hu|pt|gr|ie|il|za|mx|ar|cl|pe|ve|uy|py|bo|ec|co|cr|pa|gt|hn|sv|ni|cu|do|ht|jm|tt|bb|gd|lc|vc|ag|kn|dm|bs|bz|gy|sr|fk|gl|fo|is|li|mc|sm|va|ad|mt|cy|lu|si|sk|bg|ro|hr|ba|rs|me|mk|al|md|ua|by|lt|lv|ee|fi|se|no|dk)$/i,
      ""
    )
    .replace(/^www\./, "");

  return cleanDomain.charAt(0).toUpperCase() + cleanDomain.slice(1);
};

function MainContent() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [currentPage, setCurrentPage] = useState("Articles");
  const [articles, setArticles] = useState([]);
  const [archivedArticles, setArchivedArticles] = useState([]);
  const [feeds, setFeeds] = useState([]);
  const [isFeedModalOpen, setIsFeedModalOpen] = useState(false);
  const [deleteModal, setDeleteModal] = useState({
    show: false,
    type: "",
    id: null,
    title: "",
  });
  const router = useRouter();

  useEffect(() => {
    // Load fonts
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

    // Fetch articles and archived articles
    const token = getCookie("token");

    // Fetch regular articles (non-archived)
    AxiosInstance.get("/articles/non-archived", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => {
        const filteredArticles = response.data.filter(
          (article) => article.is_from_feed === 0
        );
        setArticles(filteredArticles);
      })
      .catch((error) => {
        console.error("Error fetching articles:", error);
      });

    // Fetch archived articles
    AxiosInstance.get("/articles/archived", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => {
        setArchivedArticles(response.data);
      })
      .catch((error) => {
        console.error("Error fetching archived articles:", error);
      });

    // Fetch feeds
    AxiosInstance.get("/feeds", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => {
        setFeeds(response.data);
        setIsLoading(false);
      })
      .catch((error) => {
        console.error("Error fetching feeds:", error);
        setIsLoading(false);
      });
  }, []);

  const refreshArticles = () => {
    const token = getCookie("token");
    AxiosInstance.get("/articles/non-archived", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => {
        const filteredArticles = response.data.filter(
          (article) => article.is_from_feed === 0
        );
        setArticles(filteredArticles);
      })
      .catch((error) => {
        console.error(error);
      });
  };

  const handleArticleClick = (articleId, title) => {
    const formattedTitle = title.replace(/\s+/g, "-").toLowerCase();
    router.push(`/article/${articleId}+${formattedTitle}`);
  };

  const handleFeedAdded = (newFeed) => {
    // Refresh feeds from server to get the latest data
    const token = getCookie("token");
    AxiosInstance.get("/feeds", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((response) => {
        setFeeds(response.data);
      })
      .catch((error) => {
        console.error("Error refreshing feeds:", error);
        // Fallback: add the new feed to the current list
        setFeeds((prev) => [...prev, newFeed]);
      });
  };

  const handleFeedClick = (feedId, feedTitle) => {
    setCurrentPage(feedTitle);
    router.push(`/feed/1/${feedId}`);
  };

  const handleDeleteFeed = (feedId, feedTitle, event) => {
    event.stopPropagation(); // Prevent navigation when clicking delete
    setDeleteModal({
      show: true,
      type: "feed",
      id: feedId,
      title: feedTitle || "this feed",
    });
  };

  const handleDeleteArticle = (articleId, articleTitle, event) => {
    event.stopPropagation(); // Prevent navigation when clicking delete
    setDeleteModal({
      show: true,
      type: "article",
      id: articleId,
      title: articleTitle || "this article",
    });
  };

  const confirmDelete = async () => {
    try {
      const token = getCookie("token");

      if (deleteModal.type === "feed") {
        await AxiosInstance.delete(`/feeds/${deleteModal.id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        // Remove feed from local state
        setFeeds((prev) => prev.filter((feed) => feed.id !== deleteModal.id));
      } else if (deleteModal.type === "article") {
        await AxiosInstance.delete(`/articles/${deleteModal.id}`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        // Remove article from local state
        setArticles((prev) =>
          prev.filter((article) => article.id !== deleteModal.id)
        );
        setArchivedArticles((prev) =>
          prev.filter((article) => article.id !== deleteModal.id)
        );
      }

      setDeleteModal({ show: false, type: "", id: null, title: "" });
    } catch (error) {
      console.error(`Error deleting ${deleteModal.type}:`, error);
      // You could show an error toast here instead of alert
    }
  };

  const handleArchiveArticle = async (articleId, event) => {
    event.stopPropagation(); // Prevent navigation when clicking archive
    try {
      const token = getCookie("token");

      await AxiosInstance.put(
        `/articles/${articleId}/archive`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Move article from articles to archivedArticles
      const articleToArchive = articles.find(
        (article) => article.id === articleId
      );
      if (articleToArchive) {
        setArticles((prev) =>
          prev.filter((article) => article.id !== articleId)
        );
        setArchivedArticles((prev) => [
          ...prev,
          { ...articleToArchive, is_archived: 1 },
        ]);
      }
    } catch (error) {
      console.error("Error archiving article:", error);
    }
  };

  const handleUnarchiveArticle = async (articleId, event) => {
    event.stopPropagation(); // Prevent navigation when clicking unarchive
    try {
      const token = getCookie("token");

      await AxiosInstance.put(
        `/articles/${articleId}/unarchive`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // Move article from archivedArticles to articles
      const articleToUnarchive = archivedArticles.find(
        (article) => article.id === articleId
      );
      if (articleToUnarchive) {
        setArchivedArticles((prev) =>
          prev.filter((article) => article.id !== articleId)
        );
        setArticles((prev) => [
          ...prev,
          { ...articleToUnarchive, is_archived: 0 },
        ]);
      }
    } catch (error) {
      console.error("Error unarchiving article:", error);
    }
  };

  const cancelDelete = () => {
    setDeleteModal({ show: false, type: "", id: null, title: "" });
  };
  if (isLoading) {
    return (
      <div
        className="flex flex-col items-center justify-center min-h-screen"
        style={{ fontFamily: "'DM Sans', sans-serif" }}
      >
        <div className="w-10 h-10 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
        <p
          className="mt-4 text-black/60"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          Loading articles...
        </p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-white flex"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
    >
      {/* Sidebar */}
      <div
        className={`border-r border-black/10 w-64 flex-shrink-0 transition-all duration-300 ${
          isSidebarOpen ? "translate-x-0" : "-translate-x-full"
        } fixed md:static h-full z-10 bg-white`}
      >
        <div className="p-6 min-h-screen flex flex-col h-full">
          <div className="mb-10">
            <h1
              className="text-2xl font-bold tracking-tight"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              LATR
            </h1>
          </div>

          <nav className="flex flex-col space-y-1 text-black/80">
            <div className="pt-0 pb-2">
              <h2 className="text-black/60 text-sm">Home</h2>
            </div>
            <div className="flex flex-col space-y-1 ml-2">
              <button
                className={`py-2 hover:text-black text-left ${
                  currentPage === "Articles" ? "text-black font-medium" : ""
                }`}
                onClick={() => setCurrentPage("Articles")}
              >
                Articles
              </button>
              <button
                className={`py-2 hover:text-black text-left ${
                  currentPage === "Archived Articles"
                    ? "text-black font-medium"
                    : ""
                }`}
                onClick={() => setCurrentPage("Archived Articles")}
              >
                Archived Articles
              </button>
            </div>
            <div className="pt-4 pb-2 mt-4 border-t w-full flex justify-between border-black/10">
              <h2 className="text-black/60  text-sm">Feeds</h2>
              <button
                onClick={() => setIsFeedModalOpen(true)}
                className="text-xs border border-black/20 px-2 py-1 rounded hover:bg-black/5 flex items-center gap-1"
              >
                <Plus size={12} />
                New
              </button>
            </div>
            <div className="flex flex-col space-y-1">
              {feeds.map((feed) => (
                <div
                  key={feed.id}
                  className={`py-2 hover:text-black flex items-center justify-between group ${
                    currentPage === feed.title ? "text-black font-medium" : ""
                  }`}
                >
                  <button
                    className="flex items-center text-left flex-1 min-w-0"
                    onClick={() =>
                      handleFeedClick(feed.id, feed.title || "Untitled Feed")
                    }
                  >
                    <Rss size={16} className="mr-2 flex-shrink-0" />
                    <span className="truncate text-sm">
                      {feed.title || feed.feed_url}
                    </span>
                  </button>
                  <button
                    onClick={(e) =>
                      handleDeleteFeed(feed.id, feed.title || feed.feed_url, e)
                    }
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-red-100 hover:text-red-600 rounded transition-all duration-200 ml-2 flex-shrink-0"
                    title="Delete feed"
                  >
                    <X size={14} />
                  </button>
                </div>
              ))}

              {feeds.length === 0 && (
                <div className="py-2 text-black/50 text-sm italic">
                  No feeds added yet
                </div>
              )}
            </div>
          </nav>

          <div className="mt-auto pt-4 border-t border-black/10 text-xs text-black/60">
            <div className="flex items-center">
              <span className="text-red-500 mr-1">LATR</span>
              <span>LATR@ACME.COM</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 min-h-screen">
        {/* Header */}
        <header className="border-b border-black/10 px-4 py-4 flex items-center justify-between">
          <div className="flex items-center">
            <button
              className="md:hidden mr-4"
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="hidden md:flex items-center">
              <button className="mr-4">
                <div className="w-5 h-5 border border-black/20 rounded"></div>
              </button>
              <div className="text-sm text-black/60">
                <span>Home</span>
                <span className="mx-2">&gt;</span>
                <span className="font-medium text-black">{currentPage}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Main content area */}
        <main className="px-4 md:px-8 py-8">
          {currentPage === "Archived Articles" && (
            <div className="max-w-2xl mx-auto">
              {archivedArticles.map((article) => (
                <div
                  key={article.id}
                  className="mb-6 pb-6 border-b border-black/10 cursor-pointer hover:bg-black/[0.02] p-3 -mx-3 rounded transition-colors"
                  onClick={() => handleArticleClick(article.id, article.title)}
                >
                  <div className="text-sm text-black/70 uppercase mb-1">
                    {article.author || "Unknown Author"}
                  </div>
                  <h2
                    className="text-lg font-medium mb-2"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    {article.title}
                  </h2>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <button className="p-1">
                        <Globe size={14} className="text-black/60" />
                      </button>
                      <button
                        onClick={(e) => handleUnarchiveArticle(article.id, e)}
                        className="p-1 hover:bg-black/5 rounded-full transition-colors"
                        title="Unarchive article"
                      >
                        <ArchiveRestore size={14} className="text-black/60" />
                      </button>
                      <button
                        onClick={(e) =>
                          handleDeleteArticle(article.id, article.title, e)
                        }
                        className="p-1 hover:bg-red-100 hover:text-red-600 rounded-full transition-colors"
                        title="Delete article"
                      >
                        <X
                          size={14}
                          className="text-black/60 hover:text-red-600"
                        />
                      </button>
                      {article.progress > 0 && (
                        <div className="flex items-center space-x-1">
                          <div className="w-16 h-1 bg-black/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-black/60 transition-all duration-300"
                              style={{ width: `${article.progress}%` }}
                            />
                          </div>
                          <span className="text-xs text-black/60">
                            {article.progress}%
                          </span>
                        </div>
                      )}
                    </div>
                    <span className="text-black/60 text-xs">
                      {article.word_count
                        ? `${Math.ceil(article.word_count / 200)} min read`
                        : "Unknown"}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {currentPage === "Articles" && (
            <div className="max-w-6xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {articles.map((article) => {
                  const formattedDate = article.created_at
                    ? format(new Date(article.created_at), "MMM d, yyyy")
                    : "Unknown date";

                  return (
                    <div
                      key={article.id}
                      className="group relative flex flex-col transition-all duration-300 hover:shadow-lg hover:-translate-y-1 border border-transparent hover:border-black/10 rounded-sm cursor-pointer"
                      onClick={() =>
                        handleArticleClick(article.id, article.title)
                      }
                    >
                      <div className="relative overflow-hidden">
                        {article.lead_image ? (
                          <img
                            src={article.lead_image}
                            alt={article.title}
                            className="w-full aspect-[4/3] object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <div className="w-full aspect-[4/3] bg-black/5 flex items-center justify-center">
                            <Globe size={32} className="text-black/30" />
                          </div>
                        )}
                        {article.domain && (
                          <div
                            className={`${getDomainColor(
                              article.domain
                            )} text-white px-2 py-1 text-xs inline-block absolute top-4 right-4`}
                          >
                            <span className="font-serif">
                              {cleanDomainName(article.domain)}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className="p-4 flex flex-col flex-grow">
                        <div className="text-sm text-black/70 uppercase mb-2">
                          {article.author || "Unknown Author"}
                        </div>
                        <h2
                          className="text-lg font-medium mb-3 flex-grow group-hover:text-black"
                          style={{ fontFamily: "'Playfair Display', serif" }}
                        >
                          {article.title}
                        </h2>
                        {/* Progress Bar */}
                        {article.progress > 0 && (
                          <div className="mb-3">
                            <div className="flex items-center justify-between text-xs text-black/60 mb-1">
                              <span>Reading Progress</span>
                              <span>{article.progress}%</span>
                            </div>
                            <div className="w-full h-1 bg-black/10 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-black/60 transition-all duration-300"
                                style={{ width: `${article.progress}%` }}
                              />
                            </div>
                          </div>
                        )}

                        <div className="flex items-center space-x-4 mt-auto pt-3 border-t border-black/5">
                          <button className="p-1 hover:bg-black/5 rounded-full transition-colors">
                            <Globe
                              size={16}
                              className="text-black/60 group-hover:text-black/80"
                            />
                          </button>
                          <button
                            onClick={(e) => handleArchiveArticle(article.id, e)}
                            className="p-1 hover:bg-black/5 rounded-full transition-colors"
                            title="Archive article"
                          >
                            <Archive
                              size={16}
                              className="text-black/60 group-hover:text-black/80"
                            />
                          </button>
                          <button className="p-1 hover:bg-black/5 rounded-full transition-colors">
                            <ExternalLink
                              size={16}
                              className="text-black/60 group-hover:text-black/80"
                            />
                          </button>
                          <button
                            onClick={(e) =>
                              handleDeleteArticle(article.id, article.title, e)
                            }
                            className="p-1 hover:bg-red-100 hover:text-red-600 rounded-full transition-colors"
                            title="Delete article"
                          >
                            <X
                              size={16}
                              className="text-black/60 group-hover:text-red-600"
                            />
                          </button>
                          <span className="text-black/60 text-sm ml-auto">
                            {formattedDate}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {articles.length === 0 && (
                <div className="text-center py-12">
                  <Globe size={48} className="mx-auto text-black/30 mb-4" />
                  <h3
                    className="text-lg font-medium mb-2"
                    style={{ fontFamily: "'Playfair Display', serif" }}
                  >
                    No articles yet
                  </h3>
                  <p className="text-black/60 mb-4">
                    You can start by adding some of your favorite articles.
                  </p>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Feed Modal */}
      <FeedModal
        isOpen={isFeedModalOpen}
        onClose={() => setIsFeedModalOpen(false)}
        onFeedAdded={handleFeedAdded}
      />

      {/* Delete Confirmation Modal */}
      {deleteModal.show && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl"
          >
            <div className="flex items-center mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center mr-3">
                <X size={20} className="text-red-600" />
              </div>
              <h3
                className="text-lg font-medium text-black"
                style={{ fontFamily: "'Playfair Display', serif" }}
              >
                Delete {deleteModal.type === "feed" ? "Feed" : "Article"}
              </h3>
            </div>

            <p className="text-black/70 mb-6">
              Are you sure you want to delete "{deleteModal.title}"?
              {deleteModal.type === "feed" &&
                " This will also delete all associated articles."}{" "}
              This action cannot be undone.
            </p>

            <div className="flex justify-end space-x-3">
              <button
                onClick={cancelDelete}
                className="px-4 py-2 text-black/70 hover:text-black border border-black/20 rounded hover:bg-black/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
              >
                Delete
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Add Article Button */}
      <AddArticle refreshArticles={refreshArticles} />
    </div>
  );
}

export default function Home() {
  return <MainContent />;
}
