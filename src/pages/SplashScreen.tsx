import { useEffect } from "react";
import logo from "@/assets/logo.png";

const SplashScreen = ({ onFinish }: { onFinish: () => void }) => {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish();
    }, 2500);

    return () => clearTimeout(timer);
  }, [onFinish]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden"
      style={{
        background: `
          radial-gradient(circle at 30% 20%, rgba(255,200,87,0.12), transparent 40%),
          radial-gradient(circle at 70% 80%, rgba(255,200,87,0.08), transparent 40%),
          #020202
        `
      }}
    >
      {/* ✨ GOLD GLOW BACKGROUND */}
      <div className="absolute w-[300px] h-[300px] bg-yellow-400/10 blur-[120px] top-[-100px] left-[-100px] animate-pulse" />
      <div className="absolute w-[250px] h-[250px] bg-yellow-300/10 blur-[100px] bottom-[-80px] right-[-80px] animate-pulse" />

      {/* 🔥 LOGO */}
      <div className="flex flex-col items-center animate-fade-in">
        <img
          src={logo}
          alt="Lets Explore"
          className="w-24 mb-5"
          style={{
            filter: "drop-shadow(0 0 30px rgba(255,200,87,0.8))"
          }}
        />

        {/* TITLE */}
        <h1 className="text-4xl font-bold">
          <span className="text-white">Let's </span>
          <span className="bg-gradient-to-r from-yellow-300 via-amber-400 to-yellow-500 bg-clip-text text-transparent">
            Explore
          </span>
        </h1>

        {/* TAGLINE */}
        <p className="text-xs text-yellow-400/60 tracking-[0.3em] mt-3 uppercase">
          WHERE THE WORLD CONNECTS
        </p>
      </div>

      {/* 🔄 LOADING DOTS */}
      <div className="absolute bottom-16 flex gap-2">
        <div className="w-2 h-2 bg-yellow-400 rounded-full animate-bounce" />
        <div className="w-2 h-2 bg-yellow-400 rounded-full animate-bounce delay-150" />
        <div className="w-2 h-2 bg-yellow-400 rounded-full animate-bounce delay-300" />
      </div>
    </div>
  );
};

export default SplashScreen;