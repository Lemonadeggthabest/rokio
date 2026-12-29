import Footer from "./Footer";
import "./globals.css";
import "./icons.css";
import Header from "./Header/Header";
import Sidebar from "./_sidebar/Sidebar";
import { auth } from "@/auth";
import { unreadMessageCount } from "./lib/store";

import { config } from '@fortawesome/fontawesome-svg-core'
import '@fortawesome/fontawesome-svg-core/styles.css'
config.autoAddCss = false

export const metadata = {
  title: {
    template: "%s - Rokio",
    default: "Rokio",
  },
  description: "Rokio is a place to create, customize and play together.",
}

export default async function RootLayout({ children }) {
  const session = await auth();
  const user = session?.userData ?? null;
  const unreadCount = user ? unreadMessageCount(user.id) : 0;

  return (
    <html lang="en">
      <body className="antialiased">
        <Header user={user} unreadCount={unreadCount} />
        {user ? (
          <div className="flex">
            <Sidebar user={user} />
            <div className="overflow-y-auto flex flex-col overflow-x-hidden h-[calc(100vh-42px)] flex-1">
              <div className="flex-grow">
                {children}
              </div>
              <Footer />
            </div>
          </div>
        ) : (
          <div className="flex flex-col min-h-[calc(100vh-42px)]">
            <div className="flex-grow">
              {children}
            </div>
            <Footer />
          </div>
        )}
      </body>
    </html>
  );
}
