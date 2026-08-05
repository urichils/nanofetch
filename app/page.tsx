import Terminal from "@/components/Terminal";

export default function Home() {
  return (
    <main className="h-screen w-screen bg-[#11111b] p-2 sm:p-6 flex flex-col justify-center items-center overflow-hidden">
      <Terminal />
    </main>
  );
}