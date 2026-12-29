import FriendRequests from "../FriendRequests";

export const metadata = {
  title: "Friend Requests",
};

export default function FriendRequestsPage() {
  return <FriendRequests initialTab="incoming" />;
}
