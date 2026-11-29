/**
 * Example content for Not Found — Particles: the 404 page of a made-up painting crew's site. Words are invented;
 * a client page uses its own.
 */
import { Button, TextLink } from "@thewhatmatters/wmds";
import { NotFoundParticles, type NotFoundParticlesProps } from "./NotFoundParticles";

export const meta = {
  type: "Not found",
  name: "Not Found — Particles",
  purpose: "A 404 page: the numerals are a cloud of dots that gathers on arrival and parts around the pointer, with one way home and a few useful pages under it.",
};

export default function Example(props: Partial<NotFoundParticlesProps>) {
  return (
    <NotFoundParticles
      heading="We can't find that page"
      message="The link may be old, or the page may have moved. Here's the way back."
      actions={
        <Button size="lg" render={<a href="#home" />}>
          Back to home
        </Button>
      }
      links={
        <>
          <TextLink href="#services" className="inline-block -my-1 py-1">Services</TextLink>
          <TextLink href="#work" className="inline-block -my-1 py-1">Recent work</TextLink>
          <TextLink href="#contact" className="inline-block -my-1 py-1">Contact</TextLink>
        </>
      }
      {...props}
    />
  );
}
