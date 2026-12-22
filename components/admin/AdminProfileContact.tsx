"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { TelegramLink } from "@/components/profile/TelegramContact";

type ProfileContact = {
  username: string | null;
  setUsername: (username: string | null) => void;
};

const ContactContext = createContext<ProfileContact | null>(null);

export function AdminProfileContact({ username, children }: { username: string | null; children: ReactNode }) {
  const [saved, setUsername] = useState(username);
  return (
    <ContactContext.Provider value={{ username: saved, setUsername }}>
      {children}
    </ContactContext.Provider>
  );
}

export function useProfileContact() {
  return useContext(ContactContext);
}

export function AdminTelegramLink() {
  const contact = useProfileContact();
  return <TelegramLink username={contact?.username ?? null} />;
}
