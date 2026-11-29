/**
 * Example content for Preloader — Phrase: a made-up web studio's opening over a simple first screen. The opening
 * shows once per browser session, so the page has a "Replay the opening" button (example only) that clears the
 * session flag and reloads. A real site has no such button.
 */
import { Button } from "@thewhatmatters/wmds";
import { PreloaderPhrase, type PreloaderPhraseProps } from "./PreloaderPhrase";

export const meta = {
  type: "Preloader",
  name: "Preloader — Phrase",
  purpose: "A short opening screen on the first load of a session: a sentence arriving a few words at a time, a honest Loading count, then the screen lifts to the page.",
};

function replay() {
  try {
    sessionStorage.removeItem("wmds-preloader");
  } catch {
    /* nothing to clear */
  }
  window.location.reload();
}

export default function Example(props: Partial<PreloaderPhraseProps>) {
  return (
    <PreloaderPhrase
      phrases={[
        ["We make websites", "for crews", "that show up"],
        ["Ready", "when you are"],
      ]}
      {...props}
    >
      <main className="grid-page py-16 md:py-24">
        <section className="col-span-full flex flex-col gap-6 lg:col-span-8">
          <h1 className="text-balance type-display-2 text-fg">Websites for crews that show up.</h1>
          <p className="max-w-[34rem] text-pretty type-large text-fg">A clear quote, a start date and a tidy finish, the same way you run a job.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="lg" render={<a href="#sketch" />}>
              Get my free sketch
            </Button>
            <Button size="lg" role="outline" onClick={replay}>
              Replay the opening
            </Button>
          </div>
        </section>
      </main>
    </PreloaderPhrase>
  );
}
