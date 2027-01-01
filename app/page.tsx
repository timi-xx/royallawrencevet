import { HomePageShell } from "@/components/HomePageShell";
import { buildRoyalIntroBootScript } from "@/lib/intro";

const IS_DEV = process.env.NODE_ENV !== "production";

export default function HomePage() {
  return (
    <>
      <script
        id="rl-intro-boot"
        dangerouslySetInnerHTML={{
          __html: buildRoyalIntroBootScript(IS_DEV),
        }}
      />
      <HomePageShell />
    </>
  );
}
