import { content, loggedIn, ready } from "@/lib/server";
import Editor from "./Editor";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Graftmotion · Private admin",
  robots: { index: false, follow: false },
};
export default async function Admin() {
  return (
    <Editor
      initial={(await loggedIn()) ? await content(true) : null}
      configured={ready()}
    />
  );
}
