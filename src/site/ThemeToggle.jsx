import { Moon, Sun } from "lucide-react";
import { useTheme, setTheme } from "./theme.js";
export default function ThemeToggle() {
  const theme = useTheme();
  return (
    <button
      className="theme-toggle"
      aria-label={theme === "dark" ? "Açık temaya geç" : "Koyu temaya geç"}
      title={theme === "dark" ? "Açık tema" : "Koyu tema"}
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
    >
      {theme === "dark" ? <Sun size={19} /> : <Moon size={19} />}
    </button>
  );
}
