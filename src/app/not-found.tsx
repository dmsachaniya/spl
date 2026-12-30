import Link from "next/link";
import { Headline } from "@/components/Headline";

export default function NotFound() {
  return (
    <section className="lost" data-solid data-tone="light">
      <Headline as="h1">Lost ball</Headline>
      <p className="lead">There is no page at this address.</p>
      <Link href="/" className="btn btn-chalk">Back to the ground</Link>
    </section>
  );
}
