"use client";
import { useState } from "react";
import { X, Rss, Plus } from "lucide-react";
import AxiosInstance from "../lib/axiosInstance";
import { getCookie } from "cookies-next";

export default function FeedModal({ isOpen, onClose, onFeedAdded }) {
  const [feedUrl, setFeedUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [progress, setProgress] = useState(0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!feedUrl.trim()) return;

    const token = getCookie("token");
    if (!token) {
      setError("You must be logged in to add feeds");
      return;
    }

    setIsLoading(true);
    setError("");
    setProgress(0);

    try {
      // Step 1: Fetch the RSS feed using a proxy
      setProgress(10);
      const proxyUrl = "/api/proxy?url=" + encodeURIComponent(feedUrl.trim());
      const fetchResponse = await fetch(proxyUrl);
      if (!fetchResponse.ok) {
        throw new Error(
          `Failed to fetch RSS feed: ${fetchResponse.statusText}`
        );
      }

      const responseJson = await fetchResponse.json();
      const rssText = responseJson.contents;

      // Step 2: Parse the RSS feed
      setProgress(20);
      const parser = new DOMParser();
      const rssDoc = parser.parseFromString(rssText, "application/xml");

      // Extract global feed details
      const feedTitle =
        rssDoc.querySelector("channel > title")?.textContent || "No Title";
      const feedDescription =
        rssDoc.querySelector("channel > description")?.textContent ||
        "No Description";
      const feedLink = rssDoc.querySelector("channel > link");
      const href =
        feedLink?.getAttribute("href") || feedLink?.textContent || "No Link";

      console.log("Feed Metadata:", { feedTitle, feedDescription, href });

      // Step 3: Add feed to the backend
      setProgress(30);
      const addFeedResponse = await AxiosInstance.post(
        "/feeds",
        {
          feed_url: feedUrl.trim(),
          title: feedTitle,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      console.log("Feed added:", addFeedResponse.data);
      const newFeedId = addFeedResponse.data.id;

      // Step 4: Update the feed metadata in the backend
      setProgress(40);
      await AxiosInstance.put(
        `/feeds/${newFeedId}`,
        {
          title: feedTitle,
          description: feedDescription,
          link: href,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      // Step 5: Extract articles
      setProgress(50);
      const items = rssDoc.querySelectorAll("item");
      const articles = Array.from(items).map((item) => ({
        title: item.querySelector("title")?.textContent || "No Title",
        link: item.querySelector("link")?.textContent || "No Link",
        description:
          item.querySelector("description")?.textContent || "No Description",
        pubDate: item.querySelector("pubDate")?.textContent || null,
      }));

      console.log("Parsed Articles:", articles);

      // Limit articles to parse further (get 6 latest)
      const links = articles.slice(0, 6).map((article) => article.link);

      // Step 6: Parse individual articles
      setProgress(60);
      const parsedData = [];
      for (let i = 0; i < links.length; i++) {
        const link = links[i];
        try {
          const parseResponse = await fetch("/api/parse", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url: link }),
          });

          if (!parseResponse.ok) {
            console.error(`Failed to parse article: ${link}`);
            continue;
          }

          const data = await parseResponse.json();
          parsedData.push({
            title: data.title,
            lead_image: data.lead_image_url,
            content: data.content,
            date_published: data.date_published,
            url: data.url || link,
            domain: data.domain || "www.google.com",
            excerpt: data.excerpt || "",
            word_count: data.word_count || "",
            author: data.author || "",
          });

          // Update progress for each article parsed
          setProgress(60 + (i + 1) * (30 / links.length));
        } catch (error) {
          console.error(`Failed to parse article: ${link}`, error);
          continue;
        }
      }

      // Step 7: Save each article individually to avoid batch failure
      setProgress(90);
      for (const article of parsedData) {
        try {
          await AxiosInstance.post(
            "/articles/saveArticlesFeed",
            {
              feed_id: newFeedId,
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

      setProgress(100);

      // Call the callback with the complete feed data
      onFeedAdded({
        id: newFeedId,
        title: feedTitle,
        feed_url: feedUrl.trim(),
        description: feedDescription,
        link: href,
      });

      setFeedUrl("");
      onClose();
    } catch (err) {
      console.error("Feed addition error:", err);
      if (err.response?.status === 401) {
        setError("Authentication failed. Please log in again.");
      } else if (err.response?.status === 422) {
        setError(err.response?.data?.message || "Invalid feed URL");
      } else {
        setError(err.message || "Failed to add feed. Please try again.");
      }
    } finally {
      setIsLoading(false);
      setProgress(0);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setFeedUrl("");
      setError("");
      setProgress(0);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-6 border-b border-black/10">
          <div className="flex items-center">
            <Rss size={20} className="mr-2 text-black/70" />
            <h2
              className="text-lg font-medium"
              style={{ fontFamily: "'Playfair Display', serif" }}
            >
              Add RSS Feed
            </h2>
          </div>
          <button
            onClick={handleClose}
            className="p-1 hover:bg-black/5 rounded-full transition-colors"
          >
            <X size={20} className="text-black/60" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          <div className="mb-4">
            <label
              htmlFor="feedUrl"
              className="block text-sm font-medium text-black/80 mb-2"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              RSS Feed URL
            </label>
            <input
              type="url"
              id="feedUrl"
              value={feedUrl}
              onChange={(e) => setFeedUrl(e.target.value)}
              placeholder="https://example.com/feed.xml"
              className="w-full px-3 py-2 border border-black/20 rounded-md focus:outline-none focus:ring-1 focus:ring-black/30 focus:border-black/30"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
              required
            />
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md">
              <p
                className="text-sm text-red-600"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                {error}
              </p>
            </div>
          )}

          {isLoading && (
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span
                  className="text-sm text-black/70"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  Processing feed...
                </span>
                <span
                  className="text-sm text-black/70"
                  style={{ fontFamily: "'DM Sans', sans-serif" }}
                >
                  {progress}%
                </span>
              </div>
              <div className="w-full bg-black/10 rounded-full h-2">
                <div
                  className="bg-black h-2 rounded-full transition-all duration-300"
                  style={{ width: `${progress}%` }}
                ></div>
              </div>
              <p
                className="text-xs text-black/60 mt-2"
                style={{ fontFamily: "'DM Sans', sans-serif" }}
              >
                {progress < 20 && "Fetching RSS feed..."}
                {progress >= 20 && progress < 50 && "Parsing feed metadata..."}
                {progress >= 50 && progress < 90 && "Scraping articles..."}
                {progress >= 90 && "Saving to database..."}
              </p>
            </div>
          )}

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isLoading}
              className="px-4 py-2 text-sm border border-black/20 rounded-md hover:bg-black/5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading || !feedUrl.trim()}
              className="px-4 py-2 text-sm bg-black text-white rounded-md hover:bg-black/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center"
              style={{ fontFamily: "'DM Sans', sans-serif" }}
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2"></div>
                  Processing...
                </>
              ) : (
                <>
                  <Plus size={16} className="mr-2" />
                  Add Feed
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
