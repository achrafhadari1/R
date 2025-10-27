"use client";

import AxiosInstance from "@/lib/axiosInstance";
import { createContext, useEffect, useState } from "react";
import { getCookie } from "cookies-next";

export const AppContext = createContext();

export default function AppProvider({ children }) {
  const [token, setToken] = useState(getCookie("token"));
  const [user, setUser] = useState({});
  const [loading, setLoading] = useState(true); // Add a loading state
  const [feeds, setFeeds] = useState([]);
  const [feedsLoading, setFeedsLoading] = useState(false);

  async function getUser() {
    try {
      const res = await AxiosInstance.get("/user", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = res.data;
      setUser(data); // Set the user data
      console.log("User data fetched:", data);
    } catch (error) {
      console.error("Error fetching user data:", error);
    } finally {
      setLoading(false); // End loading state
    }
  }

  async function fetchFeeds() {
    if (feedsLoading || !token) return; // Prevent multiple simultaneous requests

    setFeedsLoading(true);
    try {
      const response = await AxiosInstance.get("/feeds", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const fetchedFeeds = response.data.map((feed) => ({
        id: feed.id,
        title: feed.title,
        url: feed.feed_url,
      }));

      setFeeds(fetchedFeeds);
      console.log("Feeds fetched:", fetchedFeeds);
    } catch (error) {
      console.error("Error fetching feeds:", error);
    } finally {
      setFeedsLoading(false);
    }
  }

  useEffect(() => {
    if (token) {
      getUser();
      fetchFeeds(); // Also fetch feeds when user is authenticated
    } else {
      setLoading(false); // If no token, end loading immediately
    }
  }, [token]);

  return (
    <AppContext.Provider
      value={{
        token,
        setToken,
        user,
        loading,
        setUser,
        feeds,
        feedsLoading,
        fetchFeeds,
        setFeeds,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
