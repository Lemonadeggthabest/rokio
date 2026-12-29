import LogoutForm from "./LogoutForm";

export const metadata = {
  title: "Log Out",
};

export default function LogoutPage() {
  return (
    <div className="max-w-md mx-auto w-full px-6 mt-16 text-center">
      <div className="section rounded-lg p-8">
        <div className="text-2xl font-extrabold">Log Out</div>
        <div className="text-sm text-gray-300 mt-2">Signing you out…</div>
        <LogoutForm />
      </div>
    </div>
  );
}
