import FriendRequests from "./FriendRequests";

export const metadata = {
  title: "Friends",
};

export default function FriendsPage() {
  return <FriendRequests initialTab="incoming" />;
}
