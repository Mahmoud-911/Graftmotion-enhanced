import "@fontsource-variable/plus-jakarta-sans/index.css";
import "@fontsource-variable/inter/index.css";
import "@fontsource-variable/manrope/index.css";
import "./base.css";
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
