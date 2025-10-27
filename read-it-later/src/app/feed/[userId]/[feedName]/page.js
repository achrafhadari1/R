"use client";
import { useState, useEffect } from "react";
import AxiosInstance from "@/lib/axiosInstance";
import { getCookie } from "cookies-next";
import { useRouter } from "next/navigation";
import { useParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ExternalLink,
  RefreshCw,
} from "lucide-react";
import { format } from "date-fns";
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
import { AppSidebar } from "@/components/app-sidebar";

export default function Feed() {
  const router = useRouter();
  const params = useParams();
  const feedId = decodeURIComponent(params.feedName);
  const [articles, setArticles] = useState([]);
  const [feedData, setFeedData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshProgress, setRefreshProgress] = useState(0);
  const [refreshStep, setRefreshStep] = useState("");
  const [refreshResults, setRefreshResults] = useState(null);

  // Fetch articles when the component mounts
  useEffect(() => {
    if (feedId) {
      fetchFeed(feedId);
      fetchArticles(feedId);
    }
  }, [feedId]);

  const handleArticleClick = (articleId, title) => {
    const formattedTitle = title.replace(/\s+/g, "-").toLowerCase();
    router.push(`/article/${articleId}+${formattedTitle}`);
  };

  const fetchArticles = async (feedId) => {
    try {
      const token = getCookie("token");
      const response = await AxiosInstance.get(`/feeds/${feedId}/articles`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const sortedArticles = response.data.sort((a, b) => {
        return new Date(b.created_at) - new Date(a.created_at);
      });

      setArticles(sortedArticles);
    } catch (error) {
      console.error("Error fetching articles:", error);
    }
  };

  const fetchFeed = async (feedId) => {
    try {
      const token = getCookie("token");
      const response = await AxiosInstance.get(`/feeds/${feedId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setFeedData(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching feed data:", error);
      setLoading(false);
    }
  };

  const refreshFeed = async () => {
    if (!feedData || refreshing) return;

    setRefreshing(true);
    setRefreshProgress(0);
    setRefreshStep("Initializing...");
    setRefreshResults(null);

    try {
      const token = getCookie("token");

      // Step 1: Fetch RSS feed using proxy
      setRefreshStep("Fetching RSS feed...");
      setRefreshProgress(10);
      const proxyUrl =
        "/api/proxy?url=" + encodeURIComponent(feedData.feed_url);
      const rssResponse = await fetch(proxyUrl);

      if (!rssResponse.ok) {
        throw new Error("Failed to fetch RSS feed");
      }

      const rssData = await rssResponse.json();
      const rssText = rssData.contents;

      // Step 2: Parse RSS XML
      setRefreshStep("Parsing RSS feed...");
      setRefreshProgress(25);
      const parser = new DOMParser();
      const xmlDoc = parser.parseFromString(rssText, "text/xml");
      const items = xmlDoc.querySelectorAll("item");

      const articles = Array.from(items).map((item) => ({
        title: item.querySelector("title")?.textContent || "No Title",
        link: item.querySelector("link")?.textContent || "",
        description:
          item.querySelector("description")?.textContent || "No Description",
        pubDate: item.querySelector("pubDate")?.textContent || null,
      }));

      // Step 3: Get existing articles to check for duplicates
      setRefreshStep("Checking for duplicates...");
      setRefreshProgress(40);
      const existingResponse = await AxiosInstance.get(
        `/feeds/${feedId}/articles`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const existingUrls = new Set(
        existingResponse.data.map((article) => article.url)
      );

      // Step 4: Filter out existing articles and limit to 6 latest new ones
      const newArticles = articles
        .filter((article) => !existingUrls.has(article.link))
        .slice(0, 6);

      if (newArticles.length === 0) {
        setRefreshStep("Complete");
        setRefreshProgress(100);
        setRefreshResults({ newCount: 0, message: "No new articles found" });
        setTimeout(() => {
          setRefreshing(false);
          setRefreshResults(null);
        }, 2000);
        return;
      }

      // Step 5: Parse individual new articles
      setRefreshStep(`Found ${newArticles.length} new articles. Parsing...`);
      setRefreshProgress(50);
      const parsedData = [];
      for (let i = 0; i < newArticles.length; i++) {
        const article = newArticles[i];
        setRefreshStep(`Parsing article ${i + 1} of ${newArticles.length}...`);
        setRefreshProgress(50 + (i / newArticles.length) * 25);

        try {
          const parseResponse = await fetch("/api/parse", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: article.link }),
          });

          if (!parseResponse.ok) {
            console.error(`Failed to parse article: ${article.link}`);
            continue;
          }

          const data = await parseResponse.json();
          parsedData.push({
            title: data.title,
            lead_image: data.lead_image_url,
            content: data.content,
            date_published: data.date_published,
            url: data.url || article.link,
            domain: data.domain || "www.google.com",
            excerpt: data.excerpt || "",
            word_count: data.word_count || "",
            author: data.author || "",
          });
        } catch (error) {
          console.error(`Failed to parse article: ${article.link}`, error);
          continue;
        }
      }

      // Step 6: Save new articles
      setRefreshStep("Saving articles to database...");
      setRefreshProgress(80);
      for (let i = 0; i < parsedData.length; i++) {
        const article = parsedData[i];
        setRefreshStep(`Saving article ${i + 1} of ${parsedData.length}...`);
        try {
          await AxiosInstance.post(
            "/articles/saveArticlesFeed",
            {
              feed_id: feedId,
              articles: [article],
            },
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          );
        } catch (error) {
          console.error(`Failed to save article: ${article.title}`, error);
          continue;
        }
      }

      // Step 7: Refresh the articles list
      setRefreshStep("Updating article list...");
      setRefreshProgress(95);
      await fetchArticles(feedId);

      setRefreshStep("Complete!");
      setRefreshProgress(100);
      setRefreshResults({
        newCount: parsedData.length,
        message: `Successfully added ${parsedData.length} new article${
          parsedData.length !== 1 ? "s" : ""
        }`,
      });

      // Auto-close after 3 seconds
      setTimeout(() => {
        setRefreshing(false);
        setRefreshResults(null);
      }, 3000);
    } catch (error) {
      console.error("Error refreshing feed:", error);
      setRefreshStep("Error occurred");
      setRefreshResults({
        newCount: 0,
        message: `Error: ${error.message}`,
        isError: true,
      });
      setTimeout(() => {
        setRefreshing(false);
        setRefreshResults(null);
      }, 3000);
    }
  };

  // Group articles by date for the bottom section
  const groupArticlesByDate = (articleList) => {
    return articleList.slice(6).reduce((acc, article) => {
      const date = new Date(article.created_at);
      const formattedDate = date.toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
      });

      if (!acc[formattedDate]) {
        acc[formattedDate] = [];
      }
      acc[formattedDate].push(article);
      return acc;
    }, {});
  };

  const groupedArticles = groupArticlesByDate(articles);
  const sortedDates = Object.keys(groupedArticles).sort(
    (a, b) => new Date(b).getTime() - new Date(a).getTime()
  );

  if (loading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex flex-col items-center justify-center min-h-screen">
            <div className="w-10 h-10 border-2 border-black/20 border-t-black rounded-full animate-spin"></div>
            <p className="mt-4 text-black/60">Loading feed...</p>
          </div>
        </SidebarInset>
      </SidebarProvider>
    );
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        {/* Header */}
        <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden md:block">
                <BreadcrumbLink className="ubuntu-regular">
                  Feeds
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden md:block" />
              <BreadcrumbItem>
                <BreadcrumbPage className="text-[1.2rem] ubuntu-medium">
                  {feedData?.title || "Feed"}
                </BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <div className="ml-auto flex gap-2">
            <button
              onClick={refreshFeed}
              disabled={refreshing}
              className="text-sm border border-black/20 px-3 py-1 rounded hover:bg-black/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              <RefreshCw
                size={14}
                className={refreshing ? "animate-spin" : ""}
              />
              {refreshing ? "Refreshing..." : "Refresh"}
            </button>
          </div>
        </header>

        <div
          className="min-h-screen bg-white"
          style={{ fontFamily: "'DM Sans', sans-serif" }}
        >
          {/* Feed Title Section */}
          <div className="w-4/5 mx-auto my-12">
            <div className="flex flex-col gap-4">
              <hr className="border-black/20" />
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-5xl md:text-6xl text-center font-serif"
              >
                {feedData?.title || "Feed"}
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="text-center text-black/70"
              >
                {feedData?.description || "Loading feed description..."}
              </motion.p>
              <div className="text-center text-black/60 text-sm flex items-center justify-center gap-2">
                <CalendarDays size={14} />
                {articles.length > 0 &&
                  new Date(articles[0].created_at).toLocaleDateString()}
              </div>
              <div className="border-t-2 border-b-2 border-black w-full py-1"></div>
            </div>
          </div>

          {/* Featured Articles - 3 Column Layout */}
          {articles.length > 0 && (
            <div className="w-[94%] mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 mb-12">
              {/* Left Column */}
              <div className="md:col-span-3">
                {articles.slice(1, 3).map((article, index) => (
                  <div key={index} className="mb-8">
                    <hr className="border-black/20" />
                    <div className="flex pt-4 pb-4">
                      <div className="w-2/3 pr-4">
                        <h3
                          onClick={() =>
                            handleArticleClick(article.id, article.title)
                          }
                          className="font-serif text-lg mb-2 hover:underline cursor-pointer px-2"
                          style={{ fontFamily: "'Playfair Display', serif" }}
                        >
                          {article.title}
                        </h3>
                        <p className="text-black/70 text-sm line-clamp-3 px-2">
                          {article.excerpt}
                        </p>
                        <button
                          onClick={() =>
                            handleArticleClick(article.id, article.title)
                          }
                          className="mt-4 flex items-center justify-center gap-2 bg-black text-white px-4 py-2 mx-2 hover:bg-black/90 transition-colors"
                        >
                          <span>Read</span>
                          <ArrowRight size={16} />
                        </button>
                      </div>
                      <div className="w-1/3">
                        <img
                          src={article.lead_image || "/placeholder.svg"}
                          alt={article.title}
                          className="w-full h-32 object-cover"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Center Column - Main Article */}
              <div className="md:col-span-6 border border-black p-4">
                <img
                  src={articles[0].lead_image || "/placeholder.svg"}
                  alt={articles[0].title}
                  className="w-full h-80 object-cover mb-4"
                />
                <div className="inline-block px-2 py-1 border border-black/20 text-xs text-black/70 mb-2">
                  Featured
                </div>
                <h2
                  onClick={() =>
                    handleArticleClick(articles[0].id, articles[0].title)
                  }
                  className="font-serif text-3xl mb-4 hover:underline cursor-pointer"
                  style={{ fontFamily: "'Playfair Display', serif" }}
                >
                  {articles[0].title}
                </h2>
                <p className="text-black/80">{articles[0].excerpt}</p>
              </div>

              {/* Right Column */}
              <div className="md:col-span-3">
                {articles.slice(3, 6).map((article, index) => (
                  <div key={index} className="mb-6">
                    <hr className="border-black/20" />
                    <div className="flex justify-between pt-4">
                      <h3
                        onClick={() =>
                          handleArticleClick(article.id, article.title)
                        }
                        className="font-serif text-lg w-3/5 hover:underline cursor-pointer"
                        style={{ fontFamily: "'Playfair Display', serif" }}
                      >
                        {article.title}
                      </h3>
                      <img
                        src={article.lead_image || "/placeholder.svg"}
                        alt={article.title}
                        className="w-2/5 h-28 object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Articles by Date */}
          {articles.length > 6 && (
            <div className="w-[94%] mx-auto">
              {sortedDates.map((date, idx) => (
                <div key={idx} className="mb-12">
                  {/* Date Header */}
                  <div className="flex items-center gap-4 my-8">
                    <div className="h-[1px] bg-black flex-grow"></div>
                    <h2 className="text-2xl font-serif text-black uppercase whitespace-nowrap">
                      {date}
                    </h2>
                    <div className="h-[1px] bg-black flex-grow"></div>
                  </div>

                  {/* Grid of Articles */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
                    {groupedArticles[date].map((article, index) => (
                      <div
                        key={index}
                        className={`flex flex-col ${
                          index < groupedArticles[date].length - 1
                            ? "border-r border-black/10 pr-4"
                            : ""
                        }`}
                      >
                        <img
                          src={article.lead_image || "/placeholder.svg"}
                          alt={article.title}
                          className="w-full h-40 object-cover mb-4"
                        />
                        <h3
                          onClick={() =>
                            handleArticleClick(article.id, article.title)
                          }
                          className="font-serif text-lg mb-2 hover:underline cursor-pointer"
                          style={{ fontFamily: "'Playfair Display', serif" }}
                        >
                          {article.title}
                        </h3>
                        <p className="text-black/70 text-sm line-clamp-3">
                          {article.excerpt}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* No Articles Message */}
          {articles.length === 0 && !loading && (
            <div className="text-center py-12">
              <p className="text-black/60">No articles found for this feed.</p>
            </div>
          )}

          {/* Refresh Progress Modal */}
          {refreshing && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
              <div className="bg-white rounded-lg p-6 w-96 max-w-[90vw]">
                <div className="text-center mb-4">
                  <h3 className="text-lg font-medium mb-2">Refreshing Feed</h3>
                  <p className="text-sm text-black/70">{refreshStep}</p>
                </div>

                {/* Progress Bar */}
                <div className="w-full bg-black/10 rounded-full h-2 mb-4">
                  <div
                    className="bg-black h-2 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${refreshProgress}%` }}
                  ></div>
                </div>

                {/* Progress Percentage */}
                <div className="text-center text-sm text-black/60 mb-4">
                  {refreshProgress}%
                </div>

                {/* Results */}
                {refreshResults && (
                  <div
                    className={`text-center p-3 rounded ${
                      refreshResults.isError
                        ? "bg-red-50 text-red-700"
                        : "bg-green-50 text-green-700"
                    }`}
                  >
                    <p className="text-sm font-medium">
                      {refreshResults.message}
                    </p>
                    {refreshResults.newCount > 0 && (
                      <p className="text-xs mt-1">
                        {refreshResults.newCount} new article
                        {refreshResults.newCount !== 1 ? "s" : ""} added
                      </p>
                    )}
                  </div>
                )}

                {/* Spinning Icon */}
                {!refreshResults && (
                  <div className="flex justify-center">
                    <RefreshCw
                      size={20}
                      className="animate-spin text-black/60"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
