import { createContext, useContext, useEffect, useState } from "react";

const UIContext = createContext();

export function UIProvider({ children }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [subscriptions, setSubscriptions] = useState(() => {
    try {
      const saved = localStorage.getItem("studytube-subscriptions");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "studytube-subscriptions",
      JSON.stringify(subscriptions)
    );
  }, [subscriptions]);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);

  const isSubscribed = (channelName) =>
    subscriptions.some((ch) => ch.name === channelName);

  const toggleSubscribe = (channel) => {
    if (!channel?.name) return;
    setSubscriptions((prev) => {
      const exists = prev.some((ch) => ch.name === channel.name);
      if (exists) {
        return prev.filter((ch) => ch.name !== channel.name);
      }
      return [
        ...prev,
        {
          id: channel.id || channel.name,
          name: channel.name,
          avatarUrl: channel.avatarUrl || channel.thumbnailUrl || null,
        },
      ];
    });
  };

  return (
    <UIContext.Provider
      value={{
        sidebarOpen,
        setSidebarOpen,
        toggleSidebar,
        subscriptions,
        isSubscribed,
        toggleSubscribe,
      }}
    >
      {children}
    </UIContext.Provider>
  );
}

export const useUI = () => useContext(UIContext);